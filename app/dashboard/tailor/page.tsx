'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { jsPDF } from 'jspdf';

interface TailoredResult {
  latexResume: string;
  tailoredSummary: string;
  tailoredSkills: string[];
  tailoredExperience: string[];
  keyChanges: string[];
  coverLetterDraft: string;
}

interface Resume {
  id: string;
  file_name: string;
  ats_score: number;
  parsed_data: { name?: string; email?: string; phone?: string; location?: string; linkedin?: string; portfolio?: string };
}

type PersonalInfo = { name: string; email: string; phone: string; location: string; linkedin: string; portfolio: string };

const latexToResumeLines = (latex: string) => latex
  .replace(/\\documentclass[^\n]*/g, '')
  .replace(/\\usepackage[^\n]*/g, '')
  .replace(/\\(?:begin|end)\{[^}]+\}/g, '')
  .replace(/\\section\*?\{([^}]+)\}/g, '\n## $1\n')
  .replace(/\\textbf\{([^}]+)\}/g, '$1')
  .replace(/\\href\{[^}]*\}\{([^}]+)\}/g, '$1')
  .replace(/\\item\s*/g, '• ')
  .replace(/\\hfill/g, '   ')
  .replace(/\\[a-zA-Z]+(?:\[[^\]]*\])?/g, '')
  .replace(/[{}]/g, '')
  .split('\n').map(line => line.trim()).filter(Boolean);

function TailorContent() {
  const searchParams = useSearchParams();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [jobTitle, setJobTitle] = useState(searchParams.get('jobTitle') || '');
  const [company, setCompany] = useState(searchParams.get('company') || '');
  const [jobDesc, setJobDesc] = useState(searchParams.get('jobDesc') || '');
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>({ name: '', email: '', phone: '', location: '', linkedin: '', portfolio: '' });
  const [additionalDetails, setAdditionalDetails] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TailoredResult | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'latex' | 'resume' | 'cover' | 'changes'>('latex');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/resume/parse')
      .then(r => r.json())
      .then(data => {
        setResumes(data.resumes || []);
        if (data.resumes?.length > 0) {
          const first = data.resumes[0];
          setSelectedResumeId(first.id);
          setPersonalInfo({ name: first.parsed_data?.name || '', email: first.parsed_data?.email || '', phone: first.parsed_data?.phone || '', location: first.parsed_data?.location || '', linkedin: first.parsed_data?.linkedin || '', portfolio: first.parsed_data?.portfolio || '' });
        }
      });
  }, []);

  const handleTailor = async () => {
    if (!selectedResumeId || !jobTitle || !jobDesc || !personalInfo.name || !personalInfo.email) {
      setError('Add your name, email, job title, full job description, and select a resume.');
      return;
    }
    setError('');
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch('/api/resume/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeId: selectedResumeId,
          jobId: searchParams.get('jobId') || 'custom',
          jobTitle, company, jobDescription: jobDesc, personalInfo, additionalDetails,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult({ ...data.tailored, latexResume: data.latexResume });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tailoring failed');
    } finally {
      setLoading(false);
    }
  };

  const downloadTailoredResume = () => {
    if (!result) return;
    const blob = new Blob([result.latexResume], { type: 'application/x-tex;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Tailored_Resume_${jobTitle.replace(/\s/g, '_')}.tex`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyLatex = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.latexResume);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const downloadPdf = () => {
    if (!result) return;
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const lines = latexToResumeLines(result.latexResume);
    let y = 18;
    const write = (text: string, size = 10, bold = false) => {
      pdf.setFont('helvetica', bold ? 'bold' : 'normal');
      pdf.setFontSize(size);
      const wrapped = pdf.splitTextToSize(text, 170) as string[];
      const needed = wrapped.length * (size * 0.48) + 4;
      if (y + needed > 280) { pdf.addPage(); y = 18; }
      pdf.text(wrapped, 20, y);
      y += needed;
    };
    lines.forEach(line => {
      if (line.startsWith('## ')) { y += 3; write(line.slice(3).toUpperCase(), 11, true); }
      else write(line, line === personalInfo.name ? 16 : 10, line === personalInfo.name);
    });
    pdf.save(`Tailored_Resume_${jobTitle.replace(/\s+/g, '_')}.pdf`);
  };

  const updatePersonalInfo = (field: keyof PersonalInfo, value: string) => setPersonalInfo(current => ({ ...current, [field]: value }));

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '32px' }}>
        <h1 className="font-outfit" style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px' }}>
           AI Resume Tailor
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Generate a complete, role-tailored LaTeX resume you can compile, edit, and submit
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: result ? '1fr 1.3fr' : '1fr', gap: '24px' }}>
        {/* Input Panel */}
        <div>
          <div className="glass-card" style={{ padding: '32px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '24px' }}> Job Details</h2>

            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                borderRadius: '10px', padding: '12px 16px', marginBottom: '20px',
                color: '#f87171', fontSize: '14px',
              }}>
                 {error}
              </div>
            )}

            {/* Resume Selector */}
            {resumes.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Select Resume
                </label>
                <select
                  className="input-field"
                  value={selectedResumeId}
                  onChange={e => {
                    const selected = resumes.find(resume => resume.id === e.target.value);
                    setSelectedResumeId(e.target.value);
                    if (selected) setPersonalInfo({ name: selected.parsed_data?.name || '', email: selected.parsed_data?.email || '', phone: selected.parsed_data?.phone || '', location: selected.parsed_data?.location || '', linkedin: selected.parsed_data?.linkedin || '', portfolio: selected.parsed_data?.portfolio || '' });
                  }}
                >
                  {resumes.map(r => (
                    <option key={r.id} value={r.id} style={{ background: '#0a0a1a' }}>
                      {r.file_name} (ATS: {r.ats_score}/100)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {resumes.length === 0 && (
              <div style={{
                background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)',
                borderRadius: '10px', padding: '12px 16px', marginBottom: '20px',
                color: '#fbbf24', fontSize: '14px',
              }}>
                 No resume uploaded yet. <a href="/dashboard/resume" style={{ color: '#fbbf24', fontWeight: 600 }}>Upload one first →</a>
              </div>
            )}

            <div style={{ marginBottom: '20px', padding: '16px', border: '1px solid var(--border)', borderRadius: '12px', background: 'rgba(255,90,31,.04)' }}>
              <div style={{ fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Personal information</div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>Review or complete this information before generating your resume.</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                {([['name', 'Full name *'], ['email', 'Email *'], ['phone', 'Phone'], ['location', 'City, country'], ['linkedin', 'LinkedIn URL'], ['portfolio', 'Portfolio / GitHub']] as Array<[keyof PersonalInfo, string]>).map(([field, label]) => (
                  <label key={field} style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{label}
                    <input className="input-field" value={personalInfo[field]} onChange={e => updatePersonalInfo(field, e.target.value)} style={{ marginTop: '5px', padding: '9px 10px', fontSize: '13px' }} />
                  </label>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Job Title *
              </label>
              <input className="input-field" placeholder="e.g. Senior Software Engineer" value={jobTitle} onChange={e => setJobTitle(e.target.value)} />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Company
              </label>
              <input className="input-field" placeholder="e.g. Google" value={company} onChange={e => setCompany(e.target.value)} />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Job Description *
              </label>
              <textarea
                className="input-field"
                placeholder="Paste the full job description here..."
                value={jobDesc}
                onChange={e => setJobDesc(e.target.value)}
                rows={8}
                style={{ resize: 'vertical', fontFamily: 'inherit' }}
              />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Additional verified details</label>
              <textarea className="input-field" placeholder="Add projects, achievements, certifications, tools, or exact results you want included. Only verified information will be used." value={additionalDetails} onChange={e => setAdditionalDetails(e.target.value)} rows={4} style={{ resize: 'vertical', fontFamily: 'inherit' }} />
            </div>

            <button
              className="btn-primary"
              style={{ width: '100%', padding: '15px', fontSize: '16px' }}
              onClick={handleTailor}
              disabled={loading || resumes.length === 0}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                  <span className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }} />
                  Tailoring with CareerReady AI...
                </span>
              ) : 'Generate detailed resume'}
            </button>
          </div>

          {loading && (
            <div className="glass-card animate-pulse-glow" style={{ padding: '24px', marginTop: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                CareerReady AI is generating a complete, ATS-friendly LaTeX resume for this role...
              </p>
            </div>
          )}
        </div>

        {/* Results Panel */}
        {result && (
          <div className="animate-slide-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <span className="badge badge-green">Detailed resume ready</span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn-secondary" style={{ padding: '10px 14px', fontSize: '13px' }} onClick={downloadTailoredResume}>LaTeX</button>
                <button className="btn-primary" style={{ padding: '10px 14px', fontSize: '13px' }} onClick={downloadPdf}>PDF</button>
              </div>
            </div>

            {/* Output selector */}
            <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: 'rgba(15,15,42,0.6)', borderRadius: '12px', padding: '4px' }}>
              {(['latex', 'resume'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    flex: 1, padding: '10px', borderRadius: '8px', border: 'none',
                    cursor: 'pointer', fontWeight: 600, fontSize: '13px', transition: 'all 0.2s',
                    background: activeTab === tab ? 'rgba(233,77,24,0.3)' : 'transparent',
                    color: activeTab === tab ? 'white' : 'var(--text-secondary)',
                  }}
                >
                  {tab === 'latex' ? 'LaTeX source' : 'Resume preview'}
                </button>
              ))}
            </div>

            {activeTab === 'latex' && (
              <div className="glass-card" style={{ overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', gap: '12px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '15px' }}>Compile-ready LaTeX source</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '3px' }}>Tailored to {jobTitle}{company ? ` at ${company}` : ''}; edit it in Overleaf or any LaTeX editor.</div>
                  </div>
                  <button className="btn-secondary" onClick={copyLatex} style={{ padding: '8px 14px', fontSize: '12px' }}>{copied ? 'Copied' : 'Copy LaTeX'}</button>
                </div>
                <pre style={{ margin: 0, padding: '20px', maxHeight: '560px', overflow: 'auto', background: '#120e0c', color: '#ffd8c5', fontFamily: "'SFMono-Regular', Consolas, monospace", fontSize: '12px', lineHeight: 1.65, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  <code>{result.latexResume}</code>
                </pre>
              </div>
            )}

            {activeTab === 'resume' && (
              <div className="glass-card" style={{ padding: '28px' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>This is the content that will be exported in the PDF. The LaTeX source remains available for final edits.</div>
                {latexToResumeLines(result.latexResume).map((line, index) => line.startsWith('## ') ? <h3 key={index} style={{ fontSize: '14px', letterSpacing: '.06em', color: 'var(--primary)', margin: '20px 0 8px' }}>{line.slice(3).toUpperCase()}</h3> : <p key={index} style={{ color: 'var(--text-secondary)', lineHeight: 1.65, fontSize: line === personalInfo.name ? '22px' : '13px', fontWeight: line === personalInfo.name ? 800 : 400, marginBottom: '5px' }}>{line}</p>)}
              </div>
            )}

            {activeTab === 'cover' && (
              <div className="glass-card" style={{ padding: '28px' }}>
                <div style={{
                  color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.8,
                  whiteSpace: 'pre-wrap',
                }}>
                  {result.coverLetterDraft}
                </div>
              </div>
            )}

            {activeTab === 'changes' && (
              <div className="glass-card" style={{ padding: '28px' }}>
                <h3 style={{ fontWeight: 700, marginBottom: '16px', fontSize: '16px' }}>Changes Made by AI</h3>
                {result.keyChanges.map((change, i) => (
                  <div key={i} style={{
                    display: 'flex', gap: '12px', marginBottom: '12px',
                    padding: '14px', borderRadius: '10px',
                    background: 'rgba(233,77,24,0.05)', border: '1px solid rgba(233,77,24,0.15)',
                  }}>
                    <span style={{ color: 'var(--primary-light)', fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{change}</span>
                  </div>
                ))}
              </div>
            )}

            <div style={{ marginTop: '16px' }}>
              <button
                className="btn-secondary"
                style={{ width: '100%' }}
                onClick={() => {
                  const params = new URLSearchParams({ jobTitle, company, jobDesc });
                  window.location.href = `/dashboard/interview?${params}`;
                }}
              >
                 Now Practice Interview for This Role
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TailorPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', padding: '80px' }}><div className="spinner" /></div>}>
      <TailorContent />
    </Suspense>
  );
}
