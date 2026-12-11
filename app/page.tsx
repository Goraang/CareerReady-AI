'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// ── Inline SVG icons (no emoji) ──────────────────────────────────────────────
const IconBrain = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/>
    <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/>
  </svg>
);
const IconTarget = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
  </svg>
);
const IconWand = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72z"/>
    <path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/>
  </svg>
);
const IconMic = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>
    <line x1="8" y1="23" x2="16" y2="23"/>
  </svg>
);
const IconBarChart = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
  </svg>
);
const IconFileDown = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14,2 14,8 20,8"/><line x1="12" y1="18" x2="12" y2="12"/>
    <polyline points="9,15 12,18 15,15"/>
  </svg>
);
const IconUpload = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="17,8 12,3 7,8"/><line x1="12" y1="3" x2="12" y2="15"/>
  </svg>
);
const IconRocket = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/>
    <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>
    <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>
  </svg>
);
const IconArrowRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12,5 19,12 12,19"/>
  </svg>
);
const IconCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20,6 9,17 4,12"/>
  </svg>
);
// ────────────────────────────────────────────────────────────────────────────

const features = [
  { Icon: IconBrain,    title: 'AI Resume Analysis',    desc: 'NLP-powered parsing extracts your skills, experience, and delivers an instant ATS compatibility score.',    color: '#ff5a1f' },
  { Icon: IconTarget,   title: 'Smart Job Matching',    desc: 'Real-time India job listings matched to your profile. We surface top opportunities from thousands of openings.',  color: '#ff8a3d' },
  { Icon: IconWand,     title: 'AI Resume Tailoring',   desc: 'CareerReady AI rewrites your resume specifically for each job, highlighting exactly what recruiters want to see.', color: '#c44b1c' },
  { Icon: IconMic,      title: 'Voice Interview Prep',  desc: 'AI-generated questions, voice answers, and instant detailed feedback so you nail every interview.',           color: '#ffb11b' },
  { Icon: IconBarChart, title: 'Readiness Reports',     desc: 'Comprehensive career readiness score combining ATS performance, skill gap analysis, and interview results.',    color: '#10b981' },
  { Icon: IconFileDown, title: 'PDF Generation',        desc: 'Download your tailored resume as a professional PDF — polished and ready to send to any employer.',           color: '#ef4444' },
];

const stats = [
  { value: '95%', label: 'ATS Pass Rate' },
  { value: '10x', label: 'Faster Applications' },
  { value: '2.5x', label: 'More Interviews' },
  { value: '50k+', label: 'Indian Job Listings' },
];

const steps = [
  { n: '01', title: 'Upload Your Resume',     desc: 'Upload PDF, DOCX, or TXT. Our AI extracts and understands everything instantly.',  Icon: IconUpload },
  { n: '02', title: 'Get Your ATS Score',     desc: 'Instant ATS compatibility score with actionable improvement tips from CareerReady AI.',      Icon: IconBarChart },
  { n: '03', title: 'Discover Job Matches',   desc: 'Real-time Indian job listings matched to your skills, location, and experience.',    Icon: IconTarget },
  { n: '04', title: 'AI Tailors Your Resume', desc: 'CareerReady AI rewrites your resume precisely for each application to maximize relevance.',  Icon: IconWand },
  { n: '05', title: 'Practice Your Interview',desc: 'AI questions, voice answers, instant scoring and coaching — before the real thing.', Icon: IconMic },
];

const trustedBy = ['Infosys', 'Wipro', 'TCS', 'HCL Tech', 'Zoho', 'Flipkart'];

export default function LandingPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetch('/api/auth/me').then(res => { if (res.ok) router.push('/dashboard'); }).catch(() => undefined);
  }, [router]);

  if (!mounted) return null;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', fontFamily: "'Inter', sans-serif" }}>
      {/* Animated bg blobs */}
      <div className="animated-bg grid-pattern" />
      <div style={{ position: 'fixed', top: '20%', left: '5%', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(255,90,31,0.07) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />
      <div style={{ position: 'fixed', top: '50%', right: '5%', width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(255,138,61,0.06) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />

      {/* ── Navbar ── */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        padding: '0 48px', height: '64px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'rgba(10,9,8,0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,90,31,0.1)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img src="/careerready-mark.svg" alt="CareerReady AI" width={34} height={34} />
          <span style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: '18px', fontWeight: 800, color: '#fff4ed', letterSpacing: '-0.6px' }}>
            CareerReady
          </span>
          <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '16px' }}>AI</span>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button onClick={() => router.push('/login')} style={{ background: 'none', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '8px 20px', borderRadius: '8px', cursor: 'pointer', fontSize: '13.5px', fontWeight: 500, transition: 'all 0.15s' }}>
            Sign In
          </button>
          <button onClick={() => router.push('/signup')} style={{ background: 'linear-gradient(135deg,#ff5a1f,#ff8a3d)', border: 'none', color: 'white', padding: '8px 20px', borderRadius: '8px', cursor: 'pointer', fontSize: '13.5px', fontWeight: 600, boxShadow: '0 4px 15px rgba(255,90,31,0.3)' }}>
            Get Started Free
          </button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '120px 48px 80px', textAlign: 'center', position: 'relative', zIndex: 1 }}>
        <div style={{ maxWidth: '860px', margin: '0 auto' }} className="landing-hero">
          <div>
          <div style={{ display: 'inline-flex', marginBottom: '24px' }}>
            <span className="hero-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '5px 14px', borderRadius: '100px', border: '1px solid rgba(255,90,31,0.3)', background: 'rgba(255,90,31,0.08)', color: '#ffb08f', fontSize: '12.5px', fontWeight: 500 }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ff5a1f', display: 'inline-block' }} />
              Powered by CareerReady AI
            </span>
          </div>

          <h1 className="hero-title" style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 'clamp(40px,6.5vw,80px)', fontWeight: 900, lineHeight: 1.05, letterSpacing: '-2.5px', marginBottom: '24px', color: 'var(--text-primary)' }}>
            Land Your{' '}
            <span className="hero-highlight">Dream Job</span>
            <br />with AI Precision
          </h1>

          <p className="hero-copy" style={{ fontSize: '18px', color: 'var(--text-secondary)', lineHeight: 1.7, maxWidth: '580px', margin: '0 0 48px' }}>
            Upload your resume, get instant ATS scores, discover India&apos;s best-matched jobs, AI-tailor your application, and practice voice interviews — all in one place.
          </p>

          <div className="hero-actions" style={{ display: 'flex', gap: '14px', justifyContent: 'flex-start', flexWrap: 'wrap', marginBottom: '36px' }}>
            <button className="hero-primary" onClick={() => router.push('/signup')} style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '14px 36px', fontSize: '15px', fontWeight: 600, borderRadius: '12px',
              background: 'linear-gradient(135deg,#ff5a1f,#ff8a3d)', border: 'none', color: 'white',
              cursor: 'pointer', boxShadow: '0 8px 24px rgba(255,90,31,0.35)', transition: 'transform 0.15s',
            }}>
              <IconRocket /> Start Your Career Journey
            </button>
            <button onClick={() => router.push('/login')} style={{
              padding: '14px 32px', fontSize: '15px', fontWeight: 500, borderRadius: '12px',
              background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)',
              cursor: 'pointer', transition: 'all 0.15s',
            }}>
              Sign In
            </button>
          </div>

          </div>
          <div className="hero-media">
            <img className="resume-photo" src="https://raleighnc.gov/sites/default/files/2025-05/resume%20job%20fair%20career%20picture.jpg" alt="Professional resume prepared alongside a laptop" />
            <div className="photo-overlay" />
            <div className="hero-photo-tag">Make your next move</div>
            <a className="hero-photo-source" href="https://raleighnc.gov/water-and-sewer/news/work-purpose-whos-working-raleigh-water" target="_blank" rel="noreferrer">Photo source</a>
          </div>
          {/* Stats */}
          <div className="hero-stats" style={{ display: 'flex', gap: '40px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {stats.map(s => (
              <div key={s.label} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: '38px', fontWeight: 800, color: '#ffb08f' }}>{s.value}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Trusted by ── */}
      <section style={{ padding: '28px 48px', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', position: 'relative', zIndex: 1 }}>
        <div style={{ maxWidth: '900px', margin: '0 auto', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '12px', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '20px' }}>Trusted by professionals at</p>
          <div style={{ display: 'flex', gap: '40px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {trustedBy.map(c => (
              <span key={c} style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: '15px', opacity: 0.6 }}>{c}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section style={{ padding: '100px 48px', maxWidth: '1200px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', marginBottom: '64px' }}>
          <span style={{ display: 'inline-block', padding: '4px 14px', borderRadius: '100px', border: '1px solid rgba(255,138,61,0.3)', background: 'rgba(255,138,61,0.08)', color: '#ff9b6c', fontSize: '12px', fontWeight: 500, marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '1px' }}>Features</span>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 'clamp(32px,4vw,48px)', fontWeight: 800, letterSpacing: '-1px', marginBottom: '16px', color: 'var(--text-primary)' }}>
            Everything You Need to{' '}
            <span style={{ color: '#ff8a3d' }}>Get Hired</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '17px', maxWidth: '480px', margin: '0 auto' }}>Our AI-powered platform handles every step of your job search journey.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(330px,1fr))', gap: '20px' }}>
          {features.map(f => (
            <div key={f.title} style={{
              padding: '32px', borderRadius: '16px',
              background: 'rgba(32,25,21,0.6)',
              border: '1px solid rgba(233,77,24,0.1)',
              backdropFilter: 'blur(10px)',
              transition: 'transform 0.2s, border-color 0.2s',
            }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = `${f.color}40`; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(233,77,24,0.1)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
            >
              <div style={{ width: '52px', height: '52px', borderRadius: '14px', background: `${f.color}18`, border: `1px solid ${f.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: f.color, marginBottom: '20px' }}>
                <f.Icon />
              </div>
              <h3 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: '18px', fontWeight: 700, marginBottom: '10px', color: 'var(--text-primary)' }}>{f.title}</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.65, fontSize: '14.5px', marginBottom: '16px' }}>{f.desc}</p>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: f.color, fontSize: '13px', fontWeight: 600 }}>
                Learn more <IconArrowRight />
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ── */}
      <section style={{ padding: '100px 48px', background: 'rgba(255,90,31,0.02)', position: 'relative', zIndex: 1 }}>
        <div style={{ maxWidth: '780px', margin: '0 auto', textAlign: 'center' }}>
          <span style={{ display: 'inline-block', padding: '4px 14px', borderRadius: '100px', border: '1px solid rgba(196,75,28,0.3)', background: 'rgba(196,75,28,0.08)', color: '#ffc1a4', fontSize: '12px', fontWeight: 500, marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '1px' }}>Process</span>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 'clamp(28px,4vw,44px)', fontWeight: 800, letterSpacing: '-1px', marginBottom: '12px', color: 'var(--text-primary)' }}>
            From Resume to{' '}
            <span style={{ color: '#ff8a3d' }}>Offer Letter</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '16px', marginBottom: '56px' }}>Our streamlined 5-step process takes you from upload to interview-ready.</p>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {steps.map((s, i) => (
              <div key={s.n} style={{ display: 'flex', alignItems: 'flex-start', gap: '24px', padding: '24px', textAlign: 'left', position: 'relative' }}>
                {i < 4 && (
                  <div style={{ position: 'absolute', left: '43px', top: '88px', width: '2px', height: '48px', background: 'linear-gradient(180deg,rgba(255,90,31,0.4),transparent)' }} />
                )}
                <div style={{
                  width: '56px', height: '56px', flexShrink: 0,
                  background: 'linear-gradient(135deg,rgba(255,90,31,0.2),rgba(255,138,61,0.1))',
                  border: '1px solid rgba(255,90,31,0.3)',
                  borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#ffb08f',
                }}>
                  <s.Icon />
                </div>
                <div>
                  <div style={{ color: '#ff5a1f', fontSize: '11px', fontWeight: 700, marginBottom: '4px', letterSpacing: '1.5px' }}>STEP {s.n}</div>
                  <h3 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: '20px', fontWeight: 700, marginBottom: '6px', color: 'var(--text-primary)' }}>{s.title}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14.5px', lineHeight: 1.6 }}>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ padding: '100px 48px', textAlign: 'center', position: 'relative', zIndex: 1 }}>
        <div style={{ maxWidth: '680px', margin: '0 auto' }}>
          <div style={{ padding: '64px 48px', borderRadius: '24px', background: 'linear-gradient(135deg,rgba(255,90,31,0.1),rgba(255,138,61,0.06))', border: '1px solid rgba(255,90,31,0.2)' }}>
            <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 'clamp(28px,4vw,48px)', fontWeight: 900, letterSpacing: '-1.5px', marginBottom: '16px', color: 'var(--text-primary)' }}>
              Ready to Land Your{' '}
              <span style={{ color: '#ff8a3d' }}>Next Role?</span>
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '16px', marginBottom: '40px' }}>
              Join thousands of professionals in India who have accelerated their careers with CareerReady AI.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '24px' }}>
              <button onClick={() => router.push('/signup')} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '14px 36px', fontSize: '15px', fontWeight: 600, borderRadius: '12px', background: 'linear-gradient(135deg,#ff5a1f,#ff8a3d)', border: 'none', color: 'white', cursor: 'pointer', boxShadow: '0 8px 24px rgba(255,90,31,0.35)' }}>
                <IconRocket /> Get Started Free
              </button>
            </div>
            <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {['No credit card required', 'Free ATS analysis', 'India-specific jobs'].map(t => (
                <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '13px' }}>
                  <span style={{ color: '#10b981' }}><IconCheck /></span> {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '28px 48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '13px', flexWrap: 'wrap', gap: '12px', position: 'relative', zIndex: 1 }}>
        <span style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 700, color: '#ffb08f' }}>CareerReady AI</span>
        <span>© 2024 CareerReady AI — Built for India&apos;s job market.</span>
      </footer>
    </div>
  );
}
