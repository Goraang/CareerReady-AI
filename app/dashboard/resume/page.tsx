'use client';

import { useState, useRef, useCallback } from 'react';

interface ATSResult {
  score: number;
  feedback: string[];
  strengths: string[];
  weaknesses: string[];
  keywordsFound: string[];
  keywordsMissing: string[];
}

interface ParsedData {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  experience: Array<{ company: string; role: string; duration: string; description: string }>;
  education: Array<{ institution: string; degree: string; year: string }>;
  summary: string;
  experienceYears: number;
  certifications: string[];
}

export default function ResumePage() {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ resumeId: string; parsedData: ParsedData; atsResult: ATSResult } | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'skills' | 'experience' | 'ats'>('overview');
  const fileRef = useRef<HTMLInputElement>(null);

  const uploadFile = useCallback(async (file: File) => {
    setError('');
    setUploading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('resume', file);

      const res = await fetch('/api/resume/parse', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#ffb11b';
    return '#ef4444';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 80) return 'Very Good';
    if (score >= 70) return 'Good';
    if (score >= 60) return 'Average';
    return 'Needs Work';
  };

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '32px' }}>
        <h1 className="font-outfit" style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px' }}>
          Resume Analysis
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Upload your resume to get AI-powered NLP analysis and ATS compatibility score
        </p>
      </div>

      {/* Upload Zone */}
      {!result && !uploading && (
        <div
          className={`drop-zone ${dragOver ? 'dragover' : ''} animate-scale-in`}
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,.txt"
            style={{ display: 'none' }}
            onChange={e => e.target.files?.[0] && uploadFile(e.target.files[0])}
          />
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>
            {dragOver ? 'Upload' : 'Upload'}
          </div>
          <h3 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '10px' }}>
            {dragOver ? 'Drop your resume here' : 'Upload Your Resume'}
          </h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
            Drag & drop or click to browse — PDF, DOCX, or TXT supported
          </p>
          <button className="btn-primary" onClick={e => { e.stopPropagation(); fileRef.current?.click(); }}>
            Choose File
          </button>
        </div>
      )}

      {/* Loading */}
      {uploading && (
        <div className="glass-card animate-pulse-glow" style={{ padding: '80px', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
            <div className="spinner" style={{ width: '56px', height: '56px' }} />
          </div>
          <h3 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '8px' }}>Analyzing Your Resume...</h3>
          <p style={{ color: 'var(--text-secondary)' }}>Our AI is parsing your experience, skills, and calculating your ATS score</p>
          <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '320px', margin: '24px auto 0' }}>
            {['Extracting text content...', 'Running NLP analysis...', 'Calculating ATS score...', 'Generating insights...'].map((step, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                <div className="spinner" style={{ width: '14px', height: '14px', borderWidth: '2px', flexShrink: 0 }} />
                {step}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{
          background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
          borderRadius: '12px', padding: '16px', marginBottom: '20px', color: '#f87171',
          display: 'flex', gap: '12px', alignItems: 'center',
        }}>
          <span style={{ fontSize: '20px' }}></span>
          <div>
            <div style={{ fontWeight: 600, marginBottom: '4px' }}>Upload Failed</div>
            <div style={{ fontSize: '14px' }}>{error}</div>
          </div>
          <button onClick={() => setError('')} className="btn-ghost" style={{ marginLeft: 'auto', padding: '6px 12px' }}>×</button>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="animate-fade-in">
          {/* ATS Score Hero */}
          <div className="glass-card" style={{ padding: '40px', marginBottom: '24px', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '40px', flexWrap: 'wrap' }}>
              {/* Score Circle */}
              <div style={{ position: 'relative', width: '160px', height: '160px' }}>
                <svg width="160" height="160" style={{ transform: 'rotate(-90deg)' }}>
                  <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(233,77,24,0.1)" strokeWidth="12" />
                  <circle
                    cx="80" cy="80" r="70" fill="none"
                    stroke={getScoreColor(result.atsResult.score)}
                    strokeWidth="12" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 70}`}
                    strokeDashoffset={`${2 * Math.PI * 70 * (1 - result.atsResult.score / 100)}`}
                    style={{ transition: 'stroke-dashoffset 1.5s ease' }}
                  />
                </svg>
                <div style={{
                  position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <div className="font-outfit" style={{ fontSize: '40px', fontWeight: 900, color: getScoreColor(result.atsResult.score), lineHeight: 1 }}>
                    {result.atsResult.score}
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>ATS Score</div>
                </div>
              </div>

              <div style={{ textAlign: 'left' }}>
                <div className="font-outfit" style={{ fontSize: '28px', fontWeight: 800, marginBottom: '8px' }}>
                  {getScoreLabel(result.atsResult.score)} —{' '}
                  <span style={{ color: getScoreColor(result.atsResult.score) }}>
                    {result.atsResult.score >= 70 ? 'ATS Friendly' : 'Needs Improvement'}
                  </span>
                </div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', maxWidth: '400px' }}>
                  Your resume has been analyzed. {result.atsResult.score >= 70
                    ? 'It looks ATS-compatible. Let\'s now match it with real jobs!'
                    : 'Consider the improvements below to increase your chances.'}
                </p>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button className="btn-primary" onClick={() => window.location.href = '/dashboard/jobs'}>
                     Find Matching Jobs
                  </button>
                  <button className="btn-secondary" onClick={() => { setResult(null); fileRef.current?.click(); }}>
                     Upload New
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: 'rgba(15,15,42,0.6)', borderRadius: '12px', padding: '4px' }}>
            {(['overview', 'skills', 'experience', 'ats'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  flex: 1, padding: '10px', borderRadius: '8px', border: 'none',
                  cursor: 'pointer', fontWeight: 600, fontSize: '14px', transition: 'all 0.2s',
                  background: activeTab === tab ? 'rgba(233,77,24,0.3)' : 'transparent',
                  color: activeTab === tab ? 'white' : 'var(--text-secondary)',
                  textTransform: 'capitalize',
                }}
              >
                {tab === 'ats' ? 'ATS Report' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
              <div className="glass-card" style={{ padding: '28px' }}>
                <h3 style={{ fontWeight: 700, marginBottom: '16px', fontSize: '18px' }}>Profile</h3>
                {[
                  { label: 'Name', value: result.parsedData.name },
                  { label: 'Email', value: result.parsedData.email },
                  { label: 'Phone', value: result.parsedData.phone },
                  { label: 'Experience', value: `${result.parsedData.experienceYears} years` },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', marginBottom: '12px', gap: '16px' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '13px', minWidth: '80px', paddingTop: '2px' }}>{item.label}</span>
                    <span style={{ fontSize: '14px', fontWeight: 500 }}>{item.value || 'Not found'}</span>
                  </div>
                ))}
              </div>

              <div className="glass-card" style={{ padding: '28px' }}>
                <h3 style={{ fontWeight: 700, marginBottom: '16px', fontSize: '18px' }}> Summary</h3>
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '14px' }}>
                  {result.parsedData.summary || 'No summary found in resume.'}
                </p>
              </div>

              {result.parsedData.education?.length > 0 && (
                <div className="glass-card" style={{ padding: '28px' }}>
                  <h3 style={{ fontWeight: 700, marginBottom: '16px', fontSize: '18px' }}> Education</h3>
                  {result.parsedData.education.map((edu, i) => (
                    <div key={i} style={{ marginBottom: '16px' }}>
                      <div style={{ fontWeight: 600, fontSize: '15px' }}>{edu.degree}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>{edu.institution}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{edu.year}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="glass-card" style={{ padding: '28px' }}>
              <h3 style={{ fontWeight: 700, marginBottom: '20px', fontSize: '18px' }}> Detected Skills</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {result.parsedData.skills.map(skill => (
                  <span key={skill} className="badge badge-purple" style={{ padding: '8px 16px', fontSize: '13px' }}>
                    {skill}
                  </span>
                ))}
              </div>
              {result.parsedData.certifications?.length > 0 && (
                <>
                  <h3 style={{ fontWeight: 700, marginTop: '28px', marginBottom: '16px', fontSize: '18px' }}> Certifications</h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                    {result.parsedData.certifications.map(cert => (
                      <span key={cert} className="badge badge-cyan" style={{ padding: '8px 16px', fontSize: '13px' }}>{cert}</span>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'experience' && (
            <div className="glass-card" style={{ padding: '28px' }}>
              <h3 style={{ fontWeight: 700, marginBottom: '20px', fontSize: '18px' }}> Work Experience</h3>
              {result.parsedData.experience?.map((exp, i) => (
                <div key={i} style={{ marginBottom: '24px', paddingBottom: '24px', borderBottom: i < result.parsedData.experience.length - 1 ? '1px solid var(--border)' : 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '17px' }}>{exp.role}</div>
                      <div style={{ color: 'var(--primary-light)', fontSize: '14px', marginTop: '2px' }}>{exp.company}</div>
                    </div>
                    <span className="badge badge-yellow">{exp.duration}</span>
                  </div>
                  {exp.description && (
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '10px', lineHeight: 1.6 }}>
                      {exp.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'ats' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
              <div className="glass-card" style={{ padding: '28px' }}>
                <h3 style={{ fontWeight: 700, marginBottom: '16px', fontSize: '18px', color: '#34d399' }}> Strengths</h3>
                {result.atsResult.strengths.map((s, i) => (
                  <div key={i} style={{ display: 'flex', gap: '10px', marginBottom: '10px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                    <span style={{ color: '#34d399', flexShrink: 0 }}>●</span> {s}
                  </div>
                ))}
              </div>

              <div className="glass-card" style={{ padding: '28px' }}>
                <h3 style={{ fontWeight: 700, marginBottom: '16px', fontSize: '18px', color: '#f87171' }}> Weaknesses</h3>
                {result.atsResult.weaknesses.map((w, i) => (
                  <div key={i} style={{ display: 'flex', gap: '10px', marginBottom: '10px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                    <span style={{ color: '#f87171', flexShrink: 0 }}>●</span> {w}
                  </div>
                ))}
              </div>

              <div className="glass-card" style={{ padding: '28px' }}>
                <h3 style={{ fontWeight: 700, marginBottom: '16px', fontSize: '18px' }}> Feedback & Suggestions</h3>
                {result.atsResult.feedback.map((f, i) => (
                  <div key={i} style={{ display: 'flex', gap: '10px', marginBottom: '10px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                    <span style={{ color: '#fbbf24', flexShrink: 0 }}>→</span> {f}
                  </div>
                ))}
              </div>

              <div className="glass-card" style={{ padding: '28px' }}>
                <h3 style={{ fontWeight: 700, marginBottom: '16px', fontSize: '18px' }}> Keyword Analysis</h3>
                {result.atsResult.keywordsFound?.length > 0 && (
                  <>
                    <div style={{ fontSize: '13px', color: '#34d399', fontWeight: 600, marginBottom: '8px' }}>Found Keywords</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                      {result.atsResult.keywordsFound.slice(0, 8).map(k => (
                        <span key={k} className="badge badge-green" style={{ fontSize: '11px' }}>{k}</span>
                      ))}
                    </div>
                  </>
                )}
                {result.atsResult.keywordsMissing?.length > 0 && (
                  <>
                    <div style={{ fontSize: '13px', color: '#f87171', fontWeight: 600, marginBottom: '8px' }}>Missing Keywords</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {result.atsResult.keywordsMissing.slice(0, 8).map(k => (
                        <span key={k} className="badge badge-red" style={{ fontSize: '11px' }}>{k}</span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
