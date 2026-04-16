import { useState, useEffect, useCallback, useRef, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import PageMessagesCaregiver from './PageMessagesCaregiver';

const NAV = [
  { id: 'dashboard', icon: '⬡', label: 'Dashboard'        },
  { id: 'requests',  icon: '📋', label: 'Booking Requests' },
  { id: 'sessions',  icon: '✅', label: 'My Sessions'      },
  { id: 'messages',  icon: '💬', label: 'Messages'         },
  { id: 'ai',        icon: '🤖', label: 'AI Assistant'     },
  { id: 'schedule',  icon: '📅', label: 'Schedule'         },
  { id: 'settings',  icon: '⚙️', label: 'Settings'         },
];

const S = {
  layout:   { display: 'flex', minHeight: '100vh', background: '#080808', fontFamily: "'Outfit', sans-serif", color: '#fff' },
  sidebar:  { width: 240, minWidth: 240, background: '#0a0a0a', borderRight: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', padding: '1.5rem 0' },
  logo:     { fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.6rem', letterSpacing: '.08em', padding: '0 1.5rem', marginBottom: '2rem' },
  main:     { flex: 1, padding: '2rem', overflowY: 'auto', maxHeight: '100vh' },
  card:     { background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '1.5rem' },
  h1:       { fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.8rem', letterSpacing: '.04em', marginBottom: '.3rem' },
  sub:      { color: 'rgba(255,255,255,0.4)', marginBottom: '1.5rem', fontSize: '.9rem' },
  grid4:    { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1.5rem' },
  btn:      { padding: '.55rem 1.1rem', background: '#00E676', color: '#000', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 700, fontSize: '.82rem' },
  btnRed:   { padding: '.55rem 1.1rem', background: 'transparent', color: '#ff6b6b', border: '1px solid rgba(255,68,68,0.3)', borderRadius: 8, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 600, fontSize: '.82rem' },
  btnGhost: { padding: '.55rem 1.1rem', background: 'transparent', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 600, fontSize: '.82rem' },
  btnBlue:  { padding: '.55rem 1.1rem', background: '#3B82F6', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 700, fontSize: '.82rem' },
  input:    { flex: 1, padding: '.75rem 1rem', background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#fff', fontFamily: "'Outfit', sans-serif", fontSize: '.88rem', outline: 'none' },
  navItem:  (a) => ({ display: 'flex', alignItems: 'center', gap: '.8rem', padding: '.72rem 1.5rem', cursor: 'pointer', fontSize: '.87rem', fontWeight: 600, borderRadius: '0 12px 12px 0', margin: '1px 0', background: a ? 'rgba(0,230,118,0.1)' : 'transparent', color: a ? '#00E676' : 'rgba(255,255,255,0.45)', borderLeft: a ? '3px solid #00E676' : '3px solid transparent' }),
  statCard: (color) => ({ background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '1.2rem', borderTop: `3px solid ${color}` }),
  badge:    (rgb) => ({ padding: '.22rem .65rem', borderRadius: 100, fontSize: '.7rem', fontWeight: 700, background: `rgba(${rgb},0.12)`, color: `rgb(${rgb})` }),
  row:      { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.8rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' },
};

const Skeleton = ({ h = 60, br = 10 }) => (
  <div style={{ height: h, borderRadius: br, background: '#1a1a1a', marginBottom: 8, opacity: 0.5 }} />
);

// ── Location Tracking Banner shown during in_progress sessions ──
const LiveLocationBanner = ({ booking, location, locationError, elapsed }) => {
  const fmt = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div style={{
      background: 'rgba(59,130,246,0.08)',
      border: '1px solid rgba(59,130,246,0.3)',
      borderRadius: 14,
      padding: '1rem 1.25rem',
      marginBottom: '1rem',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      flexWrap: 'wrap',
    }}>
      {/* Pulsing dot */}
      <div style={{ position: 'relative', width: 12, height: 12, flexShrink: 0 }}>
        <div style={{
          width: 12, height: 12, borderRadius: '50%', background: '#3B82F6',
          position: 'absolute', animation: 'livePulse 1.5s ease-out infinite',
        }} />
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#3B82F6', position: 'absolute' }} />
      </div>

      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '.82rem', fontWeight: 700, color: '#3B82F6', marginBottom: 2 }}>
          📡 LIVE SESSION — {booking?.service_type?.replace(/_/g, ' ') || 'Care Session'}
        </div>
        <div style={{ fontSize: '.74rem', color: 'rgba(255,255,255,0.5)' }}>
          {locationError
            ? `⚠️ Location unavailable: ${locationError}`
            : location
              ? `✅ You are sharing your live location with ${booking?.recipient?.name || 'the recipient'}`
              : '⏳ Acquiring GPS location…'
          }
        </div>
      </div>

      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.6rem', color: '#3B82F6', lineHeight: 1 }}>
          {fmt(elapsed)}
        </div>
        <div style={{ fontSize: '.66rem', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '.06em' }}>
          elapsed
        </div>
      </div>

      {location && (
        <a
          href={`https://www.google.com/maps?q=${location.lat},${location.lng}`}
          target="_blank"
          rel="noreferrer"
          style={{ ...S.btnBlue, textDecoration: 'none', fontSize: '.76rem' }}
        >
          🗺 View on Map
        </a>
      )}
    </div>
  );
};

const Sidebar = memo(({ page, setPage, user, onLogout }) => (
  <div style={S.sidebar}>
    <div style={S.logo}>Assist<span style={{ color: '#00E676' }}>Link</span></div>
    <div style={{ padding: '.4rem 1.2rem', marginBottom: '1rem' }}>
      <div style={{ background: 'rgba(0,230,118,0.1)', border: '1px solid rgba(0,230,118,0.2)', borderRadius: 8, padding: '.45rem .8rem', fontSize: '.7rem', color: '#00E676', fontWeight: 700, letterSpacing: '.06em', textAlign: 'center' }}>
        🩺 CAREGIVER MODE
      </div>
    </div>
    {NAV.map(n => (
      <div key={n.id} style={S.navItem(page === n.id)} onClick={() => setPage(n.id)}>
        <span>{n.icon}</span><span>{n.label}</span>
      </div>
    ))}
    <div style={{ marginTop: 'auto', padding: '0 1rem' }}>
      <div style={{ padding: '.9rem 1rem', background: '#141414', borderRadius: 12, marginBottom: '.8rem' }}>
        <div style={{ fontSize: '.82rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
        <div style={{ fontSize: '.7rem', color: '#00E676', marginTop: 2 }}>Caregiver · {user?.location || 'India'}</div>
      </div>
      <button onClick={onLogout} style={{ ...S.btnGhost, width: '100%' }}>Sign Out</button>
    </div>
  </div>
));

export default function DashboardCaregiver() {
  const navigate         = useNavigate();
  const { user, logout } = useAuth();

  const [page, setPage]           = useState('dashboard');
  const [bookings, setBookings]   = useState([]);
  const [profile, setProfile]     = useState(null);
  const [loading, setLoading]     = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [aiInput, setAiInput]     = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState([
    { role: 'ai', text: `Hi ${user?.name?.split(' ')[0] || 'there'}! 👋 Welcome to your Caregiver Dashboard. How can I help you today?` }
  ]);
  const bottomRef = useRef(null);

  // ── Location tracking state ──
  const [liveLocation, setLiveLocation]     = useState(null);   // { lat, lng, accuracy, timestamp }
  const [locationError, setLocationError]   = useState(null);
  const [sessionElapsed, setSessionElapsed] = useState(0);      // seconds since session started
  const [sessionStartedAt, setSessionStartedAt] = useState(null); // Date object
  const watchIdRef  = useRef(null);
  const timerRef    = useRef(null);
  const syncRef     = useRef(null); // interval for syncing to backend

  // ── Fetch bookings + caregiver profile on mount ──
  useEffect(() => {
    let alive = true;
    setLoading(true);

    Promise.all([
      api.bookings.getMyCaregiver().catch((e) => { console.error('Caregiver bookings error:', e); return { bookings: [] }; }),
      api.caregivers.getAll({}).catch(() => ({ caregivers: [] })),
    ]).then(([bookingData, caregiverData]) => {
      if (!alive) return;
      const bkgs = bookingData.bookings || [];
      setBookings(bkgs);
      const allCaregivers = caregiverData.caregivers || [];
      const myProfile = allCaregivers.find(c => c.user_id === user?.id);
      setProfile(myProfile || null);

      // Resume tracking if a session was already in_progress
      const inProgressBooking = bkgs.find(b => b.status === 'in_progress');
      if (inProgressBooking) {
        startLocationTracking(inProgressBooking.id);
      }
    }).finally(() => {
      if (alive) setLoading(false);
    });

    return () => { alive = false; };
  }, [user?.id]);

  // ── Scroll AI to bottom ──
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages]);

  // ── Clean up tracking on unmount ──
  useEffect(() => {
    return () => stopLocationTracking();
  }, []);

  // ── Start GPS + timer + sync ──
  const startLocationTracking = useCallback((bookingId) => {
    setLocationError(null);
    setLiveLocation(null);
    setSessionStartedAt(new Date());
    setSessionElapsed(0);

    // Elapsed timer (ticks every second)
    timerRef.current = setInterval(() => {
      setSessionElapsed(prev => prev + 1);
    }, 1000);

    // Geolocation watch
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser.');
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const loc = {
          lat:       pos.coords.latitude,
          lng:       pos.coords.longitude,
          accuracy:  pos.coords.accuracy,
          timestamp: pos.timestamp,
        };
        setLiveLocation(loc);
        setLocationError(null);
      },
      (err) => {
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setLocationError('Location permission denied. Please allow access in browser settings.');
            break;
          case err.POSITION_UNAVAILABLE:
            setLocationError('Location information is unavailable.');
            break;
          case err.TIMEOUT:
            setLocationError('Location request timed out.');
            break;
          default:
            setLocationError('An unknown error occurred.');
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );

    // Sync location to backend every 30s
    syncRef.current = setInterval(() => {
      setLiveLocation(prev => {
        if (prev && bookingId) {
          api.bookings.updateLocation?.(bookingId, prev).catch(() => {
            // Silently fail — tracking continues even if backend sync fails
          });
        }
        return prev;
      });
    }, 30000);
  }, []);

  // ── Stop GPS + timer + sync ──
  const stopLocationTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (syncRef.current) {
      clearInterval(syncRef.current);
      syncRef.current = null;
    }
    setLiveLocation(null);
    setLocationError(null);
    setSessionElapsed(0);
    setSessionStartedAt(null);
  }, []);

  // ── Update booking status (with location tracking lifecycle) ──
  const updateStatus = useCallback(async (bookingId, status) => {
    setActionLoading(bookingId);
    try {
      await api.bookings.updateStatus(bookingId, status);
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status } : b));

      if (status === 'in_progress') {
        // Start tracking when session goes live
        startLocationTracking(bookingId);
      } else if (status === 'completed' || status === 'cancelled') {
        // Stop tracking when session ends
        stopLocationTracking();
      }
    } catch (err) {
      alert('Failed to update booking: ' + err.message);
    } finally {
      setActionLoading(null);
    }
  }, [startLocationTracking, stopLocationTracking]);

  // ── AI chat ──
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

  // ── Logout ──
  const handleLogout = useCallback(async () => {
    stopLocationTracking();
    await logout();
    navigate('/', { replace: true });
  }, [logout, navigate, stopLocationTracking]);

  // ── Derived data ──
  const pending    = bookings.filter(b => b.status === 'pending');
  const confirmed  = bookings.filter(b => b.status === 'confirmed');
  const completed  = bookings.filter(b => b.status === 'completed');
  const cancelled  = bookings.filter(b => b.status === 'cancelled');
  const inProgress = bookings.filter(b => b.status === 'in_progress');

  // The currently live booking (only one expected at a time)
  const liveBooking = inProgress[0] || null;

  // ── Booking row component ──
  const BookingRow = ({ b }) => (
    <div style={S.row}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, textTransform: 'capitalize', fontSize: '.88rem' }}>
          {b.service_type?.replace(/_/g, ' ') || 'Care Session'}
        </div>
        <div style={{ fontSize: '.76rem', color: '#00E676', marginTop: 1 }}>
          👤 {b.recipient?.name || 'Care Recipient'}
          {b.recipient?.disability_type ? ` · ${b.recipient.disability_type}` : ''}
        </div>
        <div style={{ fontSize: '.74rem', color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>
          {b.date || 'Date TBD'} · {b.time || 'Time TBD'} · {b.duration || 1}h · {b.location || 'Location TBD'}
        </div>
        {b.requirements && (
          <div style={{ fontSize: '.74rem', color: 'rgba(255,255,255,0.45)', marginTop: 4, fontStyle: 'italic' }}>
            "{b.requirements}"
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center', marginLeft: '1rem' }}>
        <span style={S.badge(
          b.status === 'confirmed'   ? '0,230,118' :
          b.status === 'in_progress' ? '59,130,246' :
          b.status === 'completed'   ? '59,130,246' :
          b.status === 'cancelled'   ? '255,68,68' : '245,158,11'
        )}>{b.status === 'in_progress' ? '📡 Live' : b.status}</span>

        {b.status === 'pending' && (
          <>
            <button style={{ ...S.btn, opacity: actionLoading === b.id ? .6 : 1 }}
              disabled={actionLoading === b.id}
              onClick={() => updateStatus(b.id, 'confirmed')}>
              {actionLoading === b.id ? '...' : '✅ Accept'}
            </button>
            <button style={{ ...S.btnRed, opacity: actionLoading === b.id ? .6 : 1 }}
              disabled={actionLoading === b.id}
              onClick={() => updateStatus(b.id, 'cancelled')}>
              Decline
            </button>
          </>
        )}

        {b.status === 'confirmed' && (
          <button
            style={{ ...S.btnBlue, opacity: actionLoading === b.id ? .6 : 1 }}
            disabled={actionLoading === b.id}
            onClick={() => updateStatus(b.id, 'in_progress')}
          >
            {actionLoading === b.id ? '...' : '🚀 Start Session'}
          </button>
        )}

        {b.status === 'in_progress' && (
          <>
            {/* Show GPS coordinates inline on the row */}
            {liveLocation ? (
              <span style={{ fontSize: '.7rem', color: '#3B82F6', fontWeight: 600 }}>
                📡 Sharing Live Location
              </span>
            ) : (
              <span style={{ fontSize: '.7rem', color: '#3B82F6', fontWeight: 600 }}>
                {locationError ? '⚠️ GPS Off' : '📡 Connecting…'}
              </span>
            )}
            <button
              style={{ ...S.btnBlue, background: '#00E676', color: '#000', opacity: actionLoading === b.id ? .6 : 1 }}
              disabled={actionLoading === b.id}
              onClick={() => updateStatus(b.id, 'completed')}
            >
              {actionLoading === b.id ? '...' : '✅ Complete'}
            </button>
          </>
        )}
      </div>
    </div>
  );

  const EmptyState = ({ icon, text, sub }) => (
    <div style={{ textAlign: 'center', padding: '3rem' }}>
      <div style={{ fontSize: '2.5rem', marginBottom: '.8rem' }}>{icon}</div>
      <p style={{ color: 'rgba(255,255,255,0.4)', fontWeight: 600 }}>{text}</p>
      {sub && <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '.82rem', marginTop: '.4rem' }}>{sub}</p>}
    </div>
  );

  return (
    <div style={S.layout}>
      <Sidebar page={page} setPage={setPage} user={user} onLogout={handleLogout} />

      <main style={S.main}>

        {/* ══ LIVE SESSION GLOBAL BANNER (shown on any page when in_progress) ══ */}
        {liveBooking && (
          <LiveLocationBanner
            booking={liveBooking}
            location={liveLocation}
            locationError={locationError}
            elapsed={sessionElapsed}
          />
        )}

        {/* ══ DASHBOARD ══ */}
        {page === 'dashboard' && (
          <div>
            <div style={S.h1}>Welcome, {user?.name?.split(' ')[0] || 'Caregiver'} 👋</div>
            <p style={S.sub}>Here's your care activity overview</p>

            {/* Stats */}
            <div style={S.grid4}>
              {[
                { icon: '📋', value: bookings.length,    label: 'Total Requests',   color: '#FF6B00' },
                { icon: '⏳', value: pending.length,     label: 'Pending',          color: '#F59E0B' },
                { icon: '✅', value: confirmed.length,   label: 'Active Sessions',  color: '#00E676' },
                { icon: '🏆', value: completed.length,   label: 'Completed',        color: '#3B82F6' },
              ].map(s => (
                <div key={s.label} style={S.statCard(s.color)}>
                  <div style={{ fontSize: '1.4rem', marginBottom: '.3rem' }}>{s.icon}</div>
                  <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '2rem', color: s.color, lineHeight: 1 }}>
                    {loading ? '—' : s.value}
                  </div>
                  <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.38)', textTransform: 'uppercase', letterSpacing: '.06em', marginTop: '.3rem' }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Caregiver profile card */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div style={S.card}>
                <div style={{ fontWeight: 700, marginBottom: '1rem' }}>My Profile</div>
                {loading ? <Skeleton h={80} /> : (
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    {profile?.photo_url ? (
                      <img src={profile.photo_url} alt={user?.name} style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', border: '3px solid rgba(0,230,118,0.3)', flexShrink: 0 }} />
                    ) : (
                      <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(0,230,118,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', flexShrink: 0 }}>🩺</div>
                    )}
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1rem' }}>{user?.name}</div>
                      <div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>{profile?.specialty || 'No specialty set'}</div>
                      {profile?.description && (
                        <div style={{ fontSize: '.74rem', color: 'rgba(255,255,255,0.35)', marginTop: 3, lineHeight: 1.4 }}>{profile.description}</div>
                      )}
                      <div style={{ fontSize: '.78rem', color: '#00E676', marginTop: 4 }}>
                        ★ {profile?.rating || '—'} · {profile?.total_sessions || 0} sessions
                      </div>
                      <div style={{ marginTop: 6 }}>
                        <span style={S.badge(profile?.is_available ? '0,230,118' : '255,107,0')}>
                          {profile?.is_available ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Recent requests */}
              <div style={S.card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <span style={{ fontWeight: 700 }}>Recent Requests</span>
                  {pending.length > 0 && (
                    <span style={S.badge('245,158,11')}>{pending.length} pending</span>
                  )}
                </div>
                {loading
                  ? [1,2].map(i => <Skeleton key={i} h={50} />)
                  : bookings.length === 0
                    ? <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '.85rem' }}>No requests yet. Make sure your profile is set to Available.</p>
                    : bookings.slice(0, 3).map(b => <BookingRow key={b.id} b={b} />)
                }
              </div>
            </div>
          </div>
        )}

        {/* ══ BOOKING REQUESTS ══ */}
        {page === 'requests' && (
          <div>
            <div style={S.h1}>Booking Requests</div>
            <p style={S.sub}>Review and respond to incoming care requests</p>

            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontWeight: 700, color: '#F59E0B', marginBottom: '.8rem', fontSize: '.85rem', textTransform: 'uppercase', letterSpacing: '.06em' }}>
                ⏳ Pending ({pending.length})
              </div>
              <div style={S.card}>
                {loading
                  ? [1,2].map(i => <Skeleton key={i} h={60} />)
                  : pending.length === 0
                    ? <EmptyState icon="📭" text="No pending requests" sub="New requests will appear here" />
                    : pending.map(b => <BookingRow key={b.id} b={b} />)
                }
              </div>
            </div>

            {cancelled.length > 0 && (
              <div>
                <div style={{ fontWeight: 700, color: '#ff6b6b', marginBottom: '.8rem', fontSize: '.85rem', textTransform: 'uppercase', letterSpacing: '.06em' }}>
                  ❌ Declined / Cancelled ({cancelled.length})
                </div>
                <div style={S.card}>
                  {cancelled.map(b => <BookingRow key={b.id} b={b} />)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══ MY SESSIONS ══ */}
        {page === 'sessions' && (
          <div>
            <div style={S.h1}>My Sessions</div>
            <p style={S.sub}>Your active and completed care sessions</p>

            {/* In Progress */}
            {inProgress.length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ fontWeight: 700, color: '#3B82F6', marginBottom: '.8rem', fontSize: '.85rem', textTransform: 'uppercase', letterSpacing: '.06em' }}>
                  📡 In Progress ({inProgress.length})
                </div>
                <div style={S.card}>
                  {inProgress.map(b => <BookingRow key={b.id} b={b} />)}
                </div>
              </div>
            )}

            {/* Active / Confirmed */}
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontWeight: 700, color: '#00E676', marginBottom: '.8rem', fontSize: '.85rem', textTransform: 'uppercase', letterSpacing: '.06em' }}>
                ✅ Active Sessions ({confirmed.length})
              </div>
              <div style={S.card}>
                {loading
                  ? [1,2].map(i => <Skeleton key={i} h={60} />)
                  : confirmed.length === 0
                    ? <EmptyState icon="📋" text="No active sessions" sub="Accept a pending request to start a session" />
                    : confirmed.map(b => <BookingRow key={b.id} b={b} />)
                }
              </div>
            </div>

            {/* Completed */}
            <div>
              <div style={{ fontWeight: 700, color: '#3B82F6', marginBottom: '.8rem', fontSize: '.85rem', textTransform: 'uppercase', letterSpacing: '.06em' }}>
                🏆 Completed ({completed.length})
              </div>
              <div style={S.card}>
                {loading
                  ? [1,2].map(i => <Skeleton key={i} h={60} />)
                  : completed.length === 0
                    ? <EmptyState icon="🏆" text="No completed sessions yet" />
                    : completed.map(b => <BookingRow key={b.id} b={b} />)
                }
              </div>
            </div>
          </div>
        )}

        {/* ══ SCHEDULE ══ */}
        {page === 'schedule' && (
          <div>
            <div style={S.h1}>My Schedule</div>
            <p style={S.sub}>Your upcoming confirmed sessions</p>
            <div style={S.card}>
              {loading
                ? [1,2,3].map(i => <Skeleton key={i} h={68} />)
                : confirmed.length === 0
                  ? <EmptyState icon="📅" text="No upcoming sessions" sub="Accept booking requests to see them here" />
                  : confirmed.map(b => (
                    <div key={b.id} style={{ ...S.row }}>
                      <div>
                        <div style={{ fontWeight: 700, textTransform: 'capitalize' }}>{b.service_type?.replace(/_/g, ' ')}</div>
                        <div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,0.38)', marginTop: 2 }}>
                          {b.date} · {b.time} · {b.duration}h · {b.location || 'TBD'}
                        </div>
                      </div>
                      <span style={S.badge('0,230,118')}>confirmed</span>
                    </div>
                  ))
              }
            </div>
          </div>
        )}

        {/* ══ MESSAGES ══ */}
        {page === 'messages' && <PageMessagesCaregiver user={user} bookings={bookings} />}

        {/* ══ AI ASSISTANT ══ */}
        {page === 'ai' && (
          <div>
            <div style={S.h1}>AI Assistant</div>
            <p style={S.sub}>Powered by Claude AI · Get care guidance and tips</p>
            <div style={{ ...S.card, display: 'flex', flexDirection: 'column', height: '68vh' }}>
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '.7rem', paddingBottom: '1rem' }}>
                {aiMessages.map((m, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                    <div style={{ maxWidth: '78%', padding: '.75rem 1rem', borderRadius: 14, fontSize: '.87rem', lineHeight: 1.65, background: m.role === 'user' ? '#00E676' : '#1c1c1c', color: m.role === 'user' ? '#000' : '#fff', fontWeight: m.role === 'user' ? 600 : 400 }}>
                      {m.text}
                    </div>
                  </div>
                ))}
                {aiLoading && (
                  <div style={{ display: 'flex', gap: '.3rem', padding: '.75rem 1rem', background: '#1c1c1c', borderRadius: 14, width: 'fit-content' }}>
                    {[0,1,2].map(i => (
                      <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#00E676', animation: `bounce .8s ${i * .15}s infinite` }} />
                    ))}
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
              <div style={{ display: 'flex', gap: '.7rem', borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: '1rem' }}>
                <input style={S.input} placeholder="Ask about care techniques, patient needs, scheduling..."
                  value={aiInput} onChange={e => setAiInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendAI()} />
                <button style={S.btn} onClick={sendAI} disabled={aiLoading}>Send</button>
              </div>
            </div>
            <style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
          </div>
        )}

        {/* ══ SETTINGS ══ */}
        {page === 'settings' && (
          <div>
            <div style={S.h1}>Settings</div>

            <div style={{ ...S.card, marginBottom: '1rem' }}>
              <div style={{ fontWeight: 700, marginBottom: '1.2rem' }}>Account Information</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                {[
                  ['Name',     user?.name],
                  ['Email',    user?.email],
                  ['Role',     'Caregiver'],
                  ['Location', user?.location],
                  ['Language', user?.language],
                  ['Phone',    user?.phone],
                ].map(([label, val]) => (
                  <div key={label}>
                    <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.38)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '.3rem' }}>{label}</div>
                    <div style={{ padding: '.65rem 1rem', background: '#1a1a1a', borderRadius: 8, fontSize: '.88rem', color: val ? '#fff' : 'rgba(255,255,255,0.25)' }}>
                      {val || 'Not set'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={S.card}>
              <div style={{ fontWeight: 700, marginBottom: '1.2rem' }}>Caregiver Profile</div>
              {loading ? <Skeleton h={80} /> : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  {[
                    ['Specialty',       profile?.specialty],
                    ['Rating',          profile?.rating ? `★ ${profile.rating}` : null],
                    ['Total Sessions',  profile?.total_sessions],
                    ['Availability',    profile?.is_available ? '✅ Available' : '❌ Unavailable'],
                    ['Verified',        profile?.verified ? '✅ Verified' : '⏳ Pending'],
                    ['NSS ID',          profile?.nss_id],
                  ].map(([label, val]) => (
                    <div key={label}>
                      <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.38)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '.3rem' }}>{label}</div>
                      <div style={{ padding: '.65rem 1rem', background: '#1a1a1a', borderRadius: 8, fontSize: '.88rem', color: val ? '#fff' : 'rgba(255,255,255,0.25)' }}>
                        {val ?? 'Not set'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {profile?.bio && (
                <div style={{ marginTop: '1rem' }}>
                  <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.38)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '.3rem' }}>Bio</div>
                  <div style={{ padding: '.75rem 1rem', background: '#1a1a1a', borderRadius: 8, fontSize: '.87rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.7)' }}>
                    {profile.bio}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </main>

      {/* Global keyframe styles */}
      <style>{`
        @keyframes livePulse {
          0%   { transform: scale(1);   opacity: 1; }
          100% { transform: scale(2.8); opacity: 0; }
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50%       { transform: translateY(-5px); }
        }
      `}</style>
    </div>
  );
}