// src/components/auth/AuthProvider.tsx
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase/client';

type Role = 'TEACHER' | 'STUDENT' | 'PARENT' | null;

interface AuthState {
  loading: boolean;
  firebaseUser: any | null;
  appUserId: string | null;
  role: Role;
  profile: any | null;
}

const AuthContext = createContext<AuthState>({
  loading: true,
  firebaseUser: null,
  appUserId: null,
  role: null,
  profile: null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    loading: true,
    firebaseUser: null,
    appUserId: null,
    role: null,
    profile: null,
  });

  useEffect(() => {
    console.log('First Calling The Auth Provider');
    // Listen to Firebase auth state
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
      if (!user) {
        setState({
          loading: false,
          firebaseUser: null,
          appUserId: null,
          role: null,
          profile: null,
        });
        return;
      }
      try {
        const idToken = await user.getIdToken();
        console.log('ID TOKEN: ', idToken);
        const res = await fetch('/api/me', {
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        });

        if (!res.ok) {
          console.error('Failed to load app user from /api/me');
          setState({
            loading: false,
            firebaseUser: user,
            appUserId: null,
            role: null,
            profile: null,
          });
          return;
        }

        const data = await res.json();

        setState({
          loading: false,
          firebaseUser: user,
          appUserId: data.userId,
          role: data.role,
          profile: data.profile,
        });
      } catch (err) {
        console.error(err);
        setState({
          loading: false,
          firebaseUser: user,
          appUserId: null,
          role: null,
          profile: null,
        });
      }
    });

    return () => unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
