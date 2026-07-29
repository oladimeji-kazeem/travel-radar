const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY);

const usersToCreate = [
  { email: 'admin@travelradar.aero', full_name: 'Chief Admin' },
  { email: 'regional@travelradar.aero', full_name: 'Sarah Regional' },
  { email: 'manager@travelradar.aero', full_name: 'Mike Manager' },
  { email: 'author1@travelradar.aero', full_name: 'Alice Writer' },
  { email: 'author2@travelradar.aero', full_name: 'Bob Scribe' },
  { email: 'newhire@travelradar.aero', full_name: 'Charlie Newhire' }
];

async function seedUsers() {
  for (const user of usersToCreate) {
    const { data, error } = await supabase.auth.signUp({
      email: user.email,
      password: 'password123',
      options: {
        data: { full_name: user.full_name }
      }
    });

    if (error) {
      console.error(`Failed to create ${user.email}:`, error.message);
    } else {
      console.log(`Created ${user.email} successfully.`);
    }
  }
}

seedUsers();
