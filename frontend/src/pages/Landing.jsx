import { useNavigate } from 'react-router-dom';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div style={{
      minHeight: '100vh',
      background: '#080808',
      fontFamily: "'Outfit', sans-serif",
      color: '#fff',
      overflow: 'hidden',
    }}>

      {/* NAVBAR */}
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '1.2rem 3rem', borderBottom: '1px solid rgba(255,255,255,0.08)',
        background: 'rgba(8,8,8,0.95)', backdropFilter: 'blur(20px)',
        position: 'sticky', top: 0, zIndex: 100,
      }}>
        <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.8rem', letterSpacing: '.08em' }}>
          Assist<span style={{ color: '#FF6B00' }}>Link</span>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#00E676', display: 'inline-block', marginLeft: 6, animation: 'blink 2s infinite' }} />
        </div>
        <div style={{ display: 'flex', gap: '2.5rem', fontSize: '.9rem', color: 'rgba(255,255,255,0.6)' }}>
          <a href="#features" style={{ color: 'inherit', textDecoration: 'none' }}>Features</a>
          <a href="#how" style={{ color: 'inherit', textDecoration: 'none' }}>How It Works</a>
          <a href="#who" style={{ color: 'inherit', textDecoration: 'none' }}>For You</a>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => navigate('/auth')} style={{
            padding: '.6rem 1.4rem', background: 'transparent', color: 'rgba(255,255,255,0.7)',
            border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, cursor: 'pointer',
            fontSize: '.88rem', fontFamily: "'Outfit', sans-serif", fontWeight: 600,
          }}>Sign In</button>
          <button onClick={() => navigate('/auth')} style={{
            padding: '.6rem 1.4rem', background: '#FF6B00', color: '#000',
            border: 'none', borderRadius: 8, cursor: 'pointer',
            fontSize: '.88rem', fontFamily: "'Outfit', sans-serif", fontWeight: 700,
            boxShadow: '0 0 20px rgba(255,107,0,0.4)',
          }}>Get Started</button>
        </div>
      </nav>

      {/* HERO */}
      <section style={{
        minHeight: '90vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        textAlign: 'center', padding: '4rem 2rem', position: 'relative',
        background: 'radial-gradient(ellipse at 50% 50%, rgba(255,107,0,0.06) 0%, transparent 70%)',
      }}>
        <div style={{ maxWidth: 800, position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '.5rem',
            background: 'rgba(0,230,118,0.1)', border: '1px solid rgba(0,230,118,0.25)',
            borderRadius: 100, padding: '.35rem 1rem', marginBottom: '1.5rem',
            fontSize: '.78rem', color: '#00E676', fontFamily: "'JetBrains Mono', monospace",
            letterSpacing: '.1em',
          }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#00E676' }} />
            CLAUDE AI POWERED · CARE PLATFORM
          </div>

          <h1 style={{
            fontFamily: "'Bebas Neue', sans-serif", fontSize: 'clamp(3rem, 8vw, 6rem)',
            letterSpacing: '.04em', lineHeight: 1, marginBottom: '1.5rem',
          }}>
            CARE THAT <span style={{ color: '#FF6B00' }}>CONNECTS</span><br />
            LIVES THAT <span style={{ color: '#00E676' }}>MATTER</span>
          </h1>

          <p style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.6)', lineHeight: 1.8, marginBottom: '2.5rem', maxWidth: 600, margin: '0 auto 2.5rem' }}>
            AssistLink connects persons with disabilities and elderly users to verified caregivers and NSS volunteers — powered by Claude AI for perfect matching.
          </p>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => navigate('/auth')} style={{
              padding: '.9rem 2.5rem', background: '#FF6B00', color: '#000',
              border: 'none', borderRadius: 10, cursor: 'pointer',
              fontSize: '1rem', fontFamily: "'Outfit', sans-serif", fontWeight: 800,
              boxShadow: '0 0 30px rgba(255,107,0,0.4)', letterSpacing: '.04em',
            }}>Start For Free →</button>
            <button onClick={() => navigate('/auth')} style={{
              padding: '.9rem 2.5rem', background: 'transparent', color: 'rgba(255,255,255,0.7)',
              border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, cursor: 'pointer',
              fontSize: '1rem', fontFamily: "'Outfit', sans-serif", fontWeight: 600,
            }}>I'm a Caregiver</button>
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: '3rem', justifyContent: 'center', marginTop: '4rem', flexWrap: 'wrap' }}>
            {[['500+', 'Verified Caregivers'], ['98%', 'Satisfaction Rate'], ['24/7', 'Emergency Support']].map(([val, label]) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '2.5rem', color: '#FF6B00', letterSpacing: '.04em' }}>{val}</div>
                <div style={{ fontSize: '.8rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '.08em' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" style={{ padding: '5rem 3rem', maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '.72rem', color: '#FF6B00', letterSpacing: '.14em', textTransform: 'uppercase', marginBottom: '.8rem' }}>Why AssistLink</div>
          <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 'clamp(2rem, 4vw, 3rem)', letterSpacing: '.04em' }}>
            EVERYTHING YOU NEED FOR <span style={{ color: '#FF6B00' }}>COMPLETE CARE</span>
          </h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
          {[
            { icon: '🤖', title: 'AI Caregiver Matching', desc: 'Claude AI finds your perfect caregiver based on disability type, location, language and availability — with a compatibility score.', color: '#FF6B00' },
            { icon: '🎓', title: 'Exam Assistance', desc: 'Book verified exam scribes and readers for university exams. First-in-class booking flow for differently-abled students.', color: '#00E676' },
            { icon: '🚨', title: 'Emergency SOS', desc: 'One-tap emergency button that instantly alerts caregivers, family, and emergency services with your live GPS location.', color: '#FF4444' },
            { icon: '♿', title: 'Accessibility First', desc: 'Built with WCAG 2.1 AA compliance. Screen reader support, voice commands, high contrast and large text modes.', color: '#3B82F6' },
            { icon: '👥', title: 'NSS Integration', desc: 'Official NSS volunteer portal with ID verification, service hour tracking, and certificate generation.', color: '#FF6B00' },
            { icon: '💬', title: 'Real-time Chat', desc: 'In-app messaging and video calls between users and caregivers, powered by WebRTC and Socket.io.', color: '#00E676' },
          ].map(f => (
            <div key={f.title} style={{
              background: '#0f0f0f', border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 18, padding: '1.8rem', transition: 'all .3s', cursor: 'default',
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = f.color; e.currentTarget.style.transform = 'translateY(-4px)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>{f.icon}</div>
              <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '.6rem' }}>{f.title}</h3>
              <p style={{ fontSize: '.85rem', color: 'rgba(255,255,255,0.5)', lineHeight: 1.7 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" style={{ padding: '5rem 3rem', background: '#0a0a0a' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 'clamp(2rem, 4vw, 3rem)', letterSpacing: '.04em', marginBottom: '3rem' }}>
            HOW IT <span style={{ color: '#FF6B00' }}>WORKS</span>
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem' }}>
            {[
              { step: '01', title: 'Create Account', desc: 'Sign up as a Care Recipient or Caregiver in 3 easy steps' },
              { step: '02', title: 'AI Matches You', desc: 'Claude AI finds your best caregiver matches instantly' },
              { step: '03', title: 'Book a Session', desc: 'Choose date, time and requirements in our 6-step booking flow' },
              { step: '04', title: 'Get Care', desc: 'Your caregiver arrives and you\'re in safe, capable hands' },
            ].map(s => (
              <div key={s.step} style={{ textAlign: 'center' }}>
                <div style={{
                  width: 64, height: 64, borderRadius: '50%', background: 'rgba(255,107,0,0.12)',
                  border: '2px solid #FF6B00', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 1rem', fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.4rem',
                  color: '#FF6B00', letterSpacing: '.04em',
                }}>{s.step}</div>
                <h3 style={{ fontWeight: 700, marginBottom: '.5rem' }}>{s.title}</h3>
                <p style={{ fontSize: '.85rem', color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '5rem 3rem', textAlign: 'center' }}>
        <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 'clamp(2rem, 4vw, 3rem)', letterSpacing: '.04em', marginBottom: '1rem' }}>
          READY TO <span style={{ color: '#FF6B00' }}>GET STARTED?</span>
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '2rem', fontSize: '.95rem' }}>Join 500+ caregivers and recipients already using AssistLink</p>
        <button onClick={() => navigate('/auth')} style={{
          padding: '1rem 3rem', background: '#FF6B00', color: '#000',
          border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: '1.1rem',
          fontFamily: "'Outfit', sans-serif", fontWeight: 800,
          boxShadow: '0 0 40px rgba(255,107,0,0.4)',
        }}>Start For Free →</button>
      </section>

      {/* FOOTER */}
      <footer style={{ padding: '2rem 3rem', borderTop: '1px solid rgba(255,255,255,0.08)', textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: '.82rem' }}>
        © 2026 AssistLink · Built with ❤️ for accessibility · Powered by Claude AI
      </footer>

      <style>{`@keyframes blink { 0%,100%{opacity:1} 50%{opacity:.2} }`}</style>
    </div>
  );
}
