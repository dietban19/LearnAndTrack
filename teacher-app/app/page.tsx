import { initFirebase } from '@/lib/firebase/client';

export default function Home() {
  initFirebase();
  return (
    <main>
      <h1>Classroom LMS</h1>
      <a href="/signup/teacher">Sign up as Teacher</a>
      <br />
      <a href="/login">Login</a>
    </main>
  );
}
