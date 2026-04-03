import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, setDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import { UserProfile } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      
      if (firebaseUser) {
        // Clean up previous profile listener if any
        if (unsubProfile) unsubProfile();

        // Use onSnapshot for real-time profile updates (important for status/plan changes)
        unsubProfile = onSnapshot(doc(db, 'users', firebaseUser.uid), async (docSnap) => {
          try {
            if (docSnap.exists()) {
              const data = docSnap.data() as UserProfile;
              const isAdmin = firebaseUser.email === 'mrscarolchilds70@gmail.com';
              
              // Ensure admin role, status, and plan are synced to Firestore
              const updates: Partial<UserProfile> = {};
              if (isAdmin && data.role !== 'admin') {
                updates.role = 'admin';
              } else if (!data.role) {
                updates.role = 'user';
              }
              
              if (!data.status) updates.status = 'active';
              if (!data.plan) updates.plan = 'free';

              if (Object.keys(updates).length > 0) {
                try {
                  await updateDoc(doc(db, 'users', firebaseUser.uid), updates);
                  setProfile({ ...data, ...updates });
                } catch (err) {
                  handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
                }
              } else {
                setProfile(data);
              }
            } else {
              const isAdmin = firebaseUser.email === 'mrscarolchilds70@gmail.com';
              const newProfile: UserProfile = {
                uid: firebaseUser.uid,
                email: firebaseUser.email || '',
                displayName: firebaseUser.displayName || '',
                photoURL: firebaseUser.photoURL || '',
                plan: 'free',
                role: isAdmin ? 'admin' : 'user',
                status: 'active',
                createdAt: new Date().toISOString(),
              };
              try {
                await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
                setProfile(newProfile);
              } catch (err) {
                handleFirestoreError(err, OperationType.CREATE, `users/${firebaseUser.uid}`);
              }
            }
          } catch (error) {
            console.error("Error processing profile data:", error);
            if (error instanceof Error && error.message.includes('permission')) {
              handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
            }
          } finally {
            setLoading(false);
          }
        }, (error) => {
          console.error("Profile fetch error:", error);
          if (error.message.includes('permission')) {
            handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
          }
          setLoading(false);
        });
      } else {
        if (unsubProfile) {
          unsubProfile();
          unsubProfile = null;
        }
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
