import { createUserWithEmailAndPassword } from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase/client';

export async function signupWithEmail(email: string, password: string) {
  if (!email || !password) {
    throw new Error('Email and password are required');
  }

  const userCredential = await createUserWithEmailAndPassword(
    firebaseAuth,
    email,
    password,
  );

  return userCredential.user;
}
