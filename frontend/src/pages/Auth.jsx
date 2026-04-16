import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Auth() {
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [mode, setMode]       = useState('login');
  const [step, setStep]       = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    name: '', email: '', password: '',
    role: 'recipient',
    disability_type: '', location: '',
    language: 'English', phone: '',
  });

  const update = (field, value) => setForm(f => ({ ...f, [field]: value }));

  // ── LOGIN ──
  const handleLogin = async () => {
    if (!form.email || !form.password) { setError('Email and password are required.'); return; }
    setError(''); setLoading(true);
    try {
      const data = await login(form.email, form.password);
      // Navigate based on role
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Check your email and password.');
    } finally { setLoading(false); }
  };

  // ── REGISTER ──
  const handleRegister = async () => {
    if (!form.password || form.password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setError(''); setLoading(true);
    try {
      setSuccess('Creating your account...');
      const data = await register(form);

      // Show which role dashboard they're going to
      const roleLabel = data.user?.role === 'caregiver' ? 'Caregiver' : 'Care Recipient';
      setSuccess(`✅ Account created! Opening your ${roleLabel} dashboard...`);

      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1200);

    } catch (err) {
      setSuccess('');
      setError(err.message || 'Registration failed. Please try again.');
    } finally { setLoading(false); }
  };

  const switchMode = (m) => { setMode(m); setStep(1); setError(''); setSuccess(''); };

  // ── STYLES ──
  const s = {
    page:    { minHeight: '100vh', background: '#080808', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Outfit', sans-serif", padding: '2rem' },
    card:    { width: '100%', maxWidth: 440, background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: '2.5rem' },
    logo:    { fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.9rem', letterSpacing: '.08em', textAlign: 'center', marginBottom: '2rem' },
    label:   { display: 'block', fontSize: '.75rem', color: 'rgba(255,255,255,0.45)', marginBottom: '.35rem', fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase' },
    input:   { width: '100%', padding: '.8rem 1rem', background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#fff', fontSize: '.9rem', fontFamily: "'Outfit', sans-serif", outline: 'none', boxSizing: 'border-box', marginBottom: '1rem' },
    btn:     { width: '100%', padding: '.9rem', background: '#FF6B00', color: '#000', border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: '1rem', fontFamily: "'Outfit', sans-serif", fontWeight: 800, marginTop: '.4rem' },
    btnBack: { width: '100%', padding: '.8rem', background: 'transparent', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 600, fontSize: '.9rem', marginTop: '.4rem' },
    tab:     (a) => ({ flex: 1, padding: '.7rem', background: a ? '#FF6B00' : 'transparent', color: a ? '#000' : 'rgba(255,255,255,0.5)', border: '1px solid ' + (a ? '#FF6B00' : 'rgba(255,255,255,0.1)'), borderRadius: 8, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 700, fontSize: '.9rem' }),
    error:   { background: 'rgba(255,68,68,0.1)', border: '1px solid rgba(255,68,68,0.3)', borderRadius: 8, padding: '.7rem 1rem', color: '#ff6b6b', fontSize: '.84rem', marginBottom: '1rem' },
    success: { background: 'rgba(0,230,118,0.1)', border: '1px solid rgba(0,230,118,0.3)', borderRadius: 8, padding: '.7rem 1rem', color: '#00E676', fontSize: '.84rem', marginBottom: '1rem' },
    roleBtn: (a) => ({ flex: 1, padding: '.75rem', borderRadius: 8, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 700, fontSize: '.85rem', background: a ? 'rgba(255,107,0,0.15)' : 'transparent', border: '1px solid ' + (a ? '#FF6B00' : 'rgba(255,255,255,0.1)'), color: a ? '#FF6B00' : 'rgba(255,255,255,0.5)' }),
  };

  return (
    <div style={s.page}>
      <div style={s.card}>

        {/* Logo */}
        <div style={s.logo}>Assist<span style={{ color: '#FF6B00' }}>Link</span></div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '.5rem', marginBottom: '1.8rem' }}>
          <button style={s.tab(mode === 'login')}    onClick={() => switchMode('login')}>Sign In</button>
          <button style={s.tab(mode === 'register')} onClick={() => switchMode('register')}>Register</button>
        </div>

        {/* Alerts */}
        {error   && <div style={s.error}>⚠️ {error}</div>}
        {success && <div style={s.success}>{success}</div>}

        {/* ── LOGIN ── */}
        {mode === 'login' && (
          <div>
            <label style={s.label}>Email</label>
            <input style={s.input} type="email" placeholder="you@email.com"
              value={form.email} onChange={e => update('email', e.target.value)} />

            <label style={s.label}>Password</label>
            <input style={s.input} type="password" placeholder="••••••••"
              value={form.password} onChange={e => update('password', e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()} />

            <button style={{ ...s.btn, opacity: loading ? .7 : 1 }} onClick={handleLogin} disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </div>
        )}

        {/* ── REGISTER ── */}
        {mode === 'register' && (
          <div>
            {/* Progress bar */}
            <div style={{ display: 'flex', gap: '.4rem', marginBottom: '1.5rem' }}>
              {[1,2,3].map(n => (
                <div key={n} style={{ flex: 1, height: 3, borderRadius: 2, transition: 'background .3s', background: n <= step ? '#FF6B00' : 'rgba(255,255,255,0.1)' }} />
              ))}
            </div>
            <div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,0.3)', fontFamily: "'JetBrains Mono', monospace", letterSpacing: '.08em', marginBottom: '1.2rem' }}>
              STEP {step} OF 3 — {['', 'BASIC INFO', 'YOUR DETAILS', 'SET PASSWORD'][step]}
            </div>

            {/* Step 1 — Basic info + role */}
            {step === 1 && (
              <>
                <label style={s.label}>Full Name</label>
                <input style={s.input} placeholder="Your full name" value={form.name} onChange={e => update('name', e.target.value)} />

                <label style={s.label}>Email</label>
                <input style={s.input} type="email" placeholder="you@email.com" value={form.email} onChange={e => update('email', e.target.value)} />

                <label style={s.label}>I am a</label>
                <div style={{ display: 'flex', gap: '.5rem', marginBottom: '1.2rem' }}>
                  <button style={s.roleBtn(form.role === 'recipient')} onClick={() => update('role', 'recipient')}>♿ Care Recipient</button>
                  <button style={s.roleBtn(form.role === 'caregiver')} onClick={() => update('role', 'caregiver')}>🩺 Caregiver / NSS</button>
                </div>

                {/* Role info box */}
                <div style={{ background: form.role === 'caregiver' ? 'rgba(0,230,118,0.06)' : 'rgba(255,107,0,0.06)', border: `1px solid ${form.role === 'caregiver' ? 'rgba(0,230,118,0.2)' : 'rgba(255,107,0,0.2)'}`, borderRadius: 8, padding: '.8rem 1rem', marginBottom: '1rem', fontSize: '.78rem', color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>
                  {form.role === 'caregiver'
                    ? '🩺 You will get a Caregiver Dashboard — manage sessions, view requests, track hours.'
                    : '♿ You will get a Care Recipient Dashboard — find caregivers, book sessions, emergency SOS.'}
                </div>

                <button style={s.btn} onClick={() => { if (!form.name || !form.email) { setError('Name and email are required.'); return; } setError(''); setStep(2); }}>
                  Next →
                </button>
              </>
            )}

            {/* Step 2 — Extra details */}
            {step === 2 && (
              <>
                <label style={s.label}>Phone Number</label>
                <input style={s.input} placeholder="+91 XXXXX XXXXX" value={form.phone} onChange={e => update('phone', e.target.value)} />

                <label style={s.label}>City / Location</label>
                <input style={s.input} placeholder="e.g. Hyderabad" value={form.location} onChange={e => update('location', e.target.value)} />

                {form.role === 'recipient' && (
                  <>
                    <label style={s.label}>Disability Type (optional)</label>
                    <select style={{ ...s.input, color: form.disability_type ? '#fff' : 'rgba(255,255,255,0.4)' }} value={form.disability_type} onChange={e => update('disability_type', e.target.value)}>
                      <option value="">Select if applicable</option>
                      <option>Visual Impairment</option>
                      <option>Hearing Impairment</option>
                      <option>Physical Disability</option>
                      <option>Cognitive Disability</option>
                      <option>Elderly Care</option>
                      <option>Multiple Disabilities</option>
                    </select>
                  </>
                )}

                {form.role === 'caregiver' && (
                  <>
                    <label style={s.label}>Specialty</label>
                    <select style={{ ...s.input, color: form.specialty ? '#fff' : 'rgba(255,255,255,0.4)' }} value={form.specialty} onChange={e => update('specialty', e.target.value)}>
                      <option value="">Select your specialty</option>
                      <option>Exam Assistance</option>
                      <option>Daily Care</option>
                      <option>Mobility Support</option>
                      <option>Cognitive Support</option>
                      <option>General Care</option>
                    </select>
                  </>
                )}

                <div style={{ display: 'flex', gap: '.5rem' }}>
                  <button style={s.btnBack} onClick={() => setStep(1)}>← Back</button>
                  <button style={s.btn} onClick={() => { setError(''); setStep(3); }}>Next →</button>
                </div>
              </>
            )}

            {/* Step 3 — Password */}
            {step === 3 && (
              <>
                <label style={s.label}>Create Password</label>
                <input style={s.input} type="password" placeholder="Min 6 characters" value={form.password} onChange={e => update('password', e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleRegister()} />

                {/* Summary */}
                <div style={{ background: '#141414', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, padding: '1rem', marginBottom: '1rem', fontSize: '.82rem', lineHeight: 1.8 }}>
                  <div style={{ fontWeight: 700, marginBottom: '.4rem', color: '#FF6B00' }}>📋 Account Summary</div>
                  <div style={{ color: 'rgba(255,255,255,0.6)' }}>
                    <div>👤 <b>{form.name}</b> · {form.email}</div>
                    <div>🏷️ Role: <b style={{ textTransform: 'capitalize' }}>{form.role === 'caregiver' ? 'Caregiver / NSS' : 'Care Recipient'}</b></div>
                    {form.location && <div>📍 {form.location}</div>}
                    {form.disability_type && <div>♿ {form.disability_type}</div>}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '.5rem' }}>
                  <button style={s.btnBack} onClick={() => setStep(2)}>← Back</button>
                  <button style={{ ...s.btn, opacity: loading ? .7 : 1 }} onClick={handleRegister} disabled={loading}>
                    {loading ? 'Creating Account...' : '🎉 Create Account'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '.78rem', color: 'rgba(255,255,255,0.25)' }}>
          <span style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>← Back to Home</span>
        </p>
      </div>
    </div>
  );
}