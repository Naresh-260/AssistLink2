const express      = require('express');
const router       = express.Router();
const { protect }  = require('../middlewares/auth.middleware');
const { supabaseAdmin } = require('../config/supabase');

// GET /api/messages/:roomId
router.get('/:roomId', protect, async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('messages')
      .select('*')
      .eq('room_id', req.params.roomId)
      .order('created_at', { ascending: true })
      .limit(100);

    if (error) {
      console.error('Messages fetch error:', error.message);
      return res.status(500).json({ error: error.message });
    }
    res.json({ messages: data || [] });
  } catch (err) {
    console.error('Messages route error:', err.message);
    res.status(500).json({ error: 'Could not fetch messages.' });
  }
});

// POST /api/messages
router.post('/', protect, async (req, res) => {
  try {
    const { room_id, receiver_id, content } = req.body;
    if (!room_id || !content) {
      return res.status(400).json({ error: 'room_id and content are required.' });
    }

    const { data, error } = await supabaseAdmin
      .from('messages')
      .insert({
        room_id,
        sender_id:   req.user.id,
        receiver_id: receiver_id || null,
        content,
        is_read:     false,
      })
      .select()
      .single();

    if (error) {
      console.error('Message insert error:', error.message);
      return res.status(500).json({ error: error.message });
    }
    res.status(201).json({ message: data });
  } catch (err) {
    console.error('Message post error:', err.message);
    res.status(500).json({ error: 'Could not save message.' });
  }
});

module.exports = router;