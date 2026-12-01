import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return undefined;
    }

    let mounted = true;
    const loadProfile = async (user) => {
      if (!user) {
        if (mounted) { setProfile(null); setProfileError(''); }
        return;
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, company_name, phone, role, approval_status')
        .eq('id', user.id)
        .single();
      if (!mounted) return;
      setProfile(data || null);
      setProfileError(error ? 'Your account profile could not be loaded. Please contact support.' : '');
    };

    supabase.auth.getSession().then(async ({ data, error }) => {
      if (!mounted) return;
      if (error) setProfileError(error.message);
      setSession(data?.session || null);
      await loadProfile(data?.session?.user || null);
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      // Defer database work until Supabase has completed its auth callback.
      Promise.resolve().then(() => loadProfile(nextSession?.user || null));
      if (event === 'SIGNED_OUT') setProfile(null);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({
    session,
    user: session?.user || null,
    profile,
    loading,
    profileError,
    configured: isSupabaseConfigured,
    signOut: () => supabase?.auth.signOut()
  }), [session, profile, loading, profileError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
