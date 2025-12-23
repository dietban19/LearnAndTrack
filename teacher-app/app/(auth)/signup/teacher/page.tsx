'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { TeacherSignupCard } from '@/components/auth/TeacherSignupCard';
import { Flex, Text } from '@radix-ui/themes';

export default function TeacherSignupPage() {
  const { loading, firebaseUser } = useAuth();

  if (loading) {
    return <Text>Loading...</Text>;
  }

  if (firebaseUser) {
    return (
      <Flex direction="column" align="center" justify="center" height="100vh">
        <Text>You are already logged in.</Text>
        <Text>Redirecting to dashboard…</Text>
      </Flex>
    );
  }

  return (
    <Flex align="center" justify="center" height="100vh">
      <TeacherSignupCard />
    </Flex>
  );
}
