import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

const SERVICES = [
  { id: 'exam_assistance', icon: '🎓', label: 'Exam Assistance', desc: 'Scribes and readers for exams' },
  { id: 'daily_care',      icon: '🏠', label: 'Daily Care',      desc: 'Help with daily activities' },
  { id: 'emergency',       icon: '🚨', label: 'Emergency Care',  desc: 'Urgent on-demand care' },
  { id: 'mobility',        icon: '♿', label: 'Mobility Support', desc: 'Movement and transport help' },
  { id: 'cognitive',       icon: '🧠', label: 'Cognitive Support', desc: 'Mental health and cognitive care' },
];

const TIMES = ['8:00 AM','9:00 AM','10:00 AM','11:00 AM','12:00 PM','1:00 PM','2:00 PM','3:00 PM','4:00 PM','5:00 PM','6:00 PM','7:00 PM'];

export default function Booking() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const [form, setForm] = useState({
    service_type: '', caregiver_id: '', caregiver_name: '',
    date: '', time: '', duration: 1, location: user?.location || '',
    requirements: '',
  });

  const [caregivers, setCaregivers] = useState([]);
  const [aiMatches, setAiMatches] = useState([]);

  const update = (field, val) => setForm(f => ({ ...f, [field]: val }));

  useEffect(() => {
    if (step === 2) {
      api.caregivers.getAll({ available: true })
        .then(d => setCaregivers(d.caregivers || []))
        .catch(() => {});
      api.ai.match({ service_type: form.service_type })
        .then(d => setAiMatches(d.matches || []))
        .catch(() => {});
    }
  }, [step]);

  const confirm = async () => {
    setLoading(true); setError('');
    try {
      const data = await api.bookings.create({
        caregiver_id: form.caregiver_id,
        service_type: form.service_type,
        date: form.date, time: form.time,
        duration: form.duration,
        location: form.location,
        requirements: form.requirements,
      });
      setConfirmedBooking(data);
      setStep(6);
    } catch (err) {
      setError(err.message);
    } finally { setLoading(false); }
  };

  const s = {
    page: { minHeight: '100vh', background: '#080808', fontFamily: "'Outfit', sans-serif", color: '#fff' },
    topbar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.2rem 2rem', borderBottom: '1px solid rgba(255,255,255,0.07)', background: '#0a0a0a' },
    body: { maxWidth: 760, margin: '0 auto', padding: '2.5rem 2rem' },
    stepBar: { display: 'flex', gap: '.4rem', marginBottom: '2.5rem' },
    stepDot: (n) => ({ flex: 1, height: 4, borderRadius: 2, background: n <= step ? '#FF6B00' : 'rgba(255,255,255,0.1)', transition: 'background .3s' }),
    h2: { fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.8rem', letterSpacing: '.04em', marginBottom: '.4rem' },
    sub: { color: 'rgba(255,255,255,0.4)', fontSize: '.88rem', marginBottom: '1.8rem' },
    card: (selected) => ({ background: selected ? 'rgba(255,107,0,0.1)' : '#0f0f0f', border: `1px solid ${selected ? '#FF6B00' : 'rgba(255,255,255,0.08)'}`, borderRadius: 14, padding: '1.3rem', cursor: 'pointer', transition: 'all .2s' }),
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' },
    input: { width: '100%', padding: '.8rem 1rem', background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#fff', fontSize: '.9rem', fontFamily: "'Outfit', sans-serif", outline: 'none', boxSizing: 'border-box', marginBottom: '1rem' },
    btn: { padding: '.8rem 2rem', background: '#FF6B00', color: '#000', border: 'none', borderRadius: 10, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 800, fontSize: '.95rem' },
    btnGhost: { padding: '.8rem 2rem', background: 'transparent', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, cursor: 'pointer', fontFamily: "'Outfit', sans-serif", fontWeight: 600, fontSize: '.95rem' },
    label: { display: 'block', fontSize: '.75rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '.4rem', fontWeight: 600 },
    nav: { display: 'flex', gap: '1rem', marginTop: '2rem' },
    error: { background: 'rgba(255,68,68,0.1)', border: '1px solid rgba(255,68,68,0.3)', borderRadius: 8, padding: '.7rem 1rem', color: '#ff6b6b', fontSize: '.85rem', marginBottom: '1rem' },
  };

  if (step === 6 && confirmedBooking) {
    return (
      <div style={{ ...s.page, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{ textAlign: 'center', maxWidth: 480 }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎉</div>
          <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '2.5rem', color: '#00E676', letterSpacing: '.04em', marginBottom: '.5rem' }}>BOOKING CONFIRMED!</h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '1.5rem' }}>Your care session has been booked successfully.</p>
          <div style={{ background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: '1.5rem', marginBottom: '2rem', textAlign: 'left' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '.78rem', color: '#FF6B00', marginBottom: '1rem' }}>{confirmedBooking.booking_id || '#ASL-2026'}</div>
            {[['Service', form.service_type.replace('_', ' ')], ['Date', form.date], ['Time', form.time], ['Duration', `${form.duration}h`], ['Location', form.location || 'TBD']].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '.4rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '.85rem' }}>
                <span style={{ color: 'rgba(255,255,255,0.4)' }}>{k}</span>
                <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{v}</span>
              </div>
            ))}
          </div>
          <button style={s.btn} onClick={() => navigate('/dashboard')}>Go to Dashboard →</button>
        </div>
      </div>
    );
  }

  return (
    <div style={s.page}>
      <div style={s.topbar}>
        <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.5rem', letterSpacing: '.06em' }}>
          Assist<span style={{ color: '#FF6B00' }}>Link</span>
          <span style={{ fontSize: '.8rem', color: 'rgba(255,255,255,0.4)', fontFamily: "'Outfit', sans-serif", fontWeight: 400, marginLeft: '.8rem' }}>· Book Care</span>
        </div>
        <button onClick={() => navigate('/dashboard')} style={s.btnGhost}>← Dashboard</button>
      </div>

      <div style={s.body}>
        {/* Step progress */}
        <div style={s.stepBar}>
          {[1,2,3,4,5].map(n => <div key={n} style={s.stepDot(n)} />)}
        </div>
        <div style={{ fontSize: '.75rem', color: 'rgba(255,255,255,0.3)', fontFamily: "'JetBrains Mono', monospace", marginBottom: '1.5rem', letterSpacing: '.08em' }}>
          STEP {step} OF 5 — {['', 'SERVICE TYPE', 'CHOOSE CAREGIVER', 'DATE & TIME', 'REQUIREMENTS', 'REVIEW & CONFIRM'][step]}
        </div>

        {error && <div style={s.error}>⚠️ {error}</div>}

        {/* STEP 1 — Service */}
        {step === 1 && (
          <>
            <div style={s.h2}>What kind of care do you need?</div>
            <p style={s.sub}>Our AI will match you with the best caregiver for your chosen service.</p>
            <div style={s.grid}>
              {SERVICES.map(sv => (
                <div key={sv.id} style={s.card(form.service_type === sv.id)} onClick={() => update('service_type', sv.id)}>
                  <div style={{ fontSize: '1.8rem', marginBottom: '.6rem' }}>{sv.icon}</div>
                  <div style={{ fontWeight: 700, marginBottom: '.3rem' }}>{sv.label}</div>
                  <div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,0.4)' }}>{sv.desc}</div>
                </div>
              ))}
            </div>
            <div style={s.nav}>
              <button style={s.btn} onClick={() => { if (form.service_type) setStep(2); else setError('Please select a service type.'); }}>Next →</button>
            </div>
          </>
        )}

        {/* STEP 2 — Caregiver */}
        {step === 2 && (
          <>
            <div style={s.h2}>Choose Your Caregiver</div>
            <p style={s.sub}>AI-matched caregivers for {form.service_type.replace('_', ' ')}.</p>
            {(aiMatches.length > 0 ? aiMatches : caregivers).length === 0
              ? <div style={{ background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: '3rem', textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>👥</div>
                  <p>No caregivers available yet. Add them in your Supabase dashboard under the caregivers table.</p>
                </div>
              : <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                {(aiMatches.length > 0 ? aiMatches : caregivers).map(c => (
                  <div key={c.id} style={s.card(form.caregiver_id === c.id)} onClick={() => { update('caregiver_id', c.id); update('caregiver_name', c.users?.name || 'Caregiver'); }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        {c.photo_url ? (
                          <img src={c.photo_url} alt={c.users?.name} style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: `2px solid ${form.caregiver_id === c.id ? '#FF6B00' : 'rgba(255,255,255,0.1)'}`, flexShrink: 0 }} />
                        ) : (
                          <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(255,107,0,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', flexShrink: 0 }}>🩺</div>
                        )}
                        <div>
                          <div style={{ fontWeight: 700 }}>{c.users?.name || 'Caregiver'}</div>
                          <div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,0.4)' }}>{c.specialty || 'General Care'} · {c.users?.location || 'India'}</div>
                          {c.description && (
                            <div style={{ fontSize: '.74rem', color: 'rgba(255,255,255,0.35)', marginTop: 3, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.description}</div>
                          )}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ color: '#FF6B00', fontWeight: 700 }}>★ {c.rating || '4.8'}</div>
                        {c.ai_score && <div style={{ fontSize: '.72rem', color: '#00E676' }}>AI Match: {c.ai_score}%</div>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            }
            <div style={s.nav}>
              <button style={s.btnGhost} onClick={() => setStep(1)}>← Back</button>
              <button style={s.btn} onClick={() => { if (form.caregiver_id) setStep(3); else setError('Please select a caregiver.'); }}>Next →</button>
            </div>
          </>
        )}

        {/* STEP 3 — Date & Time */}
        {step === 3 && (
          <>
            <div style={s.h2}>Pick Date & Time</div>
            <p style={s.sub}>Choose when you need care.</p>
            <label style={s.label}>Date</label>
            <input style={s.input} type="date" value={form.date} onChange={e => update('date', e.target.value)} min={new Date().toISOString().split('T')[0]} />
            <label style={s.label}>Time</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '.5rem', marginBottom: '1rem' }}>
              {TIMES.map(t => (
                <div key={t} onClick={() => update('time', t)} style={{ padding: '.5rem', textAlign: 'center', borderRadius: 8, cursor: 'pointer', fontSize: '.82rem', fontWeight: 600, border: `1px solid ${form.time === t ? '#FF6B00' : 'rgba(255,255,255,0.1)'}`, background: form.time === t ? 'rgba(255,107,0,0.12)' : '#0f0f0f', color: form.time === t ? '#FF6B00' : 'rgba(255,255,255,0.6)' }}>
                  {t}
                </div>
              ))}
            </div>
            <label style={s.label}>Duration: {form.duration}h</label>
            <input type="range" min={1} max={8} value={form.duration} onChange={e => update('duration', +e.target.value)} style={{ width: '100%', marginBottom: '1rem', accentColor: '#FF6B00' }} />
            <label style={s.label}>Location</label>
            <input style={s.input} placeholder="Enter your address" value={form.location} onChange={e => update('location', e.target.value)} />
            <div style={s.nav}>
              <button style={s.btnGhost} onClick={() => setStep(2)}>← Back</button>
              <button style={s.btn} onClick={() => { if (form.date && form.time) setStep(4); else setError('Please select a date and time.'); }}>Next →</button>
            </div>
          </>
        )}

        {/* STEP 4 — Requirements */}
        {step === 4 && (
          <>
            <div style={s.h2}>Session Requirements</div>
            <p style={s.sub}>Tell your caregiver what you need.</p>
            <label style={s.label}>Special Requirements</label>
            <textarea style={{ ...s.input, height: 120, resize: 'vertical' }} placeholder="e.g. I need assistance reading exam papers. I have partial visual impairment and require large font materials..." value={form.requirements} onChange={e => update('requirements', e.target.value)} />
            <button style={{ ...s.btn, background: 'rgba(255,107,0,0.15)', color: '#FF6B00', border: '1px solid rgba(255,107,0,0.3)', marginBottom: '1rem', width: '100%' }}
              onClick={async () => {
                try {
                  const { requirements } = await api.ai.autofill({ service_type: form.service_type });
                  update('requirements', requirements);
                } catch { update('requirements', `I need ${form.service_type.replace('_', ' ')} assistance. Please bring all necessary materials and arrive 10 minutes early.`); }
              }}>
              🤖 AI Auto-fill Requirements
            </button>
            <div style={s.nav}>
              <button style={s.btnGhost} onClick={() => setStep(3)}>← Back</button>
              <button style={s.btn} onClick={() => setStep(5)}>Review Booking →</button>
            </div>
          </>
        )}

        {/* STEP 5 — Review */}
        {step === 5 && (
          <>
            <div style={s.h2}>Review Your Booking</div>
            <p style={s.sub}>Check everything looks right before confirming.</p>
            <div style={{ background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: '1.5rem', marginBottom: '1.5rem' }}>
              {[
                ['Service', form.service_type.replace('_', ' ')],
                ['Caregiver', form.caregiver_name],
                ['Date', form.date],
                ['Time', form.time],
                ['Duration', `${form.duration} hour${form.duration > 1 ? 's' : ''}`],
                ['Location', form.location || 'TBD'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '.7rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '.85rem' }}>{k}</span>
                  <span style={{ fontWeight: 600, fontSize: '.9rem', textTransform: 'capitalize' }}>{v || '—'}</span>
                </div>
              ))}
              {form.requirements && (
                <div style={{ paddingTop: '.8rem' }}>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '.8rem', marginBottom: '.4rem' }}>Requirements</div>
                  <div style={{ fontSize: '.85rem', color: 'rgba(255,255,255,0.7)', lineHeight: 1.6 }}>{form.requirements}</div>
                </div>
              )}
            </div>
            <div style={{ background: 'rgba(0,230,118,0.06)', border: '1px solid rgba(0,230,118,0.15)', borderRadius: 10, padding: '1rem', marginBottom: '1.5rem', fontSize: '.82rem', color: 'rgba(255,255,255,0.5)' }}>
              ✅ NSS volunteer services are provided FREE of charge.
            </div>
            {error && <div style={s.error}>⚠️ {error}</div>}
            <div style={s.nav}>
              <button style={s.btnGhost} onClick={() => setStep(4)}>← Back</button>
              <button style={{ ...s.btn, flex: 1 }} onClick={confirm} disabled={loading}>
                {loading ? 'Confirming...' : '🎉 Confirm Booking'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
