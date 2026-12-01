import React, { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck, Building2, UserRound } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from './AuthContext';
import './auth.css';

export default function AuthPage() {
  const { user, profile, loading, profileError, signOut } = useAuth();
  const [mode, setMode] = useState('login');
  const [accountType, setAccountType] = useState('customer');
  const [form, setForm] = useState({ name: '', company: '', phone: '', email: '', password: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [pendingDealers, setPendingDealers] = useState([]);
  const [reviewBusy, setReviewBusy] = useState('');
  const recoveryMode = window.location.hash.includes('type=recovery');

  useEffect(() => {
    if (profile?.role !== 'admin') return;
    supabase.from('profiles').select('id, full_name, company_name, phone, created_at')
      .eq('role', 'dealer').eq('approval_status', 'pending')
      .order('created_at', { ascending: true })
      .then(({ data, error: queryError }) => {
        if (queryError) setError(queryError.message);
        else setPendingDealers(data || []);
      });
  }, [profile?.role]);

  async function reviewDealer(id, approve) {
    setReviewBusy(id); setError(''); setMessage('');
    const { error: rpcError } = await supabase.rpc('set_dealer_approval', {
      target_user_id: id, approve
    });
    if (rpcError) setError(rpcError.message);
    else {
      setPendingDealers((rows) => rows.filter((row) => row.id !== id));
      setMessage(approve ? 'Dealer approved.' : 'Dealer rejected.');
    }
    setReviewBusy('');
  }

  const update = (event) => setForm((old) => ({ ...old, [event.target.name]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      if (recoveryMode) {
        const { error: authError } = await supabase.auth.updateUser({ password: newPassword });
        if (authError) throw authError;
        setMessage('Password updated. You can now continue using your account.');
        window.history.replaceState(null, '', window.location.pathname + '#account');
      } else if (mode === 'reset') {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(form.email, {
          redirectTo: window.location.origin + window.location.pathname + '#account?type=recovery'
        });
        if (authError) throw authError;
        setMessage('If an account exists for that email, a password reset link has been sent.');
      } else if (mode === 'login') {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: form.email, password: form.password
        });
        if (authError) throw authError;
        setMessage('Signed in successfully.');
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: {
            emailRedirectTo: window.location.origin + window.location.pathname + '#account',
            // This is only a signup request. The database trigger assigns a safe
            // role from a strict allowlist; admin is never accepted from metadata.
            data: {
              full_name: form.name.trim(),
              company_name: form.company.trim(),
              phone: form.phone.trim(),
              account_type: accountType
            }
          }
        });
        if (authError) throw authError;
        setMessage(data.session
          ? (accountType === 'dealer' ? 'Registration received. Dealer access is pending admin approval.' : 'Account created.')
          : 'Check your email to confirm your address. Dealer access remains pending until an administrator approves it.');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally { setBusy(false); }
  }

  if (!isSupabaseConfigured) return <main className="auth-shell"><section className="auth-card"><a className="auth-back" href="#home"><ArrowLeft size={16}/> Back to store</a><h1>Account setup required</h1><p>Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your deployment environment, then apply the database migration.</p></section></main>;
  if (loading) return <main className="auth-shell"><section className="auth-card">Loading account…</section></main>;

  if (user && !recoveryMode) {
    const pending = profile?.approval_status === 'pending';
    const rejected = profile?.approval_status === 'rejected';
    return <main className="auth-shell"><section className="auth-card">
      <a className="auth-back" href="#home"><ArrowLeft size={16}/> Back to store</a>
      <div className="auth-mark"><ShieldCheck/></div><h1>Your Amar account</h1>
      <p>{user.email}</p>
      {profileError && <p className="auth-error">{profileError}</p>}
      {profile && <div className="account-summary">
        <div><span>Account type</span><strong>{profile.role}</strong></div>
        <div><span>Access status</span><strong>{profile.approval_status}</strong></div>
        {profile.company_name && <div><span>Company</span><strong>{profile.company_name}</strong></div>}
      </div>}
      {pending && <p className="auth-notice">Your dealer application is awaiting administrator approval. Dealer-only features stay locked until approval.</p>}
      {profile?.role === 'admin' && <section className="dealer-review"><h2>Dealer applications</h2>{pendingDealers.length === 0 ? <p>No pending dealer applications.</p> : pendingDealers.map((dealer) => <article key={dealer.id}><div><strong>{dealer.full_name || 'Dealer applicant'}</strong><span>{dealer.company_name || 'Company not supplied'}</span><small>{dealer.phone}</small></div><div className="dealer-actions"><button disabled={reviewBusy === dealer.id} onClick={() => reviewDealer(dealer.id, true)}>Approve</button><button disabled={reviewBusy === dealer.id} onClick={() => reviewDealer(dealer.id, false)}>Reject</button></div></article>)}</section>}
      {rejected && <p className="auth-error">Your dealer application was not approved. Please contact Amar Industries.</p>}
      {message && <p className="auth-success">{message}</p>}
      <button className="auth-primary" onClick={() => signOut()}>Sign out</button>
    </section></main>;
  }

  return <main className="auth-shell"><section className="auth-card">
    <a className="auth-back" href="#home"><ArrowLeft size={16}/> Back to store</a>
    <div className="auth-mark"><ShieldCheck/></div>
    <p className="auth-kicker">AMAR INDUSTRIES · CUSTOMER PORTAL</p>
    <h1>{recoveryMode ? 'Set a new password' : mode === 'login' ? 'Welcome back' : mode === 'signup' ? 'Create your account' : 'Reset password'}</h1>
    <p className="auth-subtitle">Secure access for customers, dealers and business partners.</p>
    <form onSubmit={submit}>
      {recoveryMode ? <label>New password<input type="password" minLength="8" required autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 8 characters"/></label> :
      <>
        {mode === 'signup' && <>
          <label>Full name<input name="name" required autoComplete="name" value={form.name} onChange={update}/></label>
          <label>Company name (optional)<input name="company" autoComplete="organization" value={form.company} onChange={update}/></label>
          <label>Phone (optional)<input name="phone" autoComplete="tel" value={form.phone} onChange={update}/></label>
          <div className="account-types">
            <button type="button" className={accountType === 'customer' ? 'type-selected' : ''} onClick={()=>setAccountType('customer')}><UserRound/> Customer</button>
            <button type="button" className={accountType === 'dealer' ? 'type-selected' : ''} onClick={()=>setAccountType('dealer')}><Building2/> Dealer</button>
          </div>
          {accountType === 'dealer' && <p className="auth-notice">Dealer accounts require email confirmation and administrator approval before wholesale access is enabled.</p>}
        </>}
        <label>Email address<input name="email" type="email" required autoComplete="email" value={form.email} onChange={update}/></label>
        {mode !== 'reset' && <label>Password<input name="password" type="password" minLength="8" required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={update} placeholder="At least 8 characters"/></label>}
      </>}
      {error && <p className="auth-error" role="alert">{error}</p>}
      {message && <p className="auth-success" role="status">{message}</p>}
      <button className="auth-primary" disabled={busy}>{busy ? 'Please wait…' : recoveryMode ? 'Update password' : mode === 'login' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}</button>
    </form>
    {!recoveryMode && <div className="auth-links">
      {mode === 'login' && <button onClick={()=>{setMode('reset');setError('');setMessage('');}}>Forgot password?</button>}
      {mode === 'reset' && <button onClick={()=>{setMode('login');setError('');setMessage('');}}>Back to sign in</button>}
      {mode !== 'signup' && mode !== 'reset' && <button onClick={()=>{setMode('signup');setError('');setMessage('');}}>Create an account</button>}
      {mode === 'signup' && <button onClick={()=>{setMode('login');setError('');setMessage('');}}>Already registered? Sign in</button>}
    </div>}
    <p className="auth-footnote">Passwords are handled by Supabase Auth. Amar Industries never receives or stores your plain-text password.</p>
  </section></main>;
}
