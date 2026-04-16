require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function testInsert() {
  console.log('--- TESTING CAREGIVER INSERT ---');
  
  // Try to find a user who is a caregiver but has no profile
  const { data: users } = await supabaseAdmin
    .from('users')
    .select('id, name')
    .eq('role', 'caregiver');

  if (!users || users.length === 0) {
    console.log('No caregiver users found to test with.');
    return;
  }

  const userId = users.find(u => u.name === 'New Caregiver')?.id || users[0].id;
  console.log(`Testing insert for user: ${userId}`);

  const { data, error } = await supabaseAdmin
    .from('caregivers')
    .insert({ 
      user_id: userId,
      verified: true 
    });

  if (error) {
    console.error('❌ Insert failed:', error.message);
    console.error('Error details:', error);
  } else {
    console.log('✅ Insert successful!');
  }

  console.log('--- END TEST ---');
}

testInsert();
