import 'react-native-url-polyfill/auto';
import 'expo-sqlite/localStorage/install';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error('Missing RecMate Supabase configuration');

export const supabase = createClient(url, key, {
  auth: { flowType: 'pkce', storage: localStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

export async function checkConnection(signal: AbortSignal) {
  if (!url || !key) throw new Error('Missing Supabase configuration');
  const response = await fetch(url + '/auth/v1/settings', { signal, headers: { apikey: key } });
  if (!response.ok) throw new Error('Supabase Auth returned HTTP ' + response.status);
  await response.json();
  return 'Supabase Auth connected!';
}
