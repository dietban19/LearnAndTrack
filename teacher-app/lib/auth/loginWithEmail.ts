import { signInWithEmailAndPassword } from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase/client';

export async function loginWithEmail(email: string, password: string) {
  if (!email || !password) {
    throw new Error('Email and password are required');
  }

  const userCredential = await signInWithEmailAndPassword(
    firebaseAuth,
    email,
    password,
  );

  return userCredential.user;
}
