// index.tsx — the first route the app opens.
// For now it always sends the user to Log in.
// TODO (milestone 3): check the database and the saved session, then go to
// Sign up (no owner yet), Log in (not logged in), or Customers (logged in).

import { Redirect } from 'expo-router';

export default function Index() {
  return <Redirect href="/auth/login" />;
}
