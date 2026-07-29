import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

const text = fs.readFileSync('.env', 'utf-8');
const url = text.match(/VITE_SUPABASE_URL=\"?([^\"]+)\"?/)[1].trim();
const key = text.match(/VITE_SUPABASE_PUBLISHABLE_KEY=\"?([^\"]+)\"?/)[1].trim();

const supabase = createClient(url, key);

async function test() {
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: 'admin@travelradar.aero',
    password: 'password123'
  });
  if (authError) {
    console.log('Login error:', authError);
    return;
  }
  
  const { data, error } = await supabase.rpc('get_all_users');
  console.log('RPC Error:', error);
  console.log('Data count:', data ? data.length : 0);
  
  // also check role
  const { data: rData } = await supabase.rpc('has_role', { _user_id: authData.user.id, _role: 'admin' });
  console.log('Has Admin Role?', rData);
}

test();
