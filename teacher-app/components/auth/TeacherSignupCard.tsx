'use client';

import { useState } from 'react';
import { Card, Button, TextField, Flex, Text } from '@radix-ui/themes';
import { signupWithEmail } from '@/lib/auth/signupWithEmail';

export function TeacherSignupCard() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await signupWithEmail(email, password);
      // AuthProvider will detect login automatically
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card style={{ width: 380 }}>
      <form onSubmit={handleSubmit}>
        <Flex direction="column" gap="3">
          <Text weight="bold">Teacher Sign Up</Text>

          <TextField.Root
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <TextField.Root
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <Text color="red">{error}</Text>}

          <Button type="submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </Button>
        </Flex>
      </form>
    </Card>
  );
}
