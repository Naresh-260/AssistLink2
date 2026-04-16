const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// ── Get token from localStorage ──
const getToken = () => localStorage.getItem('assistlink_token');

// ── Base fetch helper ──
const request = async (endpoint, options = {}) => {
  const token = getToken();

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  const res = await fetch(`${API_URL}${endpoint}`, config);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'Something went wrong');
  }

  return data;
};

// ── AUTH ──
export const api = {
  auth: {
    register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    login:    (body) => request('/auth/login',    { method: 'POST', body: JSON.stringify(body) }),
    getMe:    ()     => request('/auth/me'),
    update:   (body) => request('/auth/profile',  { method: 'PUT',  body: JSON.stringify(body) }),
  },

  // ── CAREGIVERS ──
  caregivers: {
    getAll:   (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/caregivers${query ? '?' + query : ''}`);
    },
    getById:  (id)   => request(`/caregivers/${id}`),
    create:   (body) => request('/caregivers',    { method: 'POST', body: JSON.stringify(body) }),
    update:   (id, body) => request(`/caregivers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  },

  // ── BOOKINGS ──
  bookings: {
    create:       (body) => request('/bookings',              { method: 'POST',  body: JSON.stringify(body) }),
    getMy:        (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/bookings/my${query ? '?' + query : ''}`);
    },
    getMyCaregiver: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/bookings/caregiver${query ? '?' + query : ''}`);
    },
    getById:      (id)   => request(`/bookings/${id}`),
    updateStatus: (id, status) => request(`/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    updateLocation: (id, { lat, lng }) => request(`/bookings/${id}/location`, { method: 'PATCH', body: JSON.stringify({ lat, lng }) }),
    cancel:       (id)   => request(`/bookings/${id}`,        { method: 'DELETE' }),
    // Add helper for live tracking (starts/stops interval-based updates)
    startLiveTracking: (bookingId, onUpdate, onError) => {
      if (!navigator.geolocation) {
        onError('Geolocation not supported');
        return null;
      }
      const intervalId = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            try {
              await api.bookings.updateLocation(bookingId, { lat: latitude, lng: longitude });
              onUpdate({ lat: latitude, lng: longitude });
            } catch (error) {
              onError(error.message);
            }
          },
          (error) => onError(`Geolocation error: ${error.message}`)
        );
      }, 5000); // Update every 5 seconds
      return intervalId; // Return ID to stop later
    },
    stopLiveTracking: (intervalId) => {
      if (intervalId) clearInterval(intervalId);
    },
  },

  // ── AI ──
  ai: {
    chat:     (message, history = []) => request('/ai/chat',     { method: 'POST', body: JSON.stringify({ message, history }) }),
    match:    (body)  => request('/ai/match',    { method: 'POST', body: JSON.stringify(body) }),
    assess:   (body)  => request('/ai/assess',   { method: 'POST', body: JSON.stringify(body) }),
    autofill: (body)  => request('/ai/autofill', { method: 'POST', body: JSON.stringify(body) }),
  },

  // ── EMERGENCY ──
  emergency: {
    sos:     (body) => request('/emergency',            { method: 'POST',  body: JSON.stringify(body) }),
    getMy:   ()     => request('/emergency/my'),
    resolve: (id)   => request(`/emergency/${id}/resolve`, { method: 'PATCH' }),
  },
};