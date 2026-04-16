import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { io } from 'socket.io-client';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// ── Custom map icons ──
const caregiverIcon = (photo) => new L.DivIcon({
  className: '',
  html: `
    <div style="position:relative;width:50px;height:50px;display:flex;align-items:center;justify-content:center;">
      <div style="position:absolute;width:100%;height:100%;background:#3B82F6;border:3px solid #fff;border-radius:50%;box-shadow:0 6px 16px rgba(59,130,246,0.6);overflow:hidden;">
        ${photo ? `<img src="${photo}" style="width:100%;height:100%;object-fit:cover;" />` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:1.5rem;">🩺</div>`}
      </div>
      <div style="position:absolute;bottom:-2px;right:-2px;background:#00E676;width:16px;height:16px;border-radius:50%;border:2px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,0.2);"></div>
      <svg style="position:absolute;top:-15px;width:24px;height:24px;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.3))" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2L15 8H9L12 2Z" fill="#3B82F6"/>
      </svg>
    </div>`,
  iconSize: [50, 50],
  iconAnchor: [25, 25],
});

const pickupIcon = new L.DivIcon({
  className: '',
  html: `<div style="width:40px;height:40px;border-radius:50%;background:#FF6B00;border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-size:1.2rem;box-shadow:0 4px 14px rgba(255,107,0,0.5)">🏠</div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

// ── Recenter map when caregiver moves ──
function MapUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, map.getZoom(), { animate: true });
  }, [center, map]);
  return null;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
const SOCKET_URL = API_URL.replace('/api', '');

export default function LiveTracking() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const socketRef = useRef(null);

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [caregiverPos, setCaregiverPos] = useState(null);
  const [pickupPos, setPickupPos] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);

  // ── Fetch booking details ──
  useEffect(() => {
    let alive = true;
    api.bookings.getById(bookingId)
      .then(d => {
        if (!alive) return;
        const b = d.booking;
        setBooking(b);

        // Set initial positions from DB
        if (b.caregiver_lat && b.caregiver_lng) {
          setCaregiverPos([b.caregiver_lat, b.caregiver_lng]);
        }
        if (b.pickup_lat && b.pickup_lng) {
          setPickupPos([b.pickup_lat, b.pickup_lng]);
        } else {
          // Default pickup to a reasonable location (can be overridden)
          setPickupPos([12.9716, 77.5946]); // Bangalore default
        }
      })
      .catch(err => { if (alive) setError(err.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [bookingId]);

  // ── Connect to Socket.IO for live updates ──
  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on(`location_update_${bookingId}`, (data) => {
      setCaregiverPos([data.caregiver_lat, data.caregiver_lng]);
      setLastUpdate(new Date(data.timestamp));
    });

    return () => { socket.disconnect(); };
  }, [bookingId]);

  // ── If user is the caregiver, auto-share location ──
  useEffect(() => {
    if (!booking || !user) return;
    const isCaregiver = booking.caregiver?.user_id === user.id;
    if (!isCaregiver || booking.status !== 'in_progress') return;

    let watchId;
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setCaregiverPos([latitude, longitude]);

          // Broadcast via socket & API
          if (socketRef.current) {
            socketRef.current.emit('location_update', {
              bookingId,
              lat: latitude,
              lng: longitude,
              });
          }
          api.bookings.updateLocation(bookingId, { lat: latitude, lng: longitude }).catch(() => {});
        },
        (err) => console.error('GPS error:', err.message),
        { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
      );
    }

    return () => {
      if (watchId != null) navigator.geolocation.clearWatch(watchId);
    };
  }, [booking, user, bookingId]);

  const caregiverName = booking?.caregiver?.users?.name || 'Caregiver';
  const caregiverPhone = booking?.caregiver?.users?.phone;
  const caregiverPhoto = booking?.caregiver?.photo_url;
  const mapCenter = caregiverPos || pickupPos || [12.9716, 77.5946];

  const S = {
    page: { minHeight: '100vh', background: '#080808', fontFamily: "'Outfit', sans-serif", color: '#fff', display: 'flex', flexDirection: 'column' },
    topbar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.5rem', background: '#0a0a0a', borderBottom: '1px solid rgba(255,255,255,0.07)', zIndex: 1000 },
    mapWrap: { flex: 1, position: 'relative', minHeight: '50vh' },
    panel: { background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px 24px 0 0', padding: '1.5rem', marginTop: '-24px', position: 'relative', zIndex: 500 },
    btn: { padding: '.6rem 1.3rem', background: '#FF6B00', color: '#000', border: 'none', borderRadius: 10, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 800, fontSize: '.88rem' },
    btnGhost: { padding: '.6rem 1.3rem', background: 'transparent', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 600, fontSize: '.88rem' },
    btnCall: { padding: '.6rem 1.3rem', background: '#00E676', color: '#000', border: 'none', borderRadius: 10, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 800, fontSize: '.88rem', display: 'flex', alignItems: 'center', gap: '.4rem' },
    badge: (rgb) => ({ padding: '.25rem .7rem', borderRadius: 100, fontSize: '.72rem', fontWeight: 700, background: `rgba(${rgb},0.12)`, color: `rgb(${rgb})` }),
  };

  if (loading) {
    return (
      <div style={{ ...S.page, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 40, height: 40, border: '3px solid rgba(255,107,0,0.2)', borderTop: '3px solid #FF6B00', borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
        <div style={{ marginTop: '1rem', color: 'rgba(255,255,255,0.4)', fontSize: '.9rem' }}>Loading tracking...</div>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ ...S.page, alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
        <div style={{ color: '#ff6b6b', fontWeight: 700, marginBottom: '.5rem' }}>Tracking Error</div>
        <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '.85rem', marginBottom: '1.5rem', textAlign: 'center' }}>{error}</div>
        <button style={S.btn} onClick={() => navigate('/dashboard')}>← Back to Dashboard</button>
      </div>
    );
  }

  return (
    <div style={S.page}>
      {/* Top Bar */}
      <div style={S.topbar}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '.8rem' }}>
          <button style={S.btnGhost} onClick={() => navigate('/dashboard')}>← Back</button>
          <div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.3rem', letterSpacing: '.04em' }}>
              Live <span style={{ color: '#3B82F6' }}>Tracking</span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
          {booking?.status && (
            <span style={S.badge(
              booking.status === 'in_progress' ? '59,130,246' :
              booking.status === 'confirmed' ? '0,230,118' : '255,107,0'
            )}>
              {booking.status === 'in_progress' ? '● LIVE' : booking.status}
            </span>
          )}
          {lastUpdate && (
            <span style={{ fontSize: '.68rem', color: 'rgba(255,255,255,0.3)' }}>
              Updated {lastUpdate.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {/* Map */}
      <div style={S.mapWrap}>
        <MapContainer
          center={mapCenter}
          zoom={14}
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapUpdater center={caregiverPos} />

          {/* Caregiver Marker */}
          {caregiverPos && (
            <Marker position={caregiverPos} icon={caregiverIcon(caregiverPhoto)}>
              <Popup>
                <div style={{ fontWeight: 800, fontSize: '.95rem', color: '#3B82F6', marginBottom: '2px' }}>{caregiverName}</div>
                <div style={{ fontSize: '.8rem', color: '#666', fontWeight: 600 }}>Arriving soon</div>
              </Popup>
            </Marker>
          )}

          {/* Pickup / Destination Marker */}
          {pickupPos && (
            <Marker position={pickupPos} icon={pickupIcon}>
              <Popup>
                <div style={{ fontWeight: 800, fontSize: '.95rem', color: '#FF6B00', marginBottom: '2px' }}>Pick-up Point</div>
                <div style={{ fontSize: '.8rem', color: '#666', fontWeight: 600 }}>{booking?.location || 'Your Home'}</div>
              </Popup>
            </Marker>
          )}
        </MapContainer>

        {/* Floating live status - Rapido style */}
        <div style={{
          position: 'absolute', bottom: 40, left: '50%', transform: 'translateX(-50%)', zIndex: 1000,
          background: 'rgba(10,10,10,0.9)', backdropFilter: 'blur(12px)',
          padding: '.8rem 1.5rem', borderRadius: 30, border: '1px solid rgba(255,255,255,0.1)',
          display: 'flex', alignItems: 'center', gap: '.8rem', boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          minWidth: 260, justifyContent: 'center'
        }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#00E676', boxShadow: '0 0 12px #00E676' }} />
          <span style={{ fontSize: '.9rem', fontWeight: 700, letterSpacing: '.02em' }}>
            {booking?.status === 'in_progress' ? `${caregiverName} is on the way` : 'Caregiver is assigned'}
          </span>
        </div>
      </div>

      {/* Info Panel */}
      <div style={S.panel}>
        {/* Caregiver Info Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
          <div style={{ display: 'flex', gap: '.8rem', alignItems: 'center' }}>
            {caregiverPhoto ? (
              <img src={caregiverPhoto} alt={caregiverName}
                style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(59,130,246,0.4)' }} />
            ) : (
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(59,130,246,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem' }}>🩺</div>
            )}
            <div>
              <div style={{ fontWeight: 700, fontSize: '.95rem' }}>{caregiverName}</div>
              <div style={{ fontSize: '.76rem', color: 'rgba(255,255,255,0.4)' }}>
                {booking?.caregiver?.specialty || 'Caregiver'} · ★ {booking?.caregiver?.rating || '4.8'}
              </div>
            </div>
          </div>

          {/* Call Button */}
          {caregiverPhone && (
            <a href={`tel:${caregiverPhone}`} style={{ textDecoration: 'none' }}>
              <button style={S.btnCall}>
                📞 Call
              </button>
            </a>
          )}
        </div>

        {/* Booking Details */}
        <div style={{
          background: '#1a1a1a', borderRadius: 12, padding: '1rem',
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem',
        }}>
          {[
            ['Service', booking?.service_type?.replace(/_/g, ' ')],
            ['Date', booking?.date],
            ['Time', booking?.time],
            ['Duration', `${booking?.duration || 1}h`],
            ['Location', booking?.location || 'TBD'],
            ['Status', booking?.status?.replace('_', ' ')],
          ].map(([k, v]) => (
            <div key={k}>
              <div style={{ fontSize: '.66rem', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '.2rem' }}>{k}</div>
              <div style={{ fontSize: '.82rem', fontWeight: 600, textTransform: 'capitalize' }}>{v || '—'}</div>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '.7rem', marginTop: '1rem' }}>
          {caregiverPhone && (
            <a href={`tel:${caregiverPhone}`} style={{ textDecoration: 'none', flex: 1 }}>
              <button style={{ ...S.btnCall, width: '100%', justifyContent: 'center' }}>
                📞 Call Caregiver
              </button>
            </a>
          )}
          <button style={{ ...S.btnGhost, flex: 1 }} onClick={() => navigate('/dashboard')}>
            Back to Dashboard
          </button>
        </div>

        {!caregiverPos && booking?.status === 'in_progress' && (
          <div style={{
            marginTop: '1rem', padding: '.8rem 1rem', background: 'rgba(59,130,246,0.08)',
            border: '1px solid rgba(59,130,246,0.15)', borderRadius: 10,
            fontSize: '.82rem', color: 'rgba(255,255,255,0.5)', textAlign: 'center',
          }}>
            ⏳ Waiting for caregiver to share their location...
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.3); }
        }
        .leaflet-container { background: #1a1a1a !important; }
        .leaflet-control-attribution { display: none !important; }
      `}</style>
    </div>
  );
}
