const { supabase, supabaseAdmin } = require('../config/supabase');

const register = async (req, res) => {
  try {
    const { name, email, password, role, disability_type, location, language, phone, specialty } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Name, email, password and role are required.' });
    }
    if (!['recipient', 'caregiver'].includes(role)) {
      return res.status(400).json({ error: 'Role must be recipient or caregiver.' });
    }

    // 1. Create auth user — DB trigger auto-creates users table row
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email, password,
      options: { data: { name, role } }, // trigger reads these
    });

    if (authError) return res.status(400).json({ error: authError.message });

    const userId = authData.user.id;

    // 2. Wait for trigger then update extra fields
    await new Promise(r => setTimeout(r, 600));

    const { data: profile } = await supabaseAdmin
      .from('users')
      .update({ name, role, disability_type: disability_type||null, location: location||null, language: language||'English', phone: phone||null })
      .eq('id', userId)
      .select()
      .single();

    // 3. If caregiver, ensure caregiver profile exists
    if (role === 'caregiver') {
      const { data: existing } = await supabaseAdmin
        .from('caregivers')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (existing) {
        await supabaseAdmin
          .from('caregivers')
          .update({ specialty: specialty || 'General Care', verified: true })
          .eq('user_id', userId);
      } else {
        await supabaseAdmin.from('caregivers').insert({ 
          user_id: userId,
          specialty: specialty || 'General Care',
          verified: true 
        });
      }
    }

    res.status(201).json({
      message: '✅ Account created successfully!',
      user: profile || { id: userId, name, email, role },
      session: authData.session,
    });

  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return res.status(401).json({ error: 'Invalid email or password.' });

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('users').select('*').eq('id', data.user.id).single();

    if (profileError) return res.status(500).json({ error: 'Could not fetch user profile.' });

    res.status(200).json({
      message: '✅ Login successful!',
      user: profile,
      token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
};

const getMe = async (req, res) => {
  try {
    res.status(200).json({ user: req.user });
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch profile.' });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, disability_type, location, language, phone } = req.body;
    const { data, error } = await supabaseAdmin
      .from('users').update({ name, disability_type, location, language, phone })
      .eq('id', req.user.id).select().single();

    if (error) return res.status(500).json({ error: error.message });
    res.status(200).json({ message: '✅ Profile updated!', user: data });
  } catch (err) {
    res.status(500).json({ error: 'Could not update profile.' });
  }
};

module.exports = { register, login, getMe, updateProfile };