const { supabaseAdmin } = require('../config/supabase');

// ─────────────────────────────────────────
// POST /api/bookings
// ─────────────────────────────────────────
const createBooking = async (req, res) => {
  try {
    const {
      caregiver_id,
      service_type,
      date,
      time,
      duration,
      location,
      requirements,
    } = req.body;

    // Validate required fields
    if (!caregiver_id || !service_type || !date || !time) {
      return res.status(400).json({
        error: 'caregiver_id, service_type, date and time are required.',
      });
    }

    // Check caregiver exists and is available
    const { data: caregiver, error: cgError } = await supabaseAdmin
      .from('caregivers')
      .select('id, is_available, users(name)')
      .eq('id', caregiver_id)
      .single();

    if (cgError || !caregiver) {
      return res.status(404).json({ error: 'Caregiver not found.' });
    }

    if (!caregiver.is_available) {
      return res.status(400).json({ error: 'This caregiver is not available right now.' });
    }

    // Check for conflicting bookings on same date + time
    const { data: conflict } = await supabaseAdmin
      .from('bookings')
      .select('id')
      .eq('caregiver_id', caregiver_id)
      .eq('date', date)
      .eq('time', time)
      .neq('status', 'cancelled')
      .single();

    if (conflict) {
      return res.status(400).json({ error: 'This time slot is already booked.' });
    }

    // Create booking
    const { data: booking, error } = await supabaseAdmin
      .from('bookings')
      .insert({
        user_id: req.user.id,
        caregiver_id,
        service_type,
        date,
        time,
        duration: duration || 1,
        location: location || null,
        requirements: requirements || null,
        status: 'confirmed',
      })
      .select(`
        *,
        caregiver:caregivers ( id, specialty, users ( name, phone ) )
      `)
      .single();

    if (error) return res.status(500).json({ error: error.message });

    // Notify via Socket.io if available
    const io = req.app.get('io');
    if (io) {
      io.emit(`booking_confirmed_${caregiver_id}`, {
        message: `New booking from ${req.user.name}`,
        booking,
      });
    }

    res.status(201).json({
      message: '✅ Booking confirmed!',
      booking,
      booking_id: `#ASL-${new Date().getFullYear()}-${booking.id.slice(0, 4).toUpperCase()}`,
    });

  } catch (err) {
    console.error('Create booking error:', err.message);
    res.status(500).json({ error: 'Could not create booking.' });
  }
};

// ─────────────────────────────────────────
// GET /api/bookings/my
// ─────────────────────────────────────────
const getMyBookings = async (req, res) => {
  try {
    const { status } = req.query;

    let query = supabaseAdmin
      .from('bookings')
      .select(`
        *,
        caregiver:caregivers (
          id, user_id, specialty, rating,
          users ( id, name, phone, location )
        )
      `)
      .eq('user_id', req.user.id)
      .order('date', { ascending: true });

    if (status) query = query.eq('status', status);

    const { data, error } = await query;

    if (error) return res.status(500).json({ error: error.message });

    res.status(200).json({ bookings: data, count: data.length });

  } catch (err) {
    res.status(500).json({ error: 'Could not fetch bookings.' });
  }
};

// ─────────────────────────────────────────
// GET /api/bookings/:id
// ─────────────────────────────────────────
const getBookingById = async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('bookings')
      .select(`
        *,
        caregiver:caregivers (
          id, specialty, rating, bio,
          users ( name, phone, email, location )
        ),
        user:users ( name, email, phone, disability_type )
      `)
      .eq('id', req.params.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    // Only allow owner or caregiver to view
    const isOwner = data.user_id === req.user.id;
    const isCaregiver = data.caregiver?.user_id === req.user.id;

    if (!isOwner && !isCaregiver) {
      return res.status(403).json({ error: 'Not authorized to view this booking.' });
    }

    res.status(200).json({ booking: data });

  } catch (err) {
    res.status(500).json({ error: 'Could not fetch booking.' });
  }
};

// ─────────────────────────────────────────
// PATCH /api/bookings/:id/status
// ─────────────────────────────────────────
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['confirmed', 'completed', 'cancelled', 'in_progress'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });
    }

    const { data, error } = await supabaseAdmin
      .from('bookings')
      .update({ status })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    res.status(200).json({ message: `✅ Booking ${status}`, booking: data });

  } catch (err) {
    res.status(500).json({ error: 'Could not update booking.' });
  }
};

// ─────────────────────────────────────────
// DELETE /api/bookings/:id
// ─────────────────────────────────────────
const cancelBooking = async (req, res) => {
  try {
    const { data: booking } = await supabaseAdmin
      .from('bookings')
      .select('user_id, date, time')
      .eq('id', req.params.id)
      .single();

    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.user_id !== req.user.id) return res.status(403).json({ error: 'Not authorized.' });

    await supabaseAdmin
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', req.params.id);

    res.status(200).json({ message: '✅ Booking cancelled successfully.' });

  } catch (err) {
    res.status(500).json({ error: 'Could not cancel booking.' });
  }
};


// ─────────────────────────────────────────
// GET /api/bookings/caregiver — bookings WHERE caregiver is logged-in user
// ─────────────────────────────────────────
const getMyBookingsAsCaregiver = async (req, res) => {
  try {
    // Step 1: Get caregivers.id from user_id
    // bookings.caregiver_id = caregivers.id (NOT users.id)
    const { data: cgProfile, error: cgError } = await supabaseAdmin
      .from('caregivers')
      .select('id')
      .eq('user_id', req.user.id)
      .single();

    if (cgError || !cgProfile) {
      console.log('No caregiver profile for user:', req.user.id);
      return res.status(200).json({ bookings: [], count: 0 });
    }

    console.log('Caregiver profile id:', cgProfile.id, 'for user:', req.user.id);

    const { status } = req.query;

    // Step 2: Fetch bookings using caregivers.id
    let query = supabaseAdmin
      .from('bookings')
      .select(`
        *,
        recipient:users!bookings_user_id_fkey ( id, name, phone, location, disability_type )
      `)
      .eq('caregiver_id', cgProfile.id)
      .order('created_at', { ascending: false });

    if (status) query = query.eq('status', status);

    const { data, error } = await query;

    if (error) {
      console.error('Bookings fetch error:', error.message);
      // Fallback without join
      const { data: plain, error: e2 } = await supabaseAdmin
        .from('bookings')
        .select('*')
        .eq('caregiver_id', cgProfile.id)
        .order('created_at', { ascending: false });
      if (e2) return res.status(500).json({ error: e2.message });
      return res.status(200).json({ bookings: plain || [], count: (plain||[]).length });
    }

    console.log('Bookings found:', data?.length);
    res.status(200).json({ bookings: data || [], count: (data||[]).length });
  } catch (err) {
    console.error('getMyBookingsAsCaregiver error:', err.message);
    res.status(500).json({ error: 'Could not fetch caregiver bookings.' });
  }
};

// ─────────────────────────────────────────
// PATCH /api/bookings/:id/location
// Live GPS tracking — caregiver sends their position
// ─────────────────────────────────────────
const updateBookingLocation = async (req, res) => {
  try {
    const { lat, lng, accuracy } = req.body;

    if (lat == null || lng == null) {
      return res.status(400).json({ error: 'lat and lng are required.' });
    }

    const { data, error } = await supabaseAdmin
      .from('bookings')
      .update({
        caregiver_lat:        lat,
        caregiver_lng:        lng,
        location_updated_at:  new Date().toISOString(),
      })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) {
      console.error('Supabase location update error:', error.message);
      return res.status(500).json({ error: error.message });
    }

    // Broadcast location update via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.emit(`location_update_${req.params.id}`, {
        booking_id:   req.params.id,
        caregiver_lat: lat,
        caregiver_lng: lng,
        accuracy:      accuracy ?? null,
        timestamp:     new Date().toISOString(),
      });
    }

    res.status(200).json({ message: '📍 Location updated', booking: data });

  } catch (err) {
    console.error('Update location error:', err.message);
    res.status(500).json({ error: 'Could not update location.' });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
  getMyBookingsAsCaregiver,
  updateBookingLocation,
};