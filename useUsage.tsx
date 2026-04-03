import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, updateDoc, increment, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './useAuth';
import { Usage } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';

export function useUsage() {
  const { user, profile } = useAuth();
  const [usage, setUsage] = useState<Usage | null>(null);
  const [loading, setLoading] = useState(true);

  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

  useEffect(() => {
    if (!user) {
      setUsage(null);
      setLoading(false);
      return;
    }

    let active = true;
    let unsub: (() => void) | undefined;

    const usageId = `${user.uid}_${currentMonth}`;
    const usageRef = doc(db, 'usage', usageId);

    const initializeAndListen = async () => {
      try {
        const docSnap = await getDoc(usageRef);
        if (!active) return;

        if (!docSnap.exists()) {
          const initialUsage: Usage = {
            uid: user.uid,
            month: currentMonth,
            cvCount: 0,
            invoiceCount: 0,
            codeCount: 0,
            profileCount: 0,
            lastUpdated: new Date().toISOString()
          };
          try {
            await setDoc(usageRef, initialUsage);
            if (active) setUsage(initialUsage);
          } catch (err) {
            if (active) handleFirestoreError(err, OperationType.WRITE, `usage/${usageId}`);
          }
        }
      } catch (error) {
        if (active) {
          console.error("Error initializing usage:", error);
          // Only throw if it's a permission error, otherwise just log
          if (error instanceof Error && error.message.includes('permission')) {
            handleFirestoreError(error, OperationType.GET, `usage/${usageId}`);
          }
        }
      }

      if (!active) return;

      unsub = onSnapshot(usageRef, (docSnap) => {
        if (!active) return;
        if (docSnap.exists()) {
          setUsage({ id: docSnap.id, ...docSnap.data() } as Usage);
        }
        setLoading(false);
      }, (error) => {
        if (!active) return;
        console.error("Usage fetch error:", error);
        if (error.message.includes('permission')) {
          handleFirestoreError(error, OperationType.GET, `usage/${usageId}`);
        }
        setLoading(false);
      });
    };

    initializeAndListen();

    return () => {
      active = false;
      if (unsub) unsub();
    };
  }, [user, currentMonth]);

  const incrementUsage = async (service: 'cv' | 'invoice' | 'code' | 'profile') => {
    if (!user) return;

    const usageId = `${user.uid}_${currentMonth}`;
    const usageRef = doc(db, 'usage', usageId);
    const field = `${service}Count`;

    try {
      await updateDoc(usageRef, {
        [field]: increment(1),
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      console.error(`Error incrementing ${service} usage:`, error);
      if (error instanceof Error && error.message.includes('permission')) {
        handleFirestoreError(error, OperationType.WRITE, `usage/${usageId}`);
      }
    }
  };

  const getLimit = (service: 'cv' | 'invoice' | 'code' | 'profile'): number => {
    if (!profile) return 0;
    if (profile.role === 'admin') return Infinity;
    
    switch (profile.plan) {
      case 'free':
        return 0;
      case 'basic':
        return 5;
      case 'pro':
        return 10;
      case 'business':
        return Infinity;
      default:
        return 0;
    }
  };

  const isLimitReached = (service: 'cv' | 'invoice' | 'code' | 'profile'): boolean => {
    if (!profile) return true;
    const plan = profile.plan?.toLowerCase();
    if (profile.role === 'admin' || plan === 'business') return false;
    if (!usage) return true;
    
    const count = (usage[`${service}Count` as keyof Usage] as number) || 0;
    const limit = getLimit(service);
    
    return count >= limit;
  };

  return { usage, loading, incrementUsage, isLimitReached, getLimit };
}
