'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Resume {
  id: string;
  file_name: string;
  ats_score: number;
  experience_years: number;
  skills: string[];
  parsed_data: { name: string; skills: string[]; experience: object[] };
}

const IconUpload = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="17,8 12,3 7,8"/><line x1="12" y1="3" x2="12" y2="15"/>
  </svg>
);
const IconTarget = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
  </svg>
);
const IconWand = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72z"/>
    <path d="m14 7 3 3"/>
  </svg>
);
const IconMic = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
    <line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
  </svg>
);
const IconBarChart = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
  </svg>
);
const IconArrowRight = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12,5 19,12 12,19"/>
  </svg>
);
const IconCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20,6 9,17 4,12"/>
  </svg>
);

const quickActions = [
  { label: 'Upload Resume',     Icon: IconUpload,   path: '/dashboard/resume',    color: '#ff5a1f',  desc: 'Get instant ATS score' },
  { label: 'Browse Jobs',       Icon: IconTarget,   path: '/dashboard/jobs',      color: '#ff8a3d',  desc: 'Find India job matches' },
  { label: 'AI Resume Tailor',  Icon: IconWand,     path: '/dashboard/tailor',    color: '#c44b1c',  desc: 'Customize for each role' },
  { label: 'Practice Interview',Icon: IconMic,      path: '/dashboard/interview', color: '#ffb11b',  desc: 'Voice AI coaching' },
  { label: 'Readiness Report',  Icon: IconBarChart, path: '/dashboard/report',    color: '#10b981',  desc: 'Career readiness score' },
];

export default function DashboardHome() {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me').then(res => res.ok ? res.json() : null).then(data => { if (data?.user) setUser(data.user); }).catch(() => undefined);
    (async () => {
      try {
        const res = await fetch('/api/resume/parse');
        const data = await res.json();
        if (data.resumes) setResumes(data.resumes);
      } catch { /* ignore */ } finally { setLoading(false); }
    })();
  }, []);

  const hasResume = resumes.length > 0;
  const latestResume = resumes[0];
  const atsScore = latestResume?.ats_score || 0;

  const getScoreColor = (s: number) => s >= 80 ? '#10b981' : s >= 60 ? '#ffb11b' : '#ef4444';

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div style={{ marginBottom: '36px' }}>
        <h1 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: '30px', fontWeight: 800, letterSpacing: '-0.5px', marginBottom: '8px' }}>
          Welcome back,{' '}
          <span style={{ color: '#ff8a3d' }}>
            {user?.name?.split(' ')[0] || 'there'}
          </span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14.5px' }}>
          {hasResume ? "Your career dashboard is ready. Let's get you hired." : "Upload your resume to get started with AI-powered career coaching."}
        </p>
      </div>

      {/* Stats Row */}
      {hasResume && !loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: '16px', marginBottom: '36px' }}>
          {[
            {
              label: 'ATS Score',
              value: <><span style={{ fontSize: '40px', fontWeight: 800, color: getScoreColor(atsScore), lineHeight: 1, fontFamily: "'Plus Jakarta Sans',sans-serif" }}>{atsScore}</span><span style={{ color: 'var(--text-muted)', fontSize: '16px' }}>/100</span></>,
              sub: <div style={{ marginTop: '12px' }}><div style={{ height: '4px', borderRadius: '2px', background: 'rgba(233,77,24,0.15)' }}><div style={{ height: '100%', borderRadius: '2px', width: `${atsScore}%`, background: `linear-gradient(90deg,${getScoreColor(atsScore)},${getScoreColor(atsScore)}88)`, transition: 'width 1s ease' }} /></div></div>,
            },
            {
              label: 'Resumes Uploaded',
              value: <span style={{ fontSize: '40px', fontWeight: 800, color: '#ff5a1f', lineHeight: 1, fontFamily: "'Plus Jakarta Sans',sans-serif" }}>{resumes.length}</span>,
              sub: <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Latest: {latestResume?.file_name}</div>,
            },
            {
              label: 'Experience',
              value: <><span style={{ fontSize: '40px', fontWeight: 800, color: '#ff8a3d', lineHeight: 1, fontFamily: "'Plus Jakarta Sans',sans-serif" }}>{latestResume?.experience_years || 0}</span><span style={{ color: 'var(--text-muted)', fontSize: '16px' }}> yrs</span></>,
              sub: <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '8px' }}>Detected from resume</div>,
            },
            {
              label: 'Top Skills',
              value: null,
              sub: <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '8px' }}>
                {(latestResume?.skills || []).slice(0, 4).map((s: string) => (
                  <span key={s} style={{ padding: '3px 8px', borderRadius: '100px', background: 'rgba(255,90,31,0.12)', border: '1px solid rgba(255,90,31,0.2)', color: '#ffb08f', fontSize: '11px' }}>{s}</span>
                ))}
              </div>,
            },
          ].map(card => (
            <div key={card.label} style={{ padding: '20px 22px', borderRadius: '14px', background: 'rgba(32,25,21,0.7)', border: '1px solid var(--border)', backdropFilter: 'blur(10px)' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '11.5px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>{card.label}</div>
              {card.value && <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px' }}>{card.value}</div>}
              {card.sub}
            </div>
          ))}
        </div>
      )}

      {/* Quick Actions */}
      <div style={{ marginBottom: '36px' }}>
        <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: '17px', fontWeight: 700, marginBottom: '16px', color: 'var(--text-primary)' }}>
          {hasResume ? 'Quick Actions' : 'Get Started'}
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: '14px' }}>
          {quickActions.map(a => (
            <button
              key={a.label}
              onClick={() => router.push(a.path)}
              style={{
                background: `${a.color}10`, border: `1px solid ${a.color}28`,
                borderRadius: '14px', padding: '22px 18px', cursor: 'pointer',
                textAlign: 'left', transition: 'all 0.2s ease', color: 'inherit',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.borderColor = a.color + '55';
                (e.currentTarget as HTMLElement).style.transform = 'translateY(-3px)';
                (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 24px ${a.color}20`;
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.borderColor = a.color + '28';
                (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
                (e.currentTarget as HTMLElement).style.boxShadow = 'none';
              }}
            >
              <div style={{ color: a.color, marginBottom: '14px' }}><a.Icon /></div>
              <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '4px', color: 'var(--text-primary)' }}>{a.label}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: '14px' }}>{a.desc}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: a.color, fontSize: '12px', fontWeight: 600 }}>
                Go <IconArrowRight />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Onboarding guide */}
      {!hasResume && !loading && (
        <div style={{ padding: '28px 32px', borderRadius: '16px', background: 'rgba(32,25,21,0.7)', border: '1px solid var(--border)', backdropFilter: 'blur(10px)' }}>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: '18px', fontWeight: 700, marginBottom: '6px' }}>Your Career Journey</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '13.5px' }}>Follow these steps to maximize your hiring chances in India</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
            {[
              'Upload your resume (PDF, DOCX, or TXT)',
              'Review your ATS score and improvement tips',
              'Browse AI-matched Indian job listings',
              'Tailor your resume for your target role',
              'Practice voice interviews with AI coaching',
              'Get your full career readiness report',
            ].map((text, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '28px', height: '28px', flexShrink: 0, borderRadius: '50%', background: 'rgba(255,90,31,0.12)', border: '1px solid rgba(255,90,31,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: '#ffb08f' }}>
                  {i + 1}
                </div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{text}</span>
              </div>
            ))}
          </div>
          <button
            onClick={() => router.push('/dashboard/resume')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '11px 24px', borderRadius: '10px', background: 'linear-gradient(135deg,#ff5a1f,#ff8a3d)', border: 'none', color: 'white', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}
          >
            <IconUpload /> Upload Resume to Begin
          </button>
        </div>
      )}

      {/* Checkmark badge */}
      {hasResume && (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '100px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', color: '#34d399', fontSize: '13px', fontWeight: 500 }}>
          <IconCheck /> Resume uploaded — you are on track!
        </div>
      )}
    </div>
  );
}
