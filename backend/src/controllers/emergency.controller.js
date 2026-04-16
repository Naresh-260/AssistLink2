const { supabaseAdmin } = require('../config/supabase');

// ─────────────────────────────────────────
// POST /api/emergency
// Trigger SOS alert
// ─────────────────────────────────────────
const triggerSOS = async (req, res) => {
  try {
    const { location_lat, location_lng, message } = req.body;

    // 1. Create emergency alert in DB
    const { data: alert, error } = await supabaseAdmin
      .from('emergency_alerts')
      .insert({
        user_id: req.user.id,
        location_lat: location_lat || null,
        location_lng: location_lng || null,
        status: 'active',
      })
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    // 2. Get user's active caregiver (most recent confirmed booking)
    const { data: activeBooking } = await supabaseAdmin
      .from('bookings')
      .select('caregiver_id, caregiver:caregivers(users(name, phone))')
      .eq('user_id', req.user.id)
      .eq('status', 'confirmed')
      .order('date', { ascending: false })
      .limit(1)
      .single();

    // 3. Broadcast via Socket.io to all connected admins/caregivers
    const io = req.app.get('io');
    if (io) {
      io.emit('emergency_sos', {
        alert_id: alert.id,
        user: {
          id: req.user.id,
          name: req.user.name,
          phone: req.user.phone,
          location: req.user.location,
        },
        coordinates: { lat: location_lat, lng: location_lng },
        caregiver: activeBooking?.caregiver || null,
        timestamp: new Date().toISOString(),
      });

      // Also notify specific caregiver room if exists
      if (activeBooking?.caregiver_id) {
        io.to(`caregiver_${activeBooking.caregiver_id}`).emit('user_sos', {
          message: `🚨 ${req.user.name} has triggered an emergency SOS!`,
          user: req.user,
          alert,
        });
      }
    }

    res.status(201).json({
      message: '🚨 Emergency alert sent! Help is on the way.',
      alert,
      caregiver_notified: !!activeBooking?.caregiver_id,
      emergency_number: '112',
    });

  } catch (err) {
    console.error('SOS error:', err.message);
    res.status(500).json({ error: 'Failed to send emergency alert.' });
  }
};

// ─────────────────────────────────────────
// GET /api/emergency/my
// Get user's emergency history
// ─────────────────────────────────────────
const getMyAlerts = async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('emergency_alerts')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });

    res.status(200).json({ alerts: data, count: data.length });

  } catch (err) {
    res.status(500).json({ error: 'Could not fetch alerts.' });
  }
};

// ─────────────────────────────────────────
// PATCH /api/emergency/:id/resolve
// Mark alert as resolved
// ─────────────────────────────────────────
const resolveAlert = async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('emergency_alerts')
      .update({ status: 'resolved' })
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    res.status(200).json({ message: '✅ Alert resolved.', alert: data });

  } catch (err) {
    res.status(500).json({ error: 'Could not resolve alert.' });
  }
};

module.exports = { triggerSOS, getMyAlerts, resolveAlert };
