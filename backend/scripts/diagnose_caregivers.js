require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function diagnose() {
  console.log('--- DIAGNOSING CAREGIVERS & USERS ---');
  
  // 1. Get all users with role 'caregiver'
  const { data: users, error: userError } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('role', 'caregiver');

  if (userError) {
    console.error('Error fetching users:', userError);
    return;
  }

  console.log(`Found ${users.length} users with role 'caregiver'.`);

  // 2. Get all caregivers
  const { data: caregivers, error: cgError } = await supabaseAdmin
    .from('caregivers')
    .select('*');

  if (cgError) {
    console.error('Error fetching caregivers:', cgError);
    return;
  }

  console.log(`Found ${caregivers.length} entries in 'caregivers' table.`);

  const caregiverUserIds = new Set(caregivers.map(c => c.user_id));

  users.forEach(u => {
    const hasProfile = caregiverUserIds.has(u.id);
    console.log(`- User: ${u.name} (${u.email}), ID: ${u.id}, Has Caregiver Profile: ${hasProfile}`);
    if (!hasProfile) {
      console.log(`  🚨 ERROR: User is role 'caregiver' but MISSING entry in 'caregivers' table!`);
    }
  });

  caregivers.forEach(c => {
    const user = users.find(u => u.id === c.user_id);
    console.log(`- Caregiver Profile ID: ${c.id}, User ID: ${c.user_id}, Verified: ${c.verified}, Specialty: ${c.specialty}`);
    if (!user) {
      console.log(`  ⚠️ WARN: Caregiver profile exists but user not found in 'users' table with role 'caregiver' (might have different role or be missing).`);
    }
  });

  console.log('--- END DIAGNOSIS ---');
}

diagnose();
