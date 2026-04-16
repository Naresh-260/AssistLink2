import { useState, useEffect, useRef, useCallback, memo } from 'react';
import { io } from 'socket.io-client';
import { api } from '../lib/api';

const S = {
  card:    { background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '1.5rem' },
  btn:     { padding: '.55rem 1.1rem', background: '#FF6B00', color: '#000', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 700, fontSize: '.82rem' },
  btnGhost:{ padding: '.55rem 1.1rem', background: 'transparent', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 600, fontSize: '.82rem' },
  input:   { flex: 1, padding: '.75rem 1rem', background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#fff', fontFamily: "'Outfit', sans-serif", fontSize: '.88rem', outline: 'none' },
};

// ── Caregiver contact card ──
const ContactCard = memo(({ booking, active, onClick }) => {
  const name      = booking.caregivers?.users?.name || 'Caregiver';
  const specialty = booking.caregivers?.specialty    || 'General Care';
  return (
    <div onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: '.9rem',
      padding: '.9rem 1rem', borderRadius: 12, cursor: 'pointer',
      background: active ? 'rgba(255,107,0,0.1)' : 'transparent',
      border: `1px solid ${active ? 'rgba(255,107,0,0.3)' : 'transparent'}`,
      marginBottom: '.4rem', transition: 'all .15s',
    }}>
      <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'rgba(255,107,0,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', flexShrink: 0 }}>🩺</div>
      <div style={{ overflow: 'hidden' }}>
        <div style={{ fontWeight: 700, fontSize: '.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</div>
        <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.35)', marginTop: 1 }}>{specialty}</div>
        <div style={{ fontSize: '.68rem', color: active ? '#FF6B00' : 'rgba(255,255,255,0.25)', marginTop: 2, textTransform: 'capitalize' }}>
          {booking.status} · {booking.date || 'TBD'}
        </div>
      </div>
    </div>
  );
});

// ── Main Messages component ──
export default function PageMessages({ user }) {
  const [bookings, setBookings]     = useState([]);
  const [active, setActive]         = useState(null);   // active booking
  const [messages, setMessages]     = useState([]);
  const [input, setInput]           = useState('');
  const [loadingB, setLoadingB]     = useState(true);
  const [loadingM, setLoadingM]     = useState(false);
  const [typing, setTyping]         = useState(false);
  const [sending, setSending]       = useState(false);

  const socketRef  = useRef(null);
  const bottomRef  = useRef(null);
  const typingTimer = useRef(null);

  // ── Load confirmed bookings (these are the people you can message) ──
  useEffect(() => {
    let alive = true;
    api.bookings.getMy()
      .then(d => {
        if (!alive) return;
        const confirmed = (d.bookings || []).filter(b =>
          b.status === 'confirmed' || b.status === 'pending'
        );
        setBookings(confirmed);
        if (confirmed.length > 0) setActive(confirmed[0]);
      })
      .catch(() => {})
      .finally(() => { if (alive) setLoadingB(false); });
    return () => { alive = false; };
  }, []);

  // ── Connect socket.io ──
  useEffect(() => {
    const socket = io('http://localhost:3001', { transports: ['polling', 'websocket'], upgrade: true });
    socketRef.current = socket;
    return () => socket.disconnect();
  }, []);

  // ── Join room + load history when active booking changes ──
  useEffect(() => {
    if (!active || !socketRef.current) return;

    const roomId = getRoomId(active);
    if (!roomId) { console.error('No roomId for booking:', active); return; }
    setLoadingM(true);
    setMessages([]);

    // Join socket room
    socketRef.current.emit('join_room', roomId);

    // Load message history
    fetch(`http://localhost:3001/api/messages/${roomId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('assistlink_token')}` }
    })
      .then(r => r.json())
      .then(d => setMessages(d.messages || []))
      .catch(() => {})
      .finally(() => setLoadingM(false));

    // Listen for incoming messages
    const onReceive = (msg) => {
      setMessages(prev => {
        // avoid duplicates
        if (prev.find(m => m.id === msg.id || (m._tempId && m._tempId === msg._tempId))) return prev;
        return [...prev, msg];
      });
    };
    const onTyping     = () => setTyping(true);
    const onStopTyping = () => setTyping(false);

    socketRef.current.on('receive_message', onReceive);
    socketRef.current.on('user_typing',     onTyping);
    socketRef.current.on('user_stop_typing',onStopTyping);

    return () => {
      socketRef.current.off('receive_message', onReceive);
      socketRef.current.off('user_typing',     onTyping);
      socketRef.current.off('user_stop_typing',onStopTyping);
    };
  }, [active?.id]);

  // ── Scroll to bottom on new messages ──
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  // ── Room ID = sorted user IDs joined ──
  // booking.caregiver = joined caregivers row (has .id = caregiver table id)
  // We need the caregiver's USER id for the room, stored in caregiver_id on booking
  const getCaregiverUserId = (booking) => {
    return booking.caregiver?.users?.id   // from join
        || booking.caregiver_user_id      // fallback
        || booking.caregiver_id;          // last resort (may be caregiver table id)
  };

  const getRoomId = (booking) => {
    const cgUserId = getCaregiverUserId(booking);
    if (!cgUserId) return null;
    return [user.id, cgUserId].sort().join('_');
  };

  // ── Send message ──
  const sendMessage = useCallback(async () => {
    const content = input.trim();
    if (!content || !active || sending) return;
    setInput('');
    setSending(true);

    const caregiverId = getCaregiverUserId(active);
    const roomId      = getRoomId(active);
    if (!roomId || !caregiverId) {
      console.error('Cannot determine caregiver ID from booking:', active);
      alert('Unable to send message — caregiver info missing. Please refresh.');
      setSending(false);
      return;
    }
    const tempId      = `temp_${Date.now()}`;

    // Optimistic UI — show immediately
    const optimistic = {
      _tempId:    tempId,
      room_id:    roomId,
      sender_id:  user.id,
      receiver_id:caregiverId,
      content,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, optimistic]);

    try {
      // Save to DB
      const { message: saved } = await fetch('http://localhost:3001/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type':  'application/json',
          Authorization:   `Bearer ${localStorage.getItem('assistlink_token')}`,
        },
        body: JSON.stringify({ room_id: roomId, receiver_id: caregiverId, content }),
      }).then(r => r.json());

      // Emit via socket so caregiver sees it in real time
      socketRef.current?.emit('send_message', {
        ...saved,
        _tempId: tempId,
        roomId,
      });

      // Replace optimistic with saved
      setMessages(prev => prev.map(m => m._tempId === tempId ? { ...saved, _tempId: tempId } : m));
    } catch {
      // On error remove optimistic message
      setMessages(prev => prev.filter(m => m._tempId !== tempId));
    } finally {
      setSending(false);
    }
  }, [input, active, sending, user.id]);

  // ── Typing indicator ──
  const handleTyping = (e) => {
    setInput(e.target.value);
    if (!active || !socketRef.current) return;
    const roomId = getRoomId(active);
    socketRef.current.emit('typing', { roomId, userId: user.id });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socketRef.current?.emit('stop_typing', { roomId, userId: user.id });
    }, 1200);
  };

  const caregiverName = active?.caregiver?.users?.name || 'Caregiver';

  return (
    <div>
      <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.8rem', letterSpacing: '.04em', marginBottom: '.3rem' }}>Messages</div>
      <p style={{ color: 'rgba(255,255,255,0.4)', marginBottom: '1.5rem', fontSize: '.9rem' }}>
        Chat with your caregivers in real time
      </p>

      {loadingB ? (
        <div style={{ ...S.card, textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '1.5rem', marginBottom: '.8rem' }}>⏳</div>
          <p style={{ color: 'rgba(255,255,255,0.4)' }}>Loading your conversations...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div style={{ ...S.card, textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>💬</div>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontWeight: 600, marginBottom: '.5rem' }}>No active bookings yet</p>
          <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '.84rem', maxWidth: 340, margin: '0 auto' }}>
            You can message caregivers once you have a confirmed or pending booking. Book a caregiver to start chatting!
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '1rem', height: '72vh' }}>

          {/* ── Left: contact list ── */}
          <div style={{ ...S.card, padding: '1rem', overflowY: 'auto' }}>
            <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.35)', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: '.8rem', paddingLeft: '.3rem' }}>
              Your Caregivers
            </div>
            {bookings.map(b => (
              <ContactCard
                key={b.id}
                booking={b}
                active={active?.id === b.id}
                onClick={() => setActive(b)}
              />
            ))}
          </div>

          {/* ── Right: chat window ── */}
          <div style={{ ...S.card, padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            {/* Header */}
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,107,0,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>🩺</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '.92rem' }}>{caregiverName}</div>
                <div style={{ fontSize: '.72rem', color: typing ? '#00E676' : 'rgba(255,255,255,0.3)', marginTop: 1 }}>
                  {typing ? '✍️ typing...' : active?.caregivers?.specialty || 'Caregiver'}
                </div>
              </div>
              <div style={{ marginLeft: 'auto' }}>
                <span style={{ padding: '.22rem .65rem', borderRadius: 100, fontSize: '.7rem', fontWeight: 700, background: 'rgba(0,230,118,0.12)', color: '#00E676' }}>
                  {active?.status}
                </span>
              </div>
            </div>

            {/* Messages area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.2rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '.6rem' }}>
              {loadingM ? (
                <div style={{ textAlign: 'center', marginTop: '3rem', color: 'rgba(255,255,255,0.3)', fontSize: '.85rem' }}>
                  Loading messages...
                </div>
              ) : messages.length === 0 ? (
                <div style={{ textAlign: 'center', marginTop: '3rem' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '.8rem' }}>👋</div>
                  <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '.85rem' }}>
                    No messages yet. Say hello to {caregiverName}!
                  </p>
                </div>
              ) : (
                messages.map((m, i) => {
                  const isMe = m.sender_id === user.id;
                  return (
                    <div key={m.id || m._tempId || i} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                      <div style={{
                        maxWidth: '72%', padding: '.7rem 1rem', borderRadius: isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                        background: isMe ? '#FF6B00' : '#1c1c1c',
                        color: isMe ? '#000' : '#fff',
                        fontSize: '.87rem', lineHeight: 1.6,
                        fontWeight: isMe ? 600 : 400,
                        opacity: m._tempId ? 0.7 : 1,
                      }}>
                        {m.content}
                        <div style={{ fontSize: '.62rem', color: isMe ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.3)', marginTop: '.3rem', textAlign: 'right' }}>
                          {m._tempId ? 'sending...' : new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Typing bubble */}
              {typing && (
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <div style={{ padding: '.7rem 1rem', borderRadius: '14px 14px 14px 4px', background: '#1c1c1c', display: 'flex', gap: '.3rem', alignItems: 'center' }}>
                    {[0,1,2].map(i => (
                      <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#FF6B00', animation: `bounce .8s ${i*.15}s infinite` }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid rgba(255,255,255,0.07)', display: 'flex', gap: '.7rem' }}>
              <input
                style={S.input}
                placeholder={`Message ${caregiverName}...`}
                value={input}
                onChange={handleTyping}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              />
              <button style={{ ...S.btn, opacity: sending ? .6 : 1 }} onClick={sendMessage} disabled={sending}>
                {sending ? '...' : 'Send →'}
              </button>
            </div>
          </div>
        </div>
      )}
      <style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
    </div>
  );
}