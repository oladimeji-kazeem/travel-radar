const fs = require('fs');
const text = fs.readFileSync('.env', 'utf-8');
const url = text.match(/VITE_SUPABASE_URL=\"?([^\"]+)\"?/)[1].trim();
const key = text.match(/VITE_SUPABASE_PUBLISHABLE_KEY=\"?([^\"]+)\"?/)[1].trim();
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(url, key);
async function test() {
  const { data, error } = await supabase.rpc('get_all_users');
  console.log('Error:', error);
  console.log('Data count:', data ? data.length : 0);
}
test();
