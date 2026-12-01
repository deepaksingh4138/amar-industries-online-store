import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import HomePage from './HomePage.jsx';
import ProductsPage from './ProductsPage.jsx';
import AuthPage from './auth/AuthPage.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
import './styles.css';

function Website() {
  const [page, setPage] = useState(
    window.location.hash === '#products-page' ? 'products' :
    window.location.hash.startsWith('#account') ? 'account' : 'home'
  );

  useEffect(() => {
    const handleNavigation = () => {
      setPage(
        window.location.hash === '#products-page' ? 'products' :
        window.location.hash.startsWith('#account') ? 'account' : 'home'
      );
    };
    window.addEventListener('hashchange', handleNavigation);
    return () => window.removeEventListener('hashchange', handleNavigation);
  }, []);

  if (page === 'account') return <AuthPage />;
  return page === 'products' ? <ProductsPage /> : <HomePage />;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider><Website /></AuthProvider>
  </React.StrictMode>
);
