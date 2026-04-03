import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from './lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Toaster } from 'sonner';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { CVGenerator } from './pages/CVGenerator';
import { ProfileGenerator } from './pages/ProfileGenerator';
import { InvoiceGenerator } from './pages/InvoiceGenerator';
import { CodeGenerator } from './pages/CodeGenerator';
import { Admin } from './pages/Admin';
import { Billing } from './pages/Billing';
import { PublicProfile } from './pages/PublicProfile';
import { UserProfile } from './types';

import { ErrorBoundary } from './components/ErrorBoundary';
import { handleFirestoreError, OperationType } from './lib/firestoreErrors';

import { AuthProvider, useAuth } from './hooks/useAuth';
import { socket } from './lib/socket';
import { toast } from 'sonner';

function AppContent() {
  const { user, profile, loading } = useAuth();

  useEffect(() => {
    if (user) {
      // Listen for payment updates
      socket.on('payment_update', (data) => {
        console.log('Payment update received:', data);
        if (data.type === 'new_submission') {
          if (profile?.role === 'admin') {
            toast.info(`New payment proof submitted by ${data.data.userName} for ${data.data.plan} plan.`);
          } else if (data.data.uid === user.uid) {
            toast.success(`Your payment proof for ${data.data.plan} plan has been received.`);
          }
        }
      });

      return () => {
        socket.off('payment_update');
      };
    }
  }, [user, profile]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-neutral-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-neutral-900"></div>
      </div>
    );
  }

  return (
    <Router>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
        <Route path="/p/:id" element={<PublicProfile />} />
        <Route
          path="/*"
          element={
            user ? (
              <Layout user={user} profile={profile}>
                <Routes>
                  <Route path="/" element={<Dashboard profile={profile} />} />
                  <Route path="/cv" element={<CVGenerator />} />
                  <Route path="/profile" element={<ProfileGenerator />} />
                  <Route path="/invoice" element={<InvoiceGenerator />} />
                  <Route path="/codes" element={<CodeGenerator />} />
                  <Route path="/billing" element={<Billing />} />
                  {profile?.role === 'admin' && <Route path="/admin" element={<Admin />} />}
                  <Route path="*" element={<Navigate to="/" />} />
                </Routes>
              </Layout>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
      </Routes>
    </Router>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
