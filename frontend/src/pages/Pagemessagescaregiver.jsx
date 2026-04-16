import { useState, useEffect, useRef, useCallback, memo } from 'react';
import { io } from 'socket.io-client';

const S = {
  card:    { background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '1.5rem' },
  btn:     { padding: '.55rem 1.1rem', background: '#00E676', color: '#000', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 700, fontSize: '.82rem' },
  input:   { flex: 1, padding: '.75rem 1rem', background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#fff', fontFamily: "'Outfit', sans-serif", fontSize: '.88rem', outline: 'none' },
};

const ContactCard = memo(({ booking, active, onClick }) => {
  const name = booking.recipient?.name || booking.recipient_name || 'Care Recipient';
  return (
    <div onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: '.9rem',
      padding: '.9rem 1rem', borderRadius: 12, cursor: 'pointer',
      background: active ? 'rgba(0,230,118,0.1)' : 'transparent',
      border: `1px solid ${active ? 'rgba(0,230,118,0.3)' : 'transparent'}`,
      marginBottom: '.4rem', transition: 'all .15s',
    }}>
      <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'rgba(0,230,118,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', flexShrink: 0 }}>♿</div>
      <div style={{ overflow: 'hidden' }}>
        <div style={{ fontWeight: 700, fontSize: '.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</div>
        <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.35)', marginTop: 1, textTransform: 'capitalize' }}>{booking.service_type?.replace(/_/g,' ') || 'Care Session'}</div>
        <div style={{ fontSize: '.68rem', color: active ? '#00E676' : 'rgba(255,255,255,0.25)', marginTop: 2, textTransform: 'capitalize' }}>
          {booking.status} · {booking.date || 'TBD'}
        </div>
      </div>
    </div>
  );
});

export default function PageMessagesCaregiver({ user, bookings: propBookings = [] }) {
  const [bookings, setBookings]   = useState([]);
  const [active, setActive]       = useState(null);
  const [messages, setMessages]   = useState([]);
  const [input, setInput]         = useState('');
  const [loadingB, setLoadingB]   = useState(false);
  const [loadingM, setLoadingM]   = useState(false);
  const [typing, setTyping]       = useState(false);
  const [sending, setSending]     = useState(false);

  const socketRef   = useRef(null);
  const bottomRef   = useRef(null);
  const typingTimer = useRef(null);

  // ── Use bookings from parent (already fetched) ──
  useEffect(() => {
    const active = propBookings.filter(b => b.status === 'confirmed' || b.status === 'pending');
    setBookings(active);
    if (active.length > 0) setActive(active[0]);
  }, [propBookings]);

  // ── Socket connect ──
  useEffect(() => {
    const socket = io('http://localhost:3001', { transports: ['polling', 'websocket'], upgrade: true });
    socketRef.current = socket;
    return () => socket.disconnect();
  }, []);

  // ── Room ID — sorted so both sides generate same ID ──
  const getRecipientId = (booking) => booking.recipient?.id || booking.user_id || booking.recipient_id;

  const getRoomId = (booking) => {
    const recipientId = getRecipientId(booking);
    if (!recipientId) return null;
    return [user.id, recipientId].sort().join('_');
  };

  // ── Join room + load history ──
  useEffect(() => {
    if (!active || !socketRef.current) return;
    const roomId = getRoomId(active);
    if (!roomId) { console.error('No roomId for booking:', active); return; }
    setLoadingM(true);
    setMessages([]);
    socketRef.current.emit('join_room', roomId);

    fetch(`http://localhost:3001/api/messages/${roomId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('assistlink_token')}` }
    })
      .then(r => r.json())
      .then(d => setMessages(d.messages || []))
      .catch(() => {})
      .finally(() => setLoadingM(false));

    const onReceive    = (msg) => setMessages(prev => prev.find(m => m.id === msg.id || (m._tempId && m._tempId === msg._tempId)) ? prev : [...prev, msg]);
    const onTyping     = () => setTyping(true);
    const onStopTyping = () => setTyping(false);

    socketRef.current.on('receive_message',  onReceive);
    socketRef.current.on('user_typing',      onTyping);
    socketRef.current.on('user_stop_typing', onStopTyping);

    return () => {
      socketRef.current.off('receive_message',  onReceive);
      socketRef.current.off('user_typing',      onTyping);
      socketRef.current.off('user_stop_typing', onStopTyping);
    };
  }, [active?.id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, typing]);

  const sendMessage = useCallback(async () => {
    const content = input.trim();
    if (!content || !active || sending) return;
    setInput('');
    setSending(true);

    const recipientId = getRecipientId(active);
    const roomId      = getRoomId(active);
    if (!roomId || !recipientId) {
      console.error('Cannot determine recipient from booking:', active);
      setSending(false);
      return;
    }
    const tempId      = `temp_${Date.now()}`;

    const optimistic = { _tempId: tempId, room_id: roomId, sender_id: user.id, receiver_id: recipientId, content, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, optimistic]);

    try {
      const res  = await fetch('http://localhost:3001/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('assistlink_token')}` },
        body: JSON.stringify({ room_id: roomId, receiver_id: recipientId, content }),
      });
      const { message: saved } = await res.json();
      socketRef.current?.emit('send_message', { ...saved, _tempId: tempId, roomId });
      setMessages(prev => prev.map(m => m._tempId === tempId ? { ...saved, _tempId: tempId } : m));
    } catch {
      setMessages(prev => prev.filter(m => m._tempId !== tempId));
    } finally {
      setSending(false);
    }
  }, [input, active, sending, user.id]);

  const handleTyping = (e) => {
    setInput(e.target.value);
    if (!active || !socketRef.current) return;
    socketRef.current.emit('typing', { roomId: getRoomId(active), userId: user.id });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socketRef.current?.emit('stop_typing', { roomId: getRoomId(active), userId: user.id });
    }, 1200);
  };

  const recipientName = active?.recipient?.name || active?.recipient_name || 'Care Recipient';

  return (
    <div>
      <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.8rem', letterSpacing: '.04em', marginBottom: '.3rem' }}>Messages</div>
      <p style={{ color: 'rgba(255,255,255,0.4)', marginBottom: '1.5rem', fontSize: '.9rem' }}>Chat with your care recipients</p>

      {loadingB ? (
        <div style={{ ...S.card, textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'rgba(255,255,255,0.4)' }}>Loading conversations...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div style={{ ...S.card, textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>💬</div>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontWeight: 600, marginBottom: '.5rem' }}>No active bookings</p>
          <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '.84rem' }}>Accept a booking request to start messaging.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '1rem', height: '72vh' }}>

          {/* Contact list */}
          <div style={{ ...S.card, padding: '1rem', overflowY: 'auto' }}>
            <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.35)', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: '.8rem', paddingLeft: '.3rem' }}>
              Care Recipients
            </div>
            {bookings.map(b => (
              <ContactCard key={b.id} booking={b} active={active?.id === b.id} onClick={() => setActive(b)} />
            ))}
          </div>

          {/* Chat window */}
          <div style={{ ...S.card, padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(0,230,118,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>♿</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '.92rem' }}>{recipientName}</div>
                <div style={{ fontSize: '.72rem', color: typing ? '#00E676' : 'rgba(255,255,255,0.3)', marginTop: 1 }}>
                  {typing ? '✍️ typing...' : active?.service_type?.replace(/_/g,' ') || 'Care Session'}
                </div>
              </div>
              <div style={{ marginLeft: 'auto' }}>
                <span style={{ padding: '.22rem .65rem', borderRadius: 100, fontSize: '.7rem', fontWeight: 700, background: 'rgba(0,230,118,0.12)', color: '#00E676' }}>
                  {active?.status}
                </span>
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.2rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '.6rem' }}>
              {loadingM ? (
                <div style={{ textAlign: 'center', marginTop: '3rem', color: 'rgba(255,255,255,0.3)', fontSize: '.85rem' }}>Loading messages...</div>
              ) : messages.length === 0 ? (
                <div style={{ textAlign: 'center', marginTop: '3rem' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '.8rem' }}>👋</div>
                  <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '.85rem' }}>No messages yet. Greet {recipientName}!</p>
                </div>
              ) : messages.map((m, i) => {
                const isMe = m.sender_id === user.id;
                return (
                  <div key={m.id || m._tempId || i} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                    <div style={{ maxWidth: '72%', padding: '.7rem 1rem', borderRadius: isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px', background: isMe ? '#00E676' : '#1c1c1c', color: isMe ? '#000' : '#fff', fontSize: '.87rem', lineHeight: 1.6, fontWeight: isMe ? 600 : 400, opacity: m._tempId ? 0.7 : 1 }}>
                      {m.content}
                      <div style={{ fontSize: '.62rem', color: isMe ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.3)', marginTop: '.3rem', textAlign: 'right' }}>
                        {m._tempId ? 'sending...' : new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })}
              {typing && (
                <div style={{ display: 'flex' }}>
                  <div style={{ padding: '.7rem 1rem', borderRadius: '14px 14px 14px 4px', background: '#1c1c1c', display: 'flex', gap: '.3rem' }}>
                    {[0,1,2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#00E676', animation: `bounce .8s ${i*.15}s infinite` }} />)}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid rgba(255,255,255,0.07)', display: 'flex', gap: '.7rem' }}>
              <input style={S.input} placeholder={`Message ${recipientName}...`} value={input}
                onChange={handleTyping} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()} />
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