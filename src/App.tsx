import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { auth } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import Layout from './components/Layout';
import Dashboard from './views/Dashboard';
import Inventory from './views/Inventory';
import POS from './views/POS';
import Vendors from './views/Vendors';
import Reports from './views/Reports';
import Clinical from './views/Clinical';
import Login from './views/Login';

export default function App() {
  const [user, setUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-emerald-950 flex flex-col items-center justify-center space-y-6">
        <div className="w-16 h-16 border-4 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin shadow-lg shadow-emerald-400/20" />
        <p className="text-emerald-100/60 font-bold text-sm tracking-widest uppercase animate-pulse">
          Initializing AWAMED IMS...
        </p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route 
          path="/" 
          element={user ? <Navigate to="/dashboard" /> : <Login />} 
        />
        
        <Route 
          path="/dashboard" 
          element={user ? <Layout><Dashboard /></Layout> : <Navigate to="/" />} 
        />
        
        <Route 
          path="/inventory" 
          element={user ? <Layout><Inventory /></Layout> : <Navigate to="/" />} 
        />
        
        <Route 
          path="/pos" 
          element={user ? <Layout><POS /></Layout> : <Navigate to="/" />} 
        />
        
        <Route 
          path="/vendors" 
          element={user ? <Layout><Vendors /></Layout> : <Navigate to="/" />} 
        />
        
        <Route 
          path="/reports" 
          element={user ? <Layout><Reports /></Layout> : <Navigate to="/" />} 
        />
        
        <Route 
          path="/clinical" 
          element={user ? <Layout><Clinical /></Layout> : <Navigate to="/" />} 
        />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
