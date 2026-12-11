'use client';

import { useState, useEffect } from 'react';

interface Job {
  job_id: string;
  employer_name: string;
  employer_logo: string | null;
  job_title: string;
  job_description: string;
  job_city: string;
  job_state: string;
  job_country: string;
  job_employment_type: string;
  job_salary_min: number | null;
  job_salary_max: number | null;
  job_salary_currency: string | null;
  job_posted_at_datetime_utc: string;
  job_required_skills: string[] | null;
  job_apply_link: string;
  job_is_remote: boolean;
  matchScore?: number;
  matchedSkills?: string[];
  missingSkills?: string[];
  ageHours?: number;
}

// ── SVG Icons ────────────────────────────────────────────────────────────────
const IconSearch = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);
const IconMapPin = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
  </svg>
);
const IconGlobe = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
  </svg>
);
const IconBriefcase = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
  </svg>
);
const IconRupee = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 3h12M6 8h12M6 13l8 8M6 13h3a5 5 0 0 0 0-10"/>
  </svg>
);
const IconClose = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const IconWand = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72z"/>
    <path d="m14 7 3 3"/>
  </svg>
);
const IconMic = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
    <line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
  </svg>
);
const IconLink = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
  </svg>
);
const IconNoResults = () => (
  <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.3 }}>
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    <line x1="8" y1="11" x2="14" y2="11"/>
  </svg>
);
// ────────────────────────────────────────────────────────────────────────────

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [skillsFilter, setSkillsFilter] = useState('');
  const [remote, setRemote] = useState(false);
  const [internship, setInternship] = useState(false);
  const [selected, setSelected] = useState<Job | null>(null);
  const [searched, setSearched] = useState(false);
  const [source, setSource] = useState<'live' | 'demo' | null>(null);
  const [profileUsed, setProfileUsed] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applicationNotice, setApplicationNotice] = useState('');

  const searchJobs = async (useSkills = false) => {
    setLoading(true);
    setSearched(true);
    setSelected(null);
    try {
      const params = new URLSearchParams({ q: query, location: location || 'India', remote: String(remote), internship: String(internship) });
      if (skillsFilter.trim()) params.set('skills', skillsFilter.trim());
      const res = await fetch(`/api/jobs/search?${params}`);
      const data = await res.json();
      setJobs(data.jobs || []);
      setSource(data.source || null);
      setProfileUsed(Boolean(data.profileUsed));
    } catch { setJobs([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { searchJobs(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const applyWithCareerReady = async (job: Job) => {
    if (!job.job_apply_link || job.job_apply_link === '#') {
      setApplicationNotice('This listing does not include an employer application link.');
      return;
    }
    setApplying(true);
    setApplicationNotice('');
    try {
      const response = await fetch('/api/applications', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ job }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not start application');
      window.open(job.job_apply_link, '_blank', 'noopener,noreferrer');
      setApplicationNotice('Application started and saved in CareerReady. Complete the employer form in the new tab.');
    } catch (error) {
      setApplicationNotice(error instanceof Error ? error.message : 'Could not start application.');
    } finally { setApplying(false); }
  };

  const formatSalary = (job: Job) => {
    if (!job.job_salary_min && !job.job_salary_max) return null;
    const currency = job.job_salary_currency || 'INR';
    const isINR = currency === 'INR';
    const fmt = (n: number) => isINR ? `${(n / 100000).toFixed(1)}L` : `$${(n / 1000).toFixed(0)}k`;
    if (job.job_salary_min && job.job_salary_max) return `${fmt(job.job_salary_min)} – ${fmt(job.job_salary_max)}`;
    return fmt(job.job_salary_min || job.job_salary_max || 0);
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
      if (diff === 0) return 'Today';
      if (diff === 1) return 'Yesterday';
      if (diff < 7) return `${diff}d ago`;
      if (diff < 30) return `${Math.floor(diff / 7)}w ago`;
      return `${Math.floor(diff / 30)}mo ago`;
    } catch { return 'Recently'; }
  };

  const BadgeStyle = (color: string): React.CSSProperties => ({
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    padding: '3px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: 500,
    background: `${color}18`, border: `1px solid ${color}30`, color,
  });

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: '28px', fontWeight: 800, marginBottom: '6px', letterSpacing: '-0.5px' }}>
          Job Matches
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
          Real-time job listings across India, matched to your skills and experience
        </p>
      </div>

      {/* Search Bar */}
      <div style={{ padding: '20px 24px', marginBottom: '24px', borderRadius: '14px', background: 'rgba(32,25,21,0.7)', border: '1px solid var(--border)', backdropFilter: 'blur(10px)' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 220px', position: 'relative' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}><IconSearch /></span>
            <input
              style={{ width: '100%', paddingLeft: '36px', padding: '10px 12px 10px 36px', background: 'rgba(10,9,8,0.6)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '13.5px', outline: 'none', boxSizing: 'border-box' }}
              placeholder="Job title, skills, keywords..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchJobs()}
            />
          </div>
          <div style={{ flex: '1 1 160px', position: 'relative' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}><IconMapPin /></span>
            <input
              style={{ width: '100%', paddingLeft: '32px', padding: '10px 12px 10px 32px', background: 'rgba(10,9,8,0.6)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '13.5px', outline: 'none', boxSizing: 'border-box' }}
              placeholder="City, state (India)"
              value={location}
              onChange={e => setLocation(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchJobs()}
            />
          </div>
          <div style={{ flex: '1 1 190px', position: 'relative' }}>
            <input
              style={{ width: '100%', padding: '10px 12px', background: 'rgba(10,9,8,0.6)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '13.5px', outline: 'none', boxSizing: 'border-box' }}
              placeholder="Skills to require (e.g. React, Node.js)"
              value={skillsFilter}
              onChange={e => setSkillsFilter(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchJobs()}
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '7px', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '13px', whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={remote} onChange={e => setRemote(e.target.checked)} style={{ accentColor: '#ff5a1f', width: '15px', height: '15px' }} />
            Remote Only
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '7px', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '13px', whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={internship} onChange={e => setInternship(e.target.checked)} style={{ accentColor: '#ff5a1f', width: '15px', height: '15px' }} />
            Internships only
          </label>
          <button
            onClick={() => searchJobs()}
            disabled={loading}
            style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '10px 20px', borderRadius: '8px', background: 'linear-gradient(135deg,#ff5a1f,#ff8a3d)', border: 'none', color: 'white', fontSize: '13.5px', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
          >
            <IconSearch /> {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
        {searched && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '13px', fontSize: '12px', color: 'var(--text-muted)' }}>
            <span className={source === 'live' ? 'badge badge-green' : 'badge badge-yellow'}>{source === 'live' ? 'Live listings · last 7 days' : 'Demo listings · add RAPIDAPI_KEY for live jobs'}</span>
            {profileUsed && <span className="badge badge-purple">Ranked against your latest resume</span>}
            {location && <span className="badge badge-purple">Location: {location}</span>}
            {skillsFilter && <span className="badge badge-purple">Skills: {skillsFilter}</span>}
            {remote && <span className="badge badge-purple">Remote only</span>}
            {internship && <span className="badge badge-purple">Internships only</span>}
          </div>
        )}
      </div>

      {/* Content */}
      <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 1fr' : '1fr', gap: '16px', alignItems: 'start' }}>
        {/* Job List */}
        <div>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[1,2,3,4].map(i => (
                <div key={i} style={{ padding: '20px 24px', borderRadius: '12px', background: 'rgba(32,25,21,0.5)', border: '1px solid var(--border)', animation: 'pulse 1.5s ease infinite' }}>
                  <div style={{ height: '18px', background: 'rgba(233,77,24,0.1)', borderRadius: '6px', marginBottom: '10px', width: '60%' }} />
                  <div style={{ height: '13px', background: 'rgba(233,77,24,0.06)', borderRadius: '4px', width: '40%' }} />
                </div>
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <div style={{ padding: '60px', textAlign: 'center', borderRadius: '14px', background: 'rgba(32,25,21,0.5)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}><IconNoResults /></div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>{searched ? 'No jobs found' : 'Search for jobs'}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{searched ? 'Try different keywords or location' : 'Enter keywords to find matching positions'}</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '12.5px', marginBottom: '4px' }}>{jobs.length} position{jobs.length !== 1 ? 's' : ''} found · filtered by location and required skills, then ranked by profile fit and freshness</div>
              {jobs.map(job => (
                <div
                  key={job.job_id}
                  onClick={() => setSelected(selected?.job_id === job.job_id ? null : job)}
                  style={{
                    padding: '18px 22px', borderRadius: '12px', cursor: 'pointer',
                    background: selected?.job_id === job.job_id ? 'rgba(255,90,31,0.08)' : 'rgba(32,25,21,0.6)',
                    border: `1px solid ${selected?.job_id === job.job_id ? 'rgba(255,90,31,0.5)' : 'var(--border)'}`,
                    backdropFilter: 'blur(10px)', transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { if (selected?.job_id !== job.job_id) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,90,31,0.3)'; }}
                  onMouseLeave={e => { if (selected?.job_id !== job.job_id) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'; }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: '15px', marginBottom: '3px', color: 'var(--text-primary)' }}>{job.job_title}</div>
                      <div style={{ color: '#ffb08f', fontSize: '13px', fontWeight: 500 }}>{job.employer_name}</div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      {typeof job.matchScore === 'number' && <div style={{ color: job.matchScore >= 70 ? '#34d399' : job.matchScore >= 45 ? '#ffb11b' : '#ffb08f', fontWeight: 800, fontSize: '13px', marginBottom: '3px' }}>{job.matchScore}% match</div>}
                      {formatSalary(job) && (
                        <div style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 700, fontSize: '14px', color: '#ff8a3d' }}>{formatSalary(job)}</div>
                      )}
                      <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '2px' }}>{formatDate(job.job_posted_at_datetime_utc)}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '12px', flexWrap: 'wrap' }}>
                    <span style={BadgeStyle('#c44b1c')}><IconMapPin />{job.job_city || job.job_country || 'India'}</span>
                    {job.job_is_remote && <span style={BadgeStyle('#10b981')}><IconGlobe />Remote</span>}
                    <span style={BadgeStyle('#ff8a3d')}><IconBriefcase />{job.job_employment_type?.replace(/_/g, ' ') || 'Full-time'}</span>
                    {formatSalary(job) && <span style={BadgeStyle('#ffb11b')}><IconRupee />{formatSalary(job)}</span>}
                    {job.matchedSkills && job.matchedSkills.length > 0 && <span style={BadgeStyle('#34d399')}>Matches: {job.matchedSkills.slice(0, 3).join(', ')}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Job Detail Panel */}
        {selected && (
          <div style={{ padding: '24px', borderRadius: '14px', background: 'rgba(32,25,21,0.7)', border: '1px solid var(--border)', backdropFilter: 'blur(10px)', position: 'sticky', top: '24px' }} className="animate-slide-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 800, fontSize: '20px', marginBottom: '4px', color: 'var(--text-primary)', paddingRight: '24px' }}>{selected.job_title}</h2>
                <div style={{ color: '#ffb08f', fontWeight: 600, fontSize: '14px' }}>{selected.employer_name}</div>
              </div>
              <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', flexShrink: 0, padding: '2px' }}><IconClose /></button>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '20px' }}>
              <span style={BadgeStyle('#c44b1c')}><IconMapPin />{selected.job_city || selected.job_country}</span>
              {selected.job_is_remote && <span style={BadgeStyle('#10b981')}><IconGlobe />Remote</span>}
              {formatSalary(selected) && <span style={BadgeStyle('#ffb11b')}><IconRupee />{formatSalary(selected)} p.a.</span>}
              {typeof selected.matchScore === 'number' && <span style={BadgeStyle(selected.matchScore >= 70 ? '#34d399' : '#ffb11b')}>{selected.matchScore}% profile match</span>}
            </div>

            {selected.job_required_skills && selected.job_required_skills.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontWeight: 600, fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>Required Skills</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {selected.job_required_skills.slice(0, 10).map(s => (
                    <span key={s} style={BadgeStyle('#ff8a3d')}>{s}</span>
                  ))}
                </div>
              </div>
            )}

            {selected.matchedSkills && selected.matchedSkills.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontWeight: 600, fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>Your matching skills</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>{selected.matchedSkills.map(skill => <span key={skill} style={BadgeStyle('#34d399')}>{skill}</span>)}</div>
              </div>
            )}

            <div style={{ marginBottom: '24px' }}>
              <div style={{ fontWeight: 600, fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>Job Description</div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.65, maxHeight: '180px', overflow: 'auto' }}>
                {selected.job_description?.slice(0, 800)}{selected.job_description?.length > 800 ? '...' : ''}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {applicationNotice && (
                <div style={{ padding: '10px 12px', borderRadius: '8px', background: 'rgba(52,211,153,.1)', border: '1px solid rgba(52,211,153,.28)', color: '#34d399', fontSize: '12px', lineHeight: 1.5 }}>
                  {applicationNotice}
                </div>
              )}
              <button
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '11px', borderRadius: '10px', background: 'linear-gradient(135deg,#ff5a1f,#ff8a3d)', border: 'none', color: 'white', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer' }}
                onClick={() => {
                  const p = new URLSearchParams({ jobId: selected.job_id, jobTitle: selected.job_title, company: selected.employer_name, jobDesc: selected.job_description?.slice(0, 500) || '' });
                  window.location.href = `/dashboard/tailor?${p}`;
                }}
              >
                <IconWand /> AI Tailor Resume for This Job
              </button>
              <button
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '11px', borderRadius: '10px', background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer' }}
                onClick={() => {
                  const p = new URLSearchParams({ jobTitle: selected.job_title, company: selected.employer_name, jobDesc: selected.job_description?.slice(0, 500) || '' });
                  window.location.href = `/dashboard/interview?${p}`;
                }}
              >
                <IconMic /> Practice Interview for This Role
              </button>
              {selected.job_apply_link && selected.job_apply_link !== '#' && (
                <button onClick={() => applyWithCareerReady(selected)} disabled={applying}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '11px', borderRadius: '10px', background: '#fff4ed', border: 'none', color: '#78250d', fontSize: '13.5px', fontWeight: 700, cursor: applying ? 'wait' : 'pointer', opacity: applying ? .7 : 1 }}
                >
                  <IconLink /> {applying ? 'Starting application...' : 'Apply with CareerReady'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
