import { useState, useEffect, useCallback, useRef, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import PageMessages from './PageMessages';

const NAV = [
  { id: 'dashboard', icon: '⬡', label: 'Dashboard' },
  { id: 'caregivers', icon: '👥', label: 'Caregivers' },
  { id: 'messages',  icon: '💬', label: 'Messages'  },
  { id: 'ai',        icon: '🤖', label: 'AI Assistant' },
  { id: 'emergency', icon: '🚨', label: 'Emergency'  },
  { id: 'schedule',  icon: '📅', label: 'Schedule'   },
  { id: 'settings',  icon: '⚙️', label: 'Settings'   },
];

// ── All styles outside component so they never re-create on render ──
const S = {
  layout:   { display: 'flex', minHeight: '100vh', background: '#080808', fontFamily: "'Outfit', sans-serif", color: '#fff' },
  sidebar:  { width: 240, minWidth: 240, background: '#0a0a0a', borderRight: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', padding: '1.5rem 0' },
  logo:     { fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.6rem', letterSpacing: '.08em', padding: '0 1.5rem', marginBottom: '2rem' },
  main:     { flex: 1, padding: '2rem', overflowY: 'auto', maxHeight: '100vh' },
  card:     { background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '1.5rem' },
  h1:       { fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.8rem', letterSpacing: '.04em', marginBottom: '.3rem' },
  sub:      { color: 'rgba(255,255,255,0.4)', marginBottom: '1.5rem', fontSize: '.9rem' },
  grid4:    { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' },
  grid2:    { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' },
  btn:      { padding: '.55rem 1.1rem', background: '#FF6B00', color: '#000', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 700, fontSize: '.82rem', whiteSpace: 'nowrap' },
  btnGhost: { padding: '.55rem 1.1rem', background: 'transparent', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 600, fontSize: '.82rem' },
  input:    { flex: 1, padding: '.75rem 1rem', background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#fff', fontFamily: "'Outfit', sans-serif", fontSize: '.88rem', outline: 'none' },
  navItem:  (active) => ({ display: 'flex', alignItems: 'center', gap: '.8rem', padding: '.72rem 1.5rem', cursor: 'pointer', fontSize: '.87rem', fontWeight: 600, borderRadius: '0 12px 12px 0', margin: '1px 0', transition: 'background .15s', background: active ? 'rgba(255,107,0,0.1)' : 'transparent', color: active ? '#FF6B00' : 'rgba(255,255,255,0.45)', borderLeft: active ? '3px solid #FF6B00' : '3px solid transparent' }),
  statCard: (color) => ({ background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '1.2rem', borderTop: `3px solid ${color}` }),
  badge:    (rgb) => ({ padding: '.22rem .65rem', borderRadius: 100, fontSize: '.7rem', fontWeight: 700, background: `rgba(${rgb},0.12)`, color: `rgb(${rgb})` }),
};

// ── Skeleton loader ──
const Skeleton = ({ h = 60, br = 10 }) => (
  <div style={{ height: h, borderRadius: br, background: '#1a1a1a', marginBottom: 8, opacity: 0.6 }} />
);

// ── Memoized Sidebar — only re-renders when page changes ──
const Sidebar = memo(({ page, setPage, user, onLogout }) => (
  <div style={S.sidebar}>
    <div style={S.logo}>Assist<span style={{ color: '#FF6B00' }}>Link</span></div>
    {NAV.map(n => (
      <div key={n.id} style={S.navItem(page === n.id)} onClick={() => setPage(n.id)}>
        <span>{n.icon}</span><span>{n.label}</span>
      </div>
    ))}
    <div style={{ marginTop: 'auto', padding: '0 1rem' }}>
      <div style={{ padding: '.9rem 1rem', background: '#141414', borderRadius: 12, marginBottom: '.8rem' }}>
        <div style={{ fontSize: '.82rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
        <div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,0.35)', textTransform: 'capitalize', marginTop: 2 }}>{user?.role} · {user?.location || 'India'}</div>
      </div>
      <button onClick={onLogout} style={{ ...S.btnGhost, width: '100%' }}>Sign Out</button>
    </div>
  </div>
));

// ── Individual page components (all memoized) ──

const PageDashboard = memo(({ bookings, caregivers, loadingB, loadingC, navigate }) => (
  <div>
    <div style={S.h1}>Dashboard</div>
    <div style={S.grid4}>
      {[
        { icon: '📋', value: bookings.length, label: 'Total Bookings', color: '#FF6B00' },
        { icon: '✅', value: bookings.filter(b => b.status === 'confirmed').length, label: 'Confirmed', color: '#00E676' },
        { icon: '👥', value: caregivers.length, label: 'Caregivers', color: '#3B82F6' },
        { icon: '🤖', value: Math.min(caregivers.length, 5), label: 'AI Matches', color: '#A855F7' },
      ].map(s => (
        <div key={s.label} style={S.statCard(s.color)}>
          <div style={{ fontSize: '1.4rem', marginBottom: '.3rem' }}>{s.icon}</div>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '2rem', color: s.color, lineHeight: 1 }}>{s.value}</div>
          <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.38)', textTransform: 'uppercase', letterSpacing: '.06em', marginTop: '.3rem' }}>{s.label}</div>
        </div>
      ))}
    </div>
    <div style={S.grid2}>
      <div style={S.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <span style={{ fontWeight: 700 }}>Recent Bookings</span>
          <button style={S.btn} onClick={() => navigate('/booking')}>+ Book Care</button>
        </div>
        {loadingB ? [1,2,3].map(i => <Skeleton key={i} h={48} />) :
         bookings.length === 0
          ? <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '.85rem' }}>No bookings yet. <span style={{ color: '#FF6B00', cursor: 'pointer' }} onClick={() => navigate('/booking')}>Book now →</span></p>
          : bookings.slice(0, 5).map(b => (
            <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.65rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <div>
                <div style={{ fontSize: '.86rem', fontWeight: 600, textTransform: 'capitalize' }}>{b.service_type?.replace('_', ' ')}</div>
                <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.35)' }}>{b.date} · {b.time}</div>
              </div>
              <div style={{ display: 'flex', gap: '.4rem', alignItems: 'center' }}>
                {b.status === 'in_progress' && (
                  <button style={{ ...S.btn, background: '#3B82F6', color: '#fff', fontSize: '.72rem', padding: '.3rem .7rem' }} onClick={() => navigate(`/tracking/${b.id}`)}>🗺️ Track</button>
                )}
                <span style={S.badge(b.status === 'confirmed' ? '0,230,118' : b.status === 'in_progress' ? '59,130,246' : '255,107,0')}>{b.status}</span>
              </div>
            </div>
          ))
        }
      </div>
      <div style={S.card}>
        <div style={{ fontWeight: 700, marginBottom: '1rem' }}>Top Caregivers</div>
        {loadingC ? [1,2,3].map(i => <Skeleton key={i} h={48} />) :
         caregivers.length === 0
          ? <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '.85rem' }}>No caregivers found yet.</p>
          : caregivers.slice(0, 5).map(c => (
            <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.65rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ display: 'flex', gap: '.7rem', alignItems: 'center' }}>
                {c.photo_url ? (
                  <img src={c.photo_url} alt={c.users?.name} style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,107,0,0.3)' }} />
                ) : (
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,107,0,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>🩺</div>
                )}
                <div>
                  <div style={{ fontSize: '.86rem', fontWeight: 600 }}>{c.users?.name || 'Caregiver'}</div>
                  <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.35)' }}>{c.specialty || 'General Care'}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '.4rem', alignItems: 'center' }}>
                <span style={{ fontSize: '.76rem', color: '#FF6B00' }}>★ {c.rating || '4.8'}</span>
                <button style={S.btn} onClick={() => navigate('/booking')}>Book</button>
              </div>
            </div>
          ))
        }
      </div>
    </div>
  </div>
));

const PageCaregivers = memo(({ caregivers, loading, navigate, onRefresh }) => (
  <div>
    <div style={S.h1}>Find Caregivers</div>
    <p style={S.sub}>Browse verified caregivers matched by AI</p>
    <button style={{ ...S.btn, marginBottom: '1rem', background: 'rgba(255,107,0,0.1)', border: '1px solid rgba(255,107,0,0.3)' }} onClick={onRefresh} disabled={loading}>
      🔄 Refresh Caregivers
    </button>
    {loading
      ? <div style={S.grid4}>{[1,2,3,4].map(i => <Skeleton key={i} h={180} br={14} />)}</div>
      : caregivers.length === 0
        ? <div style={{ ...S.card, textAlign: 'center', padding: '3rem' }}><div style={{ fontSize: '2rem', marginBottom: '.8rem' }}>👥</div><p style={{ color: 'rgba(255,255,255,0.4)' }}>No caregivers yet. Add them in Supabase.</p></div>
        : <div style={S.grid4}>
            {caregivers.map(c => (
              <div key={c.id} style={{ ...S.card, transition: 'border-color .2s', cursor: 'default' }}
                onMouseEnter={e => e.currentTarget.style.borderColor = '#FF6B00'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'}
              >
                {c.photo_url ? (
                  <img src={c.photo_url} alt={c.users?.name} style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', marginBottom: '.8rem', border: '3px solid rgba(255,107,0,0.2)' }} />
                ) : (
                  <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(255,107,0,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', marginBottom: '.8rem' }}>🩺</div>
                )}
                <div style={{ fontWeight: 700, marginBottom: '.2rem' }}>{c.users?.name || 'Caregiver'}</div>
                <div style={{ fontSize: '.76rem', color: 'rgba(255,255,255,0.4)', marginBottom: '.3rem' }}>{c.specialty || 'General Care'}</div>
                {c.description && (
                  <div style={{ fontSize: '.74rem', color: 'rgba(255,255,255,0.35)', marginBottom: '.5rem', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.description}</div>
                )}
                <div style={{ fontSize: '.76rem', color: '#FF6B00', marginBottom: '.9rem' }}>★ {c.rating || '4.8'} · {c.total_sessions || 0} sessions</div>
                <button style={{ ...S.btn, width: '100%' }} onClick={() => navigate('/booking')}>Book Session</button>
              </div>
            ))}
          </div>
    }
  </div>
));

const PageAI = memo(({ messages, input, setInput, onSend, loading }) => {
  const bottomRef = useRef(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  return (
    <div>
      <div style={S.h1}>AI Assistant</div>
      <p style={S.sub}>Powered by Claude AI · Ask anything about care</p>
      <div style={{ ...S.card, display: 'flex', flexDirection: 'column', height: '68vh' }}>
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '.7rem', paddingBottom: '1rem' }}>
          {messages.map((m, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
              <div style={{ maxWidth: '78%', padding: '.75rem 1rem', borderRadius: 14, fontSize: '.87rem', lineHeight: 1.65, background: m.role === 'user' ? '#FF6B00' : '#1c1c1c', color: m.role === 'user' ? '#000' : '#fff', fontWeight: m.role === 'user' ? 600 : 400 }}>
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', gap: '.3rem', padding: '.75rem 1rem', background: '#1c1c1c', borderRadius: 14, width: 'fit-content' }}>
              {[0,1,2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#FF6B00', animation: `bounce .8s ${i*.15}s infinite ease-in-out` }} />)}
            </div>
          )}
          <div ref={bottomRef} />
        </div>
        <div style={{ display: 'flex', gap: '.7rem', borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: '1rem' }}>
          <input style={S.input} placeholder="Ask about caregivers, bookings, or care advice..." value={input}
            onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && onSend()} />
          <button style={S.btn} onClick={onSend} disabled={loading}>Send</button>
        </div>
      </div>
      <style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
    </div>
  );
});

const PageEmergency = memo(({ sosActive, onSOS, onCancel }) => (
  <div>
    <div style={S.h1}>Emergency SOS</div>
    <p style={S.sub}>Tap the button to alert your caregiver and contacts instantly</p>
    <div style={{ ...S.card, textAlign: 'center', padding: '3rem' }}>
      <div onClick={!sosActive ? onSOS : undefined} style={{ width: 160, height: 160, borderRadius: '50%', margin: '0 auto 2rem', background: sosActive ? 'rgba(255,68,68,0.2)' : 'rgba(255,68,68,0.1)', border: `4px solid ${sosActive ? '#ff4444' : 'rgba(255,68,68,0.3)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: sosActive ? 'default' : 'pointer', fontSize: '3rem', transition: 'all .3s', boxShadow: sosActive ? '0 0 60px rgba(255,68,68,0.4)' : 'none', animation: sosActive ? 'pulse 1.5s infinite' : 'none' }}>🆘</div>
      <h3 style={{ fontWeight: 700, marginBottom: '.5rem', fontSize: '1.15rem' }}>{sosActive ? '🚨 Alert Sent! Help is on the way' : 'Press for Emergency'}</h3>
      <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '.84rem', maxWidth: 360, margin: '0 auto' }}>{sosActive ? 'Your location has been shared with caregivers and emergency contacts.' : 'This alerts your caregiver, family contacts, and shares your GPS location.'}</p>
      {sosActive && <button style={{ ...S.btnGhost, marginTop: '1.5rem', color: '#ff6b6b', borderColor: 'rgba(255,68,68,0.3)' }} onClick={onCancel}>Cancel Alert</button>}
    </div>
    <style>{`@keyframes pulse{0%,100%{box-shadow:0 0 30px rgba(255,68,68,0.3)}50%{box-shadow:0 0 60px rgba(255,68,68,0.6)}}`}</style>
  </div>
));

const PageSchedule = memo(({ bookings, loading, navigate }) => (
  <div>
    <div style={S.h1}>My Schedule</div>
    <div style={{ ...S.card, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
      <span style={{ fontWeight: 700 }}>March 2026</span>
      <button style={S.btn} onClick={() => navigate('/booking')}>+ New Booking</button>
    </div>
    {loading ? [1,2,3].map(i => <Skeleton key={i} h={68} br={12} />) :
     bookings.length === 0
      ? <div style={{ ...S.card, textAlign: 'center', padding: '3rem' }}><div style={{ fontSize: '2rem', marginBottom: '.8rem' }}>📅</div><p style={{ color: 'rgba(255,255,255,0.4)' }}>No upcoming sessions. <span style={{ color: '#FF6B00', cursor: 'pointer' }} onClick={() => navigate('/booking')}>Book one now →</span></p></div>
      : bookings.map(b => (
        <div key={b.id} style={{ ...S.card, marginBottom: '.7rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 700, textTransform: 'capitalize' }}>{b.service_type?.replace('_', ' ')}</div>
            <div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,0.38)', marginTop: 2 }}>{b.date} · {b.time} · {b.duration}h · {b.location || 'TBD'}</div>
          </div>
          <span style={S.badge('0,230,118')}>{b.status}</span>
        </div>
      ))
    }
  </div>
));

// PageMessages is imported from PageMessages.jsx

const PageSettings = memo(({ user }) => (
  <div>
    <div style={S.h1}>Settings</div>
    <div style={S.card}>
      <h3 style={{ fontWeight: 700, marginBottom: '1.2rem' }}>Your Profile</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        {[['Name', user?.name], ['Email', user?.email], ['Role', user?.role], ['Location', user?.location], ['Language', user?.language], ['Phone', user?.phone]].map(([label, val]) => (
          <div key={label}>
            <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.38)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '.3rem' }}>{label}</div>
            <div style={{ padding: '.65rem 1rem', background: '#1a1a1a', borderRadius: 8, fontSize: '.88rem', color: val ? '#fff' : 'rgba(255,255,255,0.25)', textTransform: label === 'Role' ? 'capitalize' : 'none' }}>{val || 'Not set'}</div>
          </div>
        ))}
      </div>
    </div>
  </div>
));

// ══════════════════════════════════════════════════
// MAIN DASHBOARD COMPONENT
// ══════════════════════════════════════════════════
export default function Dashboard() {
  const navigate        = useNavigate();
  const { user, logout } = useAuth();

  const [page, setPage]             = useState('dashboard');
  const [bookings, setBookings]     = useState([]);
  const [caregivers, setCaregivers] = useState([]);
  const [loadingB, setLoadingB]     = useState(false);
  const [loadingC, setLoadingC]     = useState(false);
  const [sosActive, setSosActive]   = useState(false);
  const [aiInput, setAiInput]       = useState('');
  const [aiLoading, setAiLoading]   = useState(false);
  const [aiMessages, setAiMessages] = useState([
    { role: 'ai', text: `Hi ${user?.name?.split(' ')[0] || 'there'}! 👋 I'm your AssistLink AI assistant. How can I help you today?` }
  ]);

  // Fetch data once on mount — cleanup prevents state update on unmounted component
  useEffect(() => {
    let alive = true;
    setLoadingB(true);
    api.bookings.getMy()
      .then(d  => { if (alive) setBookings(d.bookings || []); })
      .catch(() => {})
      .finally(() => { if (alive) setLoadingB(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    setLoadingC(true);
    api.caregivers.getAll({})
      .then(d  => { if (alive) setCaregivers(d.caregivers || []); })
      .catch(() => {})
      .finally(() => { if (alive) setLoadingC(false); });
    return () => { alive = false; };
  }, []);

  // Stable callbacks — won't cause child re-renders
  const sendAI = useCallback(async () => {
    const msg = aiInput.trim();
    if (!msg || aiLoading) return;
    setAiInput('');
    setAiMessages(prev => [...prev, { role: 'user', text: msg }]);
    setAiLoading(true);
    try {
      const { reply } = await api.ai.chat(msg);
      setAiMessages(prev => [...prev, { role: 'ai', text: reply }]);
    } catch {
      setAiMessages(prev => [...prev, { role: 'ai', text: 'AI assistant temporarily unavailable.' }]);
    } finally {
      setAiLoading(false);
    }
  }, [aiInput, aiLoading]);

  const refreshCaregivers = useCallback(async () => {
    setLoadingC(true);
    try {
      const d = await api.caregivers.getAll({});
      setCaregivers(d.caregivers || []);
    } catch {
      // Handle error silently
    } finally {
      setLoadingC(false);
    }
  }, []);

  const triggerSOS = useCallback(async () => {
    setSosActive(true);
    const send = (lat, lng) => api.emergency.sos({ location_lat: lat, location_lng: lng }).catch(() => {});
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => send(pos.coords.latitude, pos.coords.longitude),
        ()  => send(null, null),
        { timeout: 5000 }
      );
    } else send(null, null);
  }, []);

  const handleLogout = useCallback(async () => {
    await logout();
    navigate("/", { replace: true });
  }, [logout, navigate]);

  return (
    <div style={S.layout}>
      <Sidebar page={page} setPage={setPage} user={user} onLogout={handleLogout} />
      <main style={S.main}>
        {page === 'dashboard'  && <PageDashboard  bookings={bookings} caregivers={caregivers} loadingB={loadingB} loadingC={loadingC} navigate={navigate} />}
        {page === 'caregivers' && <PageCaregivers caregivers={caregivers} loading={loadingC} navigate={navigate} onRefresh={refreshCaregivers} />}
        {page === 'ai'         && <PageAI         messages={aiMessages} input={aiInput} setInput={setAiInput} onSend={sendAI} loading={aiLoading} />}
        {page === 'emergency'  && <PageEmergency  sosActive={sosActive} onSOS={triggerSOS} onCancel={() => setSosActive(false)} />}
        {page === 'schedule'   && <PageSchedule   bookings={bookings} loading={loadingB} navigate={navigate} />}
        {page === 'messages'   && <PageMessages   user={user} />}
        {page === 'settings'   && <PageSettings   user={user} />}
      </main>
    </div>
  );
}