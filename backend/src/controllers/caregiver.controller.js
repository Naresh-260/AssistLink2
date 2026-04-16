const { supabaseAdmin } = require('../config/supabase');

// ─────────────────────────────────────────
// GET /api/caregivers
// Query params: specialty, location, rating, available
// ─────────────────────────────────────────
const getAllCaregivers = async (req, res) => {
  try {
    const { specialty, available, min_rating } = req.query;

    let query = supabaseAdmin
      .from('caregivers')
      .select(`
        *,
        users ( id, name, email, location, language, phone )
      `)
      .eq('verified', true);

    if (specialty)   query = query.eq('specialty', specialty);
    if (available)   query = query.eq('is_available', true);
    if (min_rating)  query = query.gte('rating', parseFloat(min_rating));

    // Order by rating descending
    query = query.order('rating', { ascending: false });

    const { data, error } = await query;

    if (error) return res.status(500).json({ error: error.message });

    res.status(200).json({ caregivers: data, count: data.length });

  } catch (err) {
    res.status(500).json({ error: 'Could not fetch caregivers.' });
  }
};

// ─────────────────────────────────────────
// GET /api/caregivers/:id
// ─────────────────────────────────────────
const getCaregiverById = async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from('caregivers')
      .select(`
        *,
        users ( id, name, email, location, language, phone ),
        reviews ( rating, comment, created_at,
          reviewer:users ( name )
        )
      `)
      .eq('id', id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Caregiver not found.' });
    }

    res.status(200).json({ caregiver: data });

  } catch (err) {
    res.status(500).json({ error: 'Could not fetch caregiver.' });
  }
};

// ─────────────────────────────────────────
// POST /api/caregivers
// Create caregiver profile (called after register)
// ─────────────────────────────────────────
const createCaregiverProfile = async (req, res) => {
  try {
    const { specialty, nss_id, bio, photo_url, description } = req.body;

    // Check if profile already exists
    const { data: existing } = await supabaseAdmin
      .from('caregivers')
      .select('id')
      .eq('user_id', req.user.id)
      .single();

    if (existing) {
      return res.status(400).json({ error: 'Caregiver profile already exists.' });
    }

    const { data, error } = await supabaseAdmin
      .from('caregivers')
      .insert({ user_id: req.user.id, specialty, nss_id, bio, photo_url, description })
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    res.status(201).json({ message: '✅ Caregiver profile created!', caregiver: data });

  } catch (err) {
    res.status(500).json({ error: 'Could not create caregiver profile.' });
  }
};

// ─────────────────────────────────────────
// PUT /api/caregivers/:id
// ─────────────────────────────────────────
const updateCaregiverProfile = async (req, res) => {
  try {
    const { specialty, nss_id, bio, is_available, photo_url, description } = req.body;

    const { data, error } = await supabaseAdmin
      .from('caregivers')
      .update({ specialty, nss_id, bio, is_available, photo_url, description })
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    res.status(200).json({ message: '✅ Profile updated!', caregiver: data });

  } catch (err) {
    res.status(500).json({ error: 'Could not update caregiver profile.' });
  }
};

module.exports = {
  getAllCaregivers,
  getCaregiverById,
  createCaregiverProfile,
  updateCaregiverProfile,
};
