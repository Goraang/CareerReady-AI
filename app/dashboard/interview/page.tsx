'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

interface Question {
  id: string;
  question: string;
  type: string;
  difficulty: string;
  expectedKeyPoints: string[];
}

interface Evaluation {
  score: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  sampleAnswer: string;
}

interface DeliverySnapshot { wordsPerMinute: number; energy: number; motion: number; }

type Phase = 'setup' | 'generating' | 'interview' | 'evaluating' | 'complete';

function InterviewContent() {
  const searchParams = useSearchParams();
  const [phase, setPhase] = useState<Phase>('setup');
  const [jobTitle, setJobTitle] = useState(searchParams.get('jobTitle') || '');
  const [company, setCompany] = useState(searchParams.get('company') || '');
  const [jobDesc, setJobDesc] = useState(searchParams.get('jobDesc') || '');
  const [sessionId, setSessionId] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [currentEval, setCurrentEval] = useState<Evaluation | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [showSample, setShowSample] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [mediaMessage, setMediaMessage] = useState('Camera and microphone are off. Turn them on when you are ready.');
  const [audioLevel, setAudioLevel] = useState(0);
  const [motionLevel, setMotionLevel] = useState(0);
  const [delivery, setDelivery] = useState<DeliverySnapshot | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef('');
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationRef = useRef<number | null>(null);
  const motionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const previousFrameRef = useRef<Uint8ClampedArray | null>(null);
  const answerStartedAt = useRef<number>(0);

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) {
      setError('Spoken coaching is not supported in this browser. Use Chrome, Edge, or Safari with audio enabled.');
      return;
    }
    const engine = window.speechSynthesis;
    engine.cancel();
    engine.resume();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.98;
    utterance.pitch = 1;
    utterance.volume = 1;
    const voices = engine.getVoices();
    utterance.voice = voices.find(voice => voice.lang.toLowerCase().startsWith('en') && /Samantha|Google US English|Microsoft/i.test(voice.name)) || voices.find(voice => voice.lang.toLowerCase().startsWith('en')) || null;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => { setIsSpeaking(false); setError('Unable to play spoken coaching. Check that your device audio is on, then use “Play interviewer question” to retry.'); };
    engine.speak(utterance);
  };

  const stopSignals = () => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (motionTimerRef.current) clearInterval(motionTimerRef.current);
    audioContextRef.current?.close().catch(() => undefined);
    animationRef.current = null; motionTimerRef.current = null; analyserRef.current = null; audioContextRef.current = null;
    previousFrameRef.current = null; setAudioLevel(0); setMotionLevel(0);
  };

  const stopMedia = () => {
    stopSignals();
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setMediaReady(false);
    setCameraEnabled(false);
    setMediaMessage('Camera and microphone are off. Turn them on when you are ready.');
  };

  const speakQuestion = () => {
    if (!('speechSynthesis' in window) || !questions[currentQ]) {
      setError('Text-to-speech is not available in this browser.');
      return;
    }
    speak(questions[currentQ].question);
  };

  const enableMedia = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera and microphone access requires a secure, modern browser.');
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setMediaReady(true);
      setCameraEnabled(true);
      setMediaMessage('Camera and microphone are on. Your video stays on this device.');
      const browserWindow = window as typeof window & { webkitAudioContext?: typeof AudioContext };
      const AudioContextClass = browserWindow.AudioContext || browserWindow.webkitAudioContext;
      if (AudioContextClass) {
        const context = new AudioContextClass();
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        context.createMediaStreamSource(stream).connect(analyser);
        audioContextRef.current = context; analyserRef.current = analyser;
        const samples = new Uint8Array(analyser.frequencyBinCount);
        const measureAudio = () => {
          analyser.getByteFrequencyData(samples);
          setAudioLevel(Math.round(samples.reduce((sum, value) => sum + value, 0) / samples.length));
          animationRef.current = requestAnimationFrame(measureAudio);
        };
        measureAudio();
      }
      const canvas = document.createElement('canvas'); canvas.width = 32; canvas.height = 24;
      const context2d = canvas.getContext('2d', { willReadFrequently: true });
      motionTimerRef.current = setInterval(() => {
        if (!videoRef.current || !context2d) return;
        context2d.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const pixels = context2d.getImageData(0, 0, canvas.width, canvas.height).data;
        const previous = previousFrameRef.current;
        if (previous) {
          let difference = 0;
          for (let i = 0; i < pixels.length; i += 16) difference += Math.abs(pixels[i] - previous[i]);
          setMotionLevel(Math.min(100, Math.round(difference / (pixels.length / 16))));
        }
        previousFrameRef.current = new Uint8ClampedArray(pixels);
      }, 1000);
      return true;
    } catch (err) {
      setError(err instanceof Error ? `Could not access your camera or microphone: ${err.message}` : 'Could not access your camera or microphone.');
      setMediaMessage('Allow access in your browser, then try again.');
      return false;
    }
  };

  useEffect(() => () => {
    stopSignals();
    streamRef.current?.getTracks().forEach(track => track.stop());
    window.speechSynthesis?.cancel();
  }, []);

  const startInterview = async () => {
    setError('');
    setPhase('generating');

    try {
      const res = await fetch('/api/interview/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobTitle, company, jobDescription: jobDesc }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSessionId(data.sessionId);
      setQuestions(data.questions);
      setPhase('interview');
      window.setTimeout(() => speak(data.questions[0]?.question || ''), 250);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate questions');
      setPhase('setup');
    }
  };

  const startRecording = async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    if (!win.webkitSpeechRecognition && !win.SpeechRecognition) {
      setError('Voice recognition not supported in your browser. Please type your answer below.');
      return;
    }

    if (!mediaReady && !(await enableMedia())) return;

    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    transcriptRef.current = transcript;
    answerStartedAt.current = Date.now();
    setDelivery(null);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      let interim = '';
      let final = transcriptRef.current;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript + ' ';
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      transcriptRef.current = final;
      setTranscript(final + interim);
    };

    recognition.onerror = () => {
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    setIsRecording(false);
    const seconds = Math.max(1, (Date.now() - answerStartedAt.current) / 1000);
    setDelivery({ wordsPerMinute: Math.round((transcriptRef.current.trim().split(/\s+/).filter(Boolean).length / seconds) * 60), energy: audioLevel, motion: motionLevel });
  };

  const submitAnswer = async () => {
    if (!transcript.trim()) {
      setError('Please provide an answer before submitting');
      return;
    }

    setError('');
    setPhase('evaluating');
    const q = questions[currentQ];
    const seconds = Math.max(1, (Date.now() - answerStartedAt.current) / 1000);
    const currentDelivery = delivery || { wordsPerMinute: Math.round((transcript.trim().split(/\s+/).filter(Boolean).length / seconds) * 60), energy: audioLevel, motion: motionLevel };

    try {
      const res = await fetch('/api/interview/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          questionId: q.id,
          question: q.question,
          answer: transcript,
          expectedKeyPoints: q.expectedKeyPoints,
          jobTitle,
          delivery: currentDelivery,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const newEvals = [...evaluations, data.evaluation];
      const newAnswers = [...answers, transcript];
      setEvaluations(newEvals);
      setAnswers(newAnswers);
      setCurrentEval(data.evaluation);
      setDelivery(currentDelivery);
      speak(`Here is your feedback. ${data.evaluation.feedback}`);
      setShowSample(false);
      setPhase('interview');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation failed');
      setPhase('interview');
    }
  };

  const nextQuestion = () => {
    if (currentQ < questions.length - 1) {
      window.speechSynthesis?.cancel();
      setCurrentQ(currentQ + 1);
      setTranscript('');
      transcriptRef.current = '';
      setCurrentEval(null);
      setShowSample(false);
      window.setTimeout(() => speak(questions[currentQ + 1].question), 250);
    } else {
      stopMedia();
      setPhase('complete');
    }
  };

  const generateReport = () => {
    const params = new URLSearchParams({ sessionId });
    window.location.href = `/dashboard/report?${params}`;
  };

  const getScoreColor = (score: number) => {
    if (score >= 8) return '#10b981';
    if (score >= 6) return '#ffb11b';
    return '#ef4444';
  };

  const difficultyColor: Record<string, string> = {
    easy: '#10b981', medium: '#ffb11b', hard: '#ef4444',
  };

  const typeIcon: Record<string, string> = {
    behavioral: '', technical: '', situational: '', motivational: '',
  };

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '32px' }}>
        <h1 className="font-outfit" style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px' }}>
           Voice Interview Practice
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          AI-generated questions, voice answers, instant scoring and coaching
        </p>
      </div>

      {/* Setup Phase */}
      {phase === 'setup' && (
        <div style={{ maxWidth: '600px' }}>
          <div className="glass-card" style={{ padding: '36px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '24px' }}> Configure Your Interview</h2>

            {error && (
              <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', padding: '12px 16px', marginBottom: '20px', color: '#f87171', fontSize: '14px' }}>
                 {error}
              </div>
            )}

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

            <div style={{ marginBottom: '28px' }}>
              <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Job Description (optional)
              </label>
              <textarea
                className="input-field"
                placeholder="Paste job description for more targeted questions..."
                value={jobDesc}
                onChange={e => setJobDesc(e.target.value)}
                rows={4}
                style={{ resize: 'vertical', fontFamily: 'inherit' }}
              />
            </div>

            <button
              className="btn-primary"
              style={{ width: '100%', padding: '15px', fontSize: '16px' }}
              onClick={startInterview}
              disabled={!jobTitle}
            >
               Generate Interview Questions
            </button>

            <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {['8 AI-generated questions tailored to your role', 'Mix of behavioral, technical, and situational', 'Voice recognition powered by Web Speech API', 'Instant AI scoring and sample answers'].map(f => (
                <div key={f} style={{ display: 'flex', gap: '10px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                  <span style={{ color: 'var(--primary-light)' }}></span> {f}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Generating */}
      {phase === 'generating' && (
        <div className="glass-card animate-pulse-glow" style={{ padding: '80px', textAlign: 'center', maxWidth: '500px' }}>
          <div style={{ fontSize: '56px', marginBottom: '20px' }}></div>
          <div className="spinner" style={{ margin: '0 auto 24px' }} />
          <h3 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '8px' }}>Generating Questions...</h3>
          <p style={{ color: 'var(--text-secondary)' }}>
            CareerReady AI is crafting {questions.length || 8} personalized interview questions for <strong>{jobTitle}</strong>
          </p>
        </div>
      )}

      {/* Interview Phase */}
      {phase === 'interview' && questions.length > 0 && (
        <div style={{ maxWidth: '1060px' }}>
          {/* Progress */}
          <div style={{ marginBottom: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                Question {Math.min(currentQ + 1, questions.length)} of {questions.length}
              </span>
              <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                {evaluations.length} answered
              </span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${(evaluations.length / questions.length) * 100}%` }} />
            </div>
          </div>

          <div className="interview-stage" style={{ marginBottom: '20px' }}>
            <div className="interviewer-panel">
              <div className="interviewer-avatar">AI</div>
              <div>
                <div className="eyebrow">Live practice room</div>
                <h2 className="interviewer-name">CareerReady Interviewer</h2>
                <p>Ask your response out loud, then submit it for immediate coaching.</p>
              </div>
              <span className="live-badge"><span /> {isSpeaking ? 'Speaking' : isRecording ? 'Listening' : 'Ready'}</span>
            </div>
            <div className="camera-preview" aria-label="Your camera preview">
              <video ref={videoRef} autoPlay muted playsInline style={{ display: cameraEnabled ? 'block' : 'none' }} />
              {!cameraEnabled && <div className="camera-empty"><span>◉</span><strong>Camera preview</strong><small>Enable your interview devices to begin.</small></div>}
              <div className="camera-caption"><span className={mediaReady ? 'status-dot active' : 'status-dot'} /> You · {mediaReady ? 'Devices on' : 'Devices off'}</div>
              {mediaReady && <div style={{ position: 'absolute', top: '10px', right: '10px', display: 'flex', gap: '6px' }}><span className="badge" style={{ background: 'rgba(10,9,8,.72)', color: '#ffdfc9' }}>Voice {audioLevel > 18 ? 'active' : 'quiet'}</span><span className="badge" style={{ background: 'rgba(10,9,8,.72)', color: '#ffdfc9' }}>Presence {motionLevel > 12 ? 'active' : 'steady'}</span></div>}
            </div>
          </div>

          {/* Question Card */}
          <div className="glass-card" style={{ padding: '36px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <span className="badge badge-purple">{typeIcon[questions[currentQ].type]} {questions[currentQ].type}</span>
              <span className="badge" style={{
                background: `${difficultyColor[questions[currentQ].difficulty]}20`,
                color: difficultyColor[questions[currentQ].difficulty],
                border: `1px solid ${difficultyColor[questions[currentQ].difficulty]}40`,
              }}>
                {questions[currentQ].difficulty}
              </span>
            </div>

            <h2 style={{ fontSize: '22px', fontWeight: 700, lineHeight: 1.4, marginBottom: '24px' }}>
              {questions[currentQ].question}
            </h2>

            <button className="btn-secondary" type="button" onClick={speakQuestion} style={{ marginTop: '-10px', marginBottom: '22px', padding: '8px 13px', fontSize: '12px' }}>
              {isSpeaking ? 'Speaking… click to replay' : 'Play interviewer question'}
            </button>

            {/* Key points hint */}
            <div style={{ background: 'rgba(233,77,24,0.05)', border: '1px solid rgba(233,77,24,0.15)', borderRadius: '10px', padding: '14px', marginBottom: '24px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '8px' }}> KEY POINTS TO COVER</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {questions[currentQ].expectedKeyPoints.map(kp => (
                  <span key={kp} className="badge badge-cyan" style={{ fontSize: '11px' }}>{kp}</span>
                ))}
              </div>
            </div>

            {/* Voice Controls */}
            {!currentEval && (
              <>
                <div className="device-notice" style={{ marginBottom: '16px' }}>
                  <span className={mediaReady ? 'status-dot active' : 'status-dot'} />
                  <span>{mediaMessage}</span>
                  <button className="btn-ghost" type="button" onClick={mediaReady ? stopMedia : enableMedia}>{mediaReady ? 'Turn off' : 'Enable devices'}</button>
                </div>
                <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                  {!isRecording ? (
                    <button
                      className="btn-primary"
                      style={{ flex: 1, padding: '14px' }}
                      onClick={startRecording}
                    >
                      Start answering
                    </button>
                  ) : (
                    <button
                      style={{
                        flex: 1, padding: '14px', borderRadius: '12px',
                        background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)',
                        color: '#f87171', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                      }}
                      onClick={stopRecording}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                        <div className="recording-pulse" />
                        Stop answering
                      </div>
                    </button>
                  )}
                </div>

                {isRecording && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
                    <div className="waveform">
                      {[10, 22, 15, 30, 18, 25, 12].map((height, i) => (
                        <div key={i} className="waveform-bar" style={{ height: `${height}px` }} />
                      ))}
                    </div>
                  </div>
                )}

                {delivery && !isRecording && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                    <span className="badge badge-cyan">Pace {delivery.wordsPerMinute || 0} wpm</span>
                    <span className="badge badge-cyan">Voice {delivery.energy > 18 ? 'engaged' : 'soft'}</span>
                    <span className="badge badge-cyan">Presence {delivery.motion > 12 ? 'active' : 'steady'}</span>
                  </div>
                )}

                {/* Transcript / Text Input */}
                <div style={{ marginBottom: '16px' }}>
                  <textarea
                    className="input-field"
                    placeholder="Your answer will appear here as you speak, or type directly..."
                    value={transcript}
                    onChange={e => {
                      setTranscript(e.target.value);
                      transcriptRef.current = e.target.value;
                    }}
                    rows={5}
                    style={{ resize: 'vertical', fontFamily: 'inherit' }}
                  />
                </div>

                {error && <div style={{ color: '#f87171', fontSize: '13px', marginBottom: '12px' }}> {error}</div>}

                <button
                  className="btn-primary"
                  style={{ width: '100%' }}
                  onClick={submitAnswer}
                  disabled={!transcript.trim()}
                >
                  Submit Answer →
                </button>
              </>
            )}

            {/* Evaluation Result */}
            {currentEval && (
              <div className="animate-fade-in">
                {/* Score */}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '20px',
                  background: 'rgba(15,15,42,0.5)', borderRadius: '12px',
                  padding: '20px', marginBottom: '20px',
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <div className="font-outfit" style={{ fontSize: '48px', fontWeight: 900, color: getScoreColor(currentEval.score), lineHeight: 1 }}>
                      {currentEval.score}
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>/ 10</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '16px', marginBottom: '6px' }}>
                      {currentEval.score >= 8 ? ' Excellent Answer!' : currentEval.score >= 6 ? ' Good Answer' : ' Needs Improvement'}
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{currentEval.feedback}</p>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '10px', padding: '16px' }}>
                    <div style={{ color: '#34d399', fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}> STRENGTHS</div>
                    {currentEval.strengths.map((s, i) => (
                      <div key={i} style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>• {s}</div>
                    ))}
                  </div>
                  <div style={{ background: 'rgba(245,158,11,0.05)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '10px', padding: '16px' }}>
                    <div style={{ color: '#fbbf24', fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}> IMPROVE</div>
                    {currentEval.improvements.map((s, i) => (
                      <div key={i} style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>• {s}</div>
                    ))}
                  </div>
                </div>

                {showSample ? (
                  <div style={{ background: 'rgba(233,77,24,0.05)', border: '1px solid rgba(233,77,24,0.2)', borderRadius: '10px', padding: '16px', marginBottom: '16px' }}>
                    <div style={{ color: 'var(--primary-light)', fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}> SAMPLE ANSWER</div>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>{currentEval.sampleAnswer}</p>
                  </div>
                ) : (
                  <button className="btn-ghost" style={{ fontSize: '13px', marginBottom: '16px' }} onClick={() => setShowSample(true)}>
                    ️ Show Sample Answer
                  </button>
                )}

                <button className="btn-primary" style={{ width: '100%' }} onClick={nextQuestion}>
                  {currentQ < questions.length - 1 ? 'Next Question →' : ' Finish Interview'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Evaluating */}
      {phase === 'evaluating' && (
        <div className="glass-card animate-pulse-glow" style={{ padding: '60px', textAlign: 'center', maxWidth: '500px' }}>
          <div className="spinner" style={{ margin: '0 auto 24px' }} />
          <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>Evaluating Your Answer...</h3>
          <p style={{ color: 'var(--text-secondary)' }}>CareerReady AI is analyzing your response and preparing feedback</p>
        </div>
      )}

      {/* Complete */}
      {phase === 'complete' && (
        <div className="glass-card" style={{ padding: '56px', textAlign: 'center', maxWidth: '600px' }}>
          <div style={{ fontSize: '80px', marginBottom: '20px' }}></div>
          <h2 className="font-outfit" style={{ fontSize: '32px', fontWeight: 800, marginBottom: '12px' }}>
            Interview Complete!
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
            You answered {evaluations.length} questions. Average score:{' '}
            <strong style={{ color: getScoreColor(evaluations.reduce((s, e) => s + e.score, 0) / evaluations.length) }}>
              {(evaluations.reduce((s, e) => s + e.score, 0) / evaluations.length).toFixed(1)}/10
            </strong>
          </p>

          <div style={{ display: 'flex', flex: 'wrap', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
              {evaluations.map((e, i) => (
                <div key={i} style={{ textAlign: 'center' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginBottom: '4px' }}>Q{i + 1}</div>
                  <div className="font-outfit" style={{ fontSize: '22px', fontWeight: 800, color: getScoreColor(e.score) }}>{e.score}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '32px', flexWrap: 'wrap' }}>
            <button className="btn-primary" style={{ padding: '14px 32px' }} onClick={generateReport}>
               Get Full Readiness Report
            </button>
            <button className="btn-secondary" onClick={() => { setPhase('setup'); setEvaluations([]); setAnswers([]); setCurrentQ(0); setTranscript(''); setCurrentEval(null); }}>
               Practice Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function InterviewPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', padding: '80px' }}><div className="spinner" /></div>}>
      <InterviewContent />
    </Suspense>
  );
}
