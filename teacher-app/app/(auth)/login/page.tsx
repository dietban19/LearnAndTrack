'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { LoginCard } from '@/components/auth/LoginCard';
import { Flex, Text } from '@radix-ui/themes';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function LoginPage() {
  const { loading, firebaseUser, role } = useAuth();
  const router = useRouter();
  useEffect(() => {
    // Once Logged in and Loading is false, redirect
    if (!loading && firebaseUser && role) {
      if (role === 'TEACHER') router.replace('/teacher');
      if (role === 'STUDENT') router.replace('/student');
      if (role === 'PARENT') router.replace('/parent');
    }
  }, [loading, firebaseUser, role]);

  if (loading) {
    return <Text>Loading...</Text>;
  }

  if (firebaseUser) {
    return (
      <Flex align="center" justify="center" height="100vh">
        <Text>You are already logged in.</Text>
      </Flex>
    );
  }

  return (
    <Flex align="center" justify="center" height="100vh">
      <LoginCard />
    </Flex>
  );
}
