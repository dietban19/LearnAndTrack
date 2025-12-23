'use client';

import { useState } from 'react';
import { Card, Button, TextField, Flex, Text } from '@radix-ui/themes';
import { loginWithEmail } from '@/lib/auth/loginWithEmail';

export function LoginCard() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await loginWithEmail(email, password);
      // AuthProvider will update automatically
    } catch (err: any) {
      setError(err.message ?? 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card style={{ width: 380 }}>
      <form onSubmit={handleSubmit}>
        <Flex direction="column" gap="3">
          <Text weight="bold">Log in</Text>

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
            {loading ? 'Logging in…' : 'Log in'}
          </Button>
        </Flex>
      </form>
    </Card>
  );
}
