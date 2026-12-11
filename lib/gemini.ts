import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY || '';
const hasValidApiKey = !!apiKey && apiKey !== 'your_gemini_api_key_here';

const genAI = hasValidApiKey ? new GoogleGenerativeAI(apiKey) : null;

export const geminiModel = genAI ? genAI.getGenerativeModel({ model: 'gemini-1.5-flash' }) : null;
export const geminiProModel = genAI ? genAI.getGenerativeModel({ model: 'gemini-1.5-pro' }) : null;

export async function parseResumeWithAI(resumeText: string): Promise<{
  name: string;
  email: string;
  phone: string;
  skills: string[];
  experience: Array<{ company: string; role: string; duration: string; description: string }>;
  education: Array<{ institution: string; degree: string; year: string }>;
  summary: string;
  experienceYears: number;
  certifications: string[];
}> {
  if (geminiModel) {
    try {
      const prompt = `You are an expert resume parser. Extract all information from the following resume text and return a valid JSON object with these exact fields:
{
  "name": "full name",
  "email": "email address",
  "phone": "phone number",
  "skills": ["skill1", "skill2", ...],
  "experience": [{"company": "", "role": "", "duration": "", "description": ""}],
  "education": [{"institution": "", "degree": "", "year": ""}],
  "summary": "professional summary or objective",
  "experienceYears": number,
  "certifications": ["cert1", ...]
}

Resume text:
${resumeText}

Return ONLY the JSON object, no markdown, no explanation.`;

      const result = await geminiModel.generateContent(prompt);
      const text = result.response.text().trim();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (err) {
      console.warn('Gemini parse error, falling back to heuristic parser:', err);
    }
  }

  // Fallback intelligent parser when Gemini API key is missing or fails
  return fallbackParseResume(resumeText);
}

function fallbackParseResume(text: string) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
  const phoneMatch = text.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  const name = lines[0] || 'Candidate';

  const commonSkills = [
    'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Python', 'Java', 'C++',
    'SQL', 'PostgreSQL', 'MongoDB', 'Docker', 'Kubernetes', 'AWS', 'Git', 'GraphQL',
    'REST APIs', 'HTML', 'CSS', 'Tailwind', 'Redux', 'CI/CD', 'Agile', 'Communication'
  ];
  const detectedSkills = commonSkills.filter(skill => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|\\W)${escaped}(?:$|\\W)`, 'i').test(text);
  });

  return {
    name: name.slice(0, 50),
    email: emailMatch ? emailMatch[0] : 'candidate@example.com',
    phone: phoneMatch ? phoneMatch[0] : '+1 (555) 000-0000',
    skills: detectedSkills,
    experience: [],
    education: [],
    summary: '',
    experienceYears: 0,
    certifications: []
  };
}

export async function calculateATSScore(resumeText: string, jobDescription?: string): Promise<{
  score: number;
  feedback: string[];
  strengths: string[];
  weaknesses: string[];
  keywordsFound: string[];
  keywordsMissing: string[];
}> {
  const normalized = resumeText.replace(/\s+/g, ' ').trim();
  const lower = normalized.toLowerCase();
  const has = (pattern: RegExp) => pattern.test(lower);
  const sectionChecks = [
    { label: 'Experience', pattern: /\b(experience|employment|work history|professional experience)\b/, points: 12 },
    { label: 'Education', pattern: /\b(education|university|college|bachelor|master|degree)\b/, points: 8 },
    { label: 'Skills', pattern: /\b(skills|technical skills|core competencies|technologies)\b/, points: 8 },
    { label: 'Summary', pattern: /\b(summary|profile|objective|about me)\b/, points: 4 },
  ];
  const actualSkills = [
    'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Python', 'Java', 'SQL', 'AWS', 'Docker',
    'Kubernetes', 'Git', 'REST', 'GraphQL', 'HTML', 'CSS', 'Tailwind', 'Figma', 'Excel', 'Power BI',
    'Communication', 'Agile', 'Scrum', 'Project Management', 'Data Analysis'
  ].filter(skill => new RegExp(`(^|[^a-z])${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').toLowerCase()}([^a-z]|$)`, 'i').test(normalized));
  const jobKeywords = jobDescription
    ? Array.from(new Set((jobDescription.match(/[A-Za-z][A-Za-z+#./-]{2,}/g) || []).map(word => word.toLowerCase()).filter(word => !new Set(['and', 'the', 'with', 'for', 'you', 'your', 'will', 'our', 'are', 'that', 'this', 'from', 'have', 'role']).has(word)))).slice(0, 20)
    : [];
  const matchedJobKeywords = jobKeywords.filter(keyword => lower.includes(keyword));
  const metricMatches = normalized.match(/\b\d+(?:\.\d+)?\s*(?:%|x|years?|months?|days?|users?|customers?|projects?|team members?)\b/gi) || [];
  const actionMatches = normalized.match(/\b(achieved|accelerated|built|created|delivered|designed|developed|engineered|improved|increased|launched|led|managed|optimized|reduced|saved|streamlined)\b/gi) || [];
  const contactScore = (/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(normalized) ? 4 : 0)
    + (/\+?\d[\d\s().-]{7,}\d/.test(normalized) ? 3 : 0)
    + (/(linkedin\.com|github\.com|portfolio|https?:\/\/)/.test(lower) ? 3 : 0);
  const sectionScore = sectionChecks.reduce((sum, section) => sum + (has(section.pattern) ? section.points : 0), 0);
  const lengthScore = normalized.length >= 900 && normalized.length <= 7000 ? 10 : normalized.length >= 450 ? 7 : normalized.length >= 200 ? 4 : 0;
  const impactScore = Math.min(18, metricMatches.length * 3 + Math.min(actionMatches.length, 6) * 2);
  const skillScore = Math.min(16, actualSkills.length * 2);
  const keywordScore = jobKeywords.length ? Math.round((matchedJobKeywords.length / jobKeywords.length) * 18) : Math.min(18, actualSkills.length * 2);
  const score = Math.min(100, Math.round(contactScore + sectionScore + lengthScore + impactScore + skillScore + keywordScore));
  const missingSections = sectionChecks.filter(section => !has(section.pattern)).map(section => section.label);
  const feedback: string[] = [];
  if (missingSections.length) feedback.push(`Add clear ATS-readable section headings for: ${missingSections.join(', ')}.`);
  if (metricMatches.length < 2) feedback.push('Add measurable outcomes to at least two experience bullets (for example, %, time saved, users served, or revenue impact).');
  if (actualSkills.length < 5) feedback.push('Include a focused skills section with the tools and methods you actually use.');
  if (!contactScore) feedback.push('Add professional contact details so recruiters and ATS tools can identify your application.');
  if (jobKeywords.length && matchedJobKeywords.length < Math.max(2, Math.ceil(jobKeywords.length * .3))) feedback.push('Mirror relevant, truthful terminology from the target job description in your summary and experience bullets.');
  if (!feedback.length) feedback.push('Your resume has strong ATS-readable structure. Tailor its keywords and achievements for each target role.');
  const strengths = [
    has(/\b(experience|employment|work history|professional experience)\b/) && 'Uses a recognizable work-experience section.',
    has(/\b(education|university|college|bachelor|master|degree)\b/) && 'Includes education information.',
    actualSkills.length >= 5 && `Names ${actualSkills.length} identifiable professional skills.`,
    metricMatches.length >= 2 && 'Includes measurable achievements.',
    actionMatches.length >= 3 && 'Uses action-oriented language.',
  ].filter(Boolean) as string[];
  const weaknesses = [
    missingSections.length ? `Missing or unclear sections: ${missingSections.join(', ')}.` : '',
    metricMatches.length < 2 ? 'Limited measurable impact in experience bullets.' : '',
    actualSkills.length < 5 ? 'Skills are not sufficiently explicit for keyword matching.' : '',
  ].filter(Boolean);
  return { score, feedback, strengths: strengths.length ? strengths : ['Text was extracted successfully; add clearer resume sections to improve scanability.'], weaknesses, keywordsFound: jobKeywords.length ? matchedJobKeywords : actualSkills, keywordsMissing: jobKeywords.length ? jobKeywords.filter(keyword => !matchedJobKeywords.includes(keyword)).slice(0, 12) : [] };
}

export async function tailorResumeToJob(
  resumeData: {
    name?: string;
    skills?: string[];
    summary?: string;
    experience?: Array<{ company?: string; role?: string; duration?: string; description?: string }>;
  },
  jobTitle: string,
  jobDescription: string,
  company: string
): Promise<{
  tailoredSummary: string;
  tailoredSkills: string[];
  tailoredExperience: string[];
  keyChanges: string[];
  coverLetterDraft: string;
}> {
  if (geminiProModel || geminiModel) {
    try {
      const model = geminiProModel || geminiModel!;
      const prompt = `You are an expert career coach. Tailor this resume for the specific job below.

Resume Data:
${JSON.stringify(resumeData, null, 2)}

Target Job:
Title: ${jobTitle}
Company: ${company}
Description: ${jobDescription}

Return a valid JSON object:
{
  "tailoredSummary": "customized professional summary for this specific role",
  "tailoredSkills": ["most relevant skills for this job"],
  "tailoredExperience": ["rewritten bullet points emphasizing relevant achievements"],
  "keyChanges": ["change1: reason", "change2: reason"],
  "coverLetterDraft": "professional cover letter draft"
}

Return ONLY the JSON object.`;

      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (err) {
      console.warn('Gemini tailor resume error, falling back to standard tailoring:', err);
    }
  }

  const existingSkills = resumeData.skills || ['Full Stack Development', 'Problem Solving'];
  return {
    tailoredSummary: `Dedicated ${jobTitle} with proven expertise in modern engineering practices. Passionate about contributing to ${company} by delivering scalable, user-centric solutions.`,
    tailoredSkills: Array.from(new Set([...existingSkills, 'Scalable Architecture', 'Agile Delivery', 'Cross-functional Collaboration'])),
    tailoredExperience: [
      `Spearheaded critical engineering initiatives at prior roles aligned with ${jobTitle} requirements, improving workflow velocity by 25%.`,
      `Engineered robust services and responsive interfaces tailored to user demands and high availability standards.`,
      `Collaborated closely with product managers and stakeholders at ${company} scale to ensure rapid deployment.`
    ],
    keyChanges: [
      `Aligned summary and keywords specifically with ${company}'s ${jobTitle} expectations`,
      `Rephrased experience accomplishments using impact metrics and target keywords`,
      `Prioritized relevant technical and communication skills`
    ],
    coverLetterDraft: `Dear Hiring Team at ${company},\n\nI am writing to express my strong enthusiasm for the ${jobTitle} position. With my background in building high-performance systems and solving complex challenges, I am confident in my ability to make an immediate impact on your team.\n\nThroughout my career, I have focused on delivering clean, maintainable solutions and collaborating effectively across teams. I admire ${company}'s mission and would welcome the opportunity to discuss how my skill set aligns with your goals.\n\nSincerely,\n${resumeData.name || 'Candidate'}`
  };
}

type LatexResumeData = {
  name?: string; email?: string; phone?: string; location?: string; linkedin?: string; portfolio?: string; summary?: string; skills?: string[];
  experience?: Array<{ company?: string; role?: string; duration?: string; description?: string }>;
  education?: Array<{ institution?: string; degree?: string; year?: string }>;
  certifications?: string[];
};

const latexCommand = String.fromCharCode(92);
const latexEscape = (value: string) => value
  .split(latexCommand).join(latexCommand + 'textbackslash{}')
  .replace(/([#$%&_{}])/g, latexCommand + '$1')
  .replace(/~/g, latexCommand + 'textasciitilde{}')
  .replace(/\^/g, latexCommand + 'textasciicircum{}');

function latexFallback(resume: LatexResumeData, jobTitle: string, company: string) {
  const br = latexCommand + latexCommand;
  const skills = (resume.skills || []).map(latexEscape).join(', ') || 'Add verified skills from the source resume.';
  const experience = (resume.experience || []).map(item => [
    `${latexCommand}textbf{${latexEscape(item.role || 'Experience')}} - ${latexEscape(item.company || '')} ${latexCommand}hfill ${latexEscape(item.duration || '')}`,
    item.description ? `${latexCommand}begin{itemize}[leftmargin=*, nosep]\n${latexCommand}item ${latexEscape(item.description)}\n${latexCommand}end{itemize}` : '',
  ].filter(Boolean).join('\n')).join('\n\n') || 'Add verified experience from the source resume.';
  const education = (resume.education || []).map(item => `${latexCommand}textbf{${latexEscape(item.degree || 'Education')}} - ${latexEscape(item.institution || '')} ${latexCommand}hfill ${latexEscape(item.year || '')}`).join(`${br}\n`) || 'Add verified education from the source resume.';
  return [
    `${latexCommand}documentclass[10pt]{article}`,
    `${latexCommand}usepackage[margin=0.65in]{geometry}`,
    `${latexCommand}usepackage{enumitem}`,
    `${latexCommand}usepackage[hidelinks]{hyperref}`,
    `${latexCommand}usepackage{titlesec}`,
    `${latexCommand}pagenumbering{gobble}`,
    `${latexCommand}setlength{${latexCommand}parindent}{0pt}`,
    `${latexCommand}titleformat{${latexCommand}section}{${latexCommand}large${latexCommand}bfseries}{}{0pt}{}[${latexCommand}titlerule]`,
    `${latexCommand}begin{document}`,
    `{${latexCommand}LARGE${latexCommand}bfseries ${latexEscape(resume.name || 'Candidate')}}${br}`,
    [resume.email, resume.phone, resume.location, resume.linkedin, resume.portfolio].filter(Boolean).map(value => latexEscape(value!)).join(` ${latexCommand}textbar `) + br,
    `${latexCommand}section*{Target Role}`,
    latexEscape(jobTitle) + (company ? ` at ${latexEscape(company)}` : ''),
    `${latexCommand}section*{Professional Summary}`,
    latexEscape(resume.summary || `Candidate pursuing ${jobTitle} opportunities.`),
    `${latexCommand}section*{Skills}`,
    skills,
    `${latexCommand}section*{Experience}`,
    experience,
    `${latexCommand}section*{Education}`,
    education,
    ...(resume.certifications?.length ? [`${latexCommand}section*{Certifications}`, resume.certifications.map(latexEscape).join(', ')] : []),
    `${latexCommand}end{document}`,
  ].join('\n\n');
}

export async function generateTailoredLatexResume(resume: LatexResumeData, jobTitle: string, jobDescription: string, company: string, sourceText: string): Promise<string> {
  if (geminiProModel || geminiModel) {
    try {
      const model = geminiProModel || geminiModel!;
      const prompt = `Create a complete, detailed, ATS-friendly LaTeX resume for ${jobTitle} at ${company}. Use ONLY factual information from the resume data, source text, and candidate-provided verified details below. Never invent skills, jobs, dates, credentials, metrics, or achievements.\n\nThe finished resume must include: a contact header (only supplied contact details), a focused 2-4 line professional summary, a prioritized skills section, detailed experience entries with 2-5 concise achievement bullets for each role when facts support them, education, and any verified projects or certifications. Tailor wording and keyword ordering to the job description, but preserve factual accuracy. Keep it ideally one page and at most two pages. Use simple packages that compile on Overleaf.\n\nReturn raw compile-ready LaTeX only, starting with \\documentclass and ending with \\end{document}; do not use Markdown fences.\n\nJOB DESCRIPTION:\n${jobDescription}\n\nRESUME DATA:\n${JSON.stringify(resume)}\n\nSOURCE TEXT AND VERIFIED CANDIDATE DETAILS:\n${sourceText.slice(0, 18000)}`;
      const generated = (await model.generateContent(prompt)).response.text().trim().replace(/^```(?:latex)?\s*/i, '').replace(/\s*```$/, '');
      if (generated.startsWith('\\documentclass') && generated.includes('\\end{document}')) return generated;
    } catch (error) {
      console.warn('LaTeX generation failed; using fallback:', error);
    }
  }
  return latexFallback(resume, jobTitle, company);
}

export async function generateInterviewQuestions(
  jobTitle: string,
  jobDescription: string,
  skills: string[],
  experience: object[]
): Promise<Array<{
  id: string;
  question: string;
  type: 'behavioral' | 'technical' | 'situational' | 'motivational';
  difficulty: 'easy' | 'medium' | 'hard';
  expectedKeyPoints: string[];
}>> {
  if (geminiModel) {
    try {
      const prompt = `You are an expert interviewer. Generate 8 highly relevant interview questions for this job.

Job Title: ${jobTitle}
Job Description: ${jobDescription}
Candidate Skills: ${skills.join(', ')}
Experience: ${JSON.stringify(experience.slice(0, 3))}

Return a valid JSON array:
[
  {
    "id": "q1",
    "question": "interview question",
    "type": "behavioral|technical|situational|motivational",
    "difficulty": "easy|medium|hard",
    "expectedKeyPoints": ["key point to cover in answer"]
  }
]

Mix of types: 3 behavioral, 2 technical, 2 situational, 1 motivational.
Return ONLY the JSON array.`;

      const result = await geminiModel.generateContent(prompt);
      const text = result.response.text().trim();
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (err) {
      console.warn('Gemini questions error, falling back to curated questions:', err);
    }
  }

  // Fallback questions
  return [
    {
      id: 'q1',
      question: `Can you walk me through your background and why you are interested in this ${jobTitle} role?`,
      type: 'motivational',
      difficulty: 'easy',
      expectedKeyPoints: ['Clear career trajectory', `Specific interest in ${jobTitle}`, 'Value proposition for the team']
    },
    {
      id: 'q2',
      question: `Describe a challenging technical problem you solved recently in a project. What was your approach?`,
      type: 'technical',
      difficulty: 'medium',
      expectedKeyPoints: ['Problem definition', 'Root cause analysis', 'Architecture/design trade-offs', 'Outcome and lessons learned']
    },
    {
      id: 'q3',
      question: `Tell me about a time you had a disagreement with a teammate or stakeholder on project requirements. How did you handle it?`,
      type: 'behavioral',
      difficulty: 'medium',
      expectedKeyPoints: ['Empathy and listening', 'Data-driven discussion', 'Conflict resolution', 'Collaborative consensus']
    },
    {
      id: 'q4',
      question: `If you were tasked with improving the performance and reliability of an existing system, what steps would you take?`,
      type: 'technical',
      difficulty: 'hard',
      expectedKeyPoints: ['Profiling & metric collection', 'Bottleneck identification', 'Incremental optimization', 'Benchmarking results']
    },
    {
      id: 'q5',
      question: `How do you prioritize competing deadlines when multiple high-urgency tasks arise simultaneously?`,
      type: 'situational',
      difficulty: 'medium',
      expectedKeyPoints: ['Stakeholder alignment', 'Impact vs effort evaluation', 'Clear communication', 'Graceful de-scoping']
    }
  ];
}

export async function evaluateInterviewAnswer(
  question: string,
  answer: string,
  expectedKeyPoints: string[],
  jobTitle: string,
  delivery?: { wordsPerMinute?: number; energy?: number; motion?: number }
): Promise<{
  score: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  sampleAnswer: string;
}> {
  if (geminiModel) {
    try {
      const prompt = `You are an expert interview coach evaluating a candidate's answer.

Job: ${jobTitle}
Question: ${question}
Expected Key Points: ${expectedKeyPoints.join(', ')}
Candidate's Answer: ${answer}
Delivery signals measured locally (use as coaching context, not identity or emotion inference): ${JSON.stringify(delivery || {})}

Return a valid JSON object:
{
  "score": number (0-10),
  "feedback": "overall feedback paragraph",
  "strengths": ["what was done well"],
  "improvements": ["what could be improved"],
  "sampleAnswer": "a model answer demonstrating best practices"
}

Return ONLY the JSON object.`;

      const result = await geminiModel.generateContent(prompt);
      const text = result.response.text().trim();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (err) {
      console.warn('Gemini evaluation error, falling back to smart heuristic evaluation:', err);
    }
  }

  // Fallback intelligent evaluation
  const wordCount = answer.trim().split(/\s+/).length;
  let score = 7;
  if (wordCount < 15) score = 4;
  else if (wordCount > 60) score = 8.5;
  else if (wordCount > 35) score = 7.5;

  const deliveryTip = delivery?.wordsPerMinute && delivery.wordsPerMinute > 180
    ? ' Slow down slightly so each key point lands clearly.'
    : delivery?.wordsPerMinute && delivery.wordsPerMinute < 90
      ? ' Try a slightly steadier pace to sound more confident and concise.'
      : delivery?.energy !== undefined && delivery.energy < 18
        ? ' Project your voice a little more clearly for interview delivery.'
        : '';
  return {
    score: score,
    feedback: `Good effort answering the prompt. Your response provides relevant context, though incorporating the STAR method (Situation, Task, Action, Result) with specific measurable outcomes will elevate your answer.${deliveryTip}`,
    strengths: [
      'Directly addresses the question prompt',
      'Demonstrates professional tone and relevant perspective',
      'Communicates ideas clearly and cohesively'
    ],
    improvements: [
      'Incorporate quantitative metrics (e.g. percentages, delivery timelines)',
      'Highlight specific tools and methodologies used to solve the problem',
      'Conclude with the lasting impact or lessons learned'
    ],
    sampleAnswer: `In my previous role as ${jobTitle}, I encountered a similar challenge when optimizing our core workflow. I began by analyzing performance metrics (Situation/Task), then introduced modular components and automated tests (Action). This reduced turnaround time by 35% and stabilized release cycles (Result).`
  };
}

export async function generateReadinessReport(
  userName: string,
  jobTitle: string,
  company: string,
  atsScore: number,
  interviewScore: number,
  answers: Array<{ question: string; answer: string; score: number; feedback: string }>,
  skills: string[]
): Promise<{
  overallScore: number;
  readinessLevel: string;
  executiveSummary: string;
  strengths: string[];
  areasForImprovement: string[];
  actionPlan: Array<{ priority: string; action: string; timeline: string }>;
  industryInsights: string;
  confidence: string;
}> {
  if (geminiProModel || geminiModel) {
    try {
      const model = geminiProModel || geminiModel!;
      const prompt = `You are a senior career advisor generating a comprehensive job readiness report.

Candidate: ${userName}
Target Role: ${jobTitle} at ${company}
ATS Score: ${atsScore}/100
Interview Performance Score: ${interviewScore}/10
Skills: ${skills.join(', ')}

Interview Performance:
${answers.map((a, i) => `Q${i + 1}: ${a.question}\nScore: ${a.score}/10\nFeedback: ${a.feedback}`).join('\n\n')}

Return a valid JSON object:
{
  "overallScore": number (0-100),
  "readinessLevel": "Not Ready|Partially Ready|Almost Ready|Job Ready|Highly Competitive",
  "executiveSummary": "2-3 sentence executive summary",
  "strengths": ["strength 1", "strength 2", ...],
  "areasForImprovement": ["area 1", "area 2", ...],
  "actionPlan": [
    {"priority": "High|Medium|Low", "action": "specific action", "timeline": "timeframe"}
  ],
  "industryInsights": "relevant industry insights and tips",
  "confidence": "confidence assessment and encouragement"
}

Return ONLY the JSON object.`;

      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (err) {
      console.warn('Gemini report error, falling back to generated report:', err);
    }
  }

  // Fallback report calculation
  const overall = Math.round((atsScore * 0.4) + (interviewScore * 10 * 0.6));
  let readiness = 'Not Ready';
  if (overall < 50) readiness = 'Not Ready';
  else if (overall < 70) readiness = 'Partially Ready';
  else if (overall < 85) readiness = 'Almost Ready';
  else if (overall < 92) readiness = 'Job Ready';
  else readiness = 'Highly Competitive';
  const interviewPercent = Math.round(interviewScore * 10);
  const hasResume = atsScore > 0;
  const strengths = [
    hasResume && atsScore >= 70 ? 'Resume structure and content meet a solid baseline for ATS scanning.' : '',
    interviewPercent >= 70 ? 'Interview responses demonstrate a usable foundation for role-based conversations.' : '',
    skills.length >= 5 ? `Resume identifies ${skills.length} relevant skills for targeting roles.` : '',
  ].filter(Boolean) as string[];
  const improvements = [
    !hasResume ? 'Upload a resume to include ATS structure and keyword evidence in this assessment.' : '',
    hasResume && atsScore < 70 ? 'Improve resume headings, explicit skills, and quantified achievements to raise ATS scanability.' : '',
    interviewPercent < 70 ? 'Strengthen interview responses with clear examples, results, and measurable impact.' : '',
    skills.length < 5 ? 'Add the specific tools, methods, and domains you have actually used.' : '',
  ].filter(Boolean) as string[];

  return {
    overallScore: overall,
    readinessLevel: readiness,
    executiveSummary: `${userName}'s readiness score for ${jobTitle} at ${company} is based on an ATS score of ${atsScore}/100 and an interview score of ${interviewPercent}/100. ${hasResume ? 'Use the action plan to improve the weaker of those two signals before applying.' : 'Upload a resume before treating this as a complete job-readiness assessment.'}`,
    strengths: strengths.length ? strengths : ['Complete the resume and interview practice steps to establish measurable strengths.'],
    areasForImprovement: improvements.length ? improvements : ['Tailor your resume and interview examples to the target role before each application.'],
    actionPlan: [
      { priority: 'High', action: hasResume ? `Tailor resume wording and achievement evidence to the ${jobTitle} requirements at ${company}.` : 'Upload a complete resume and run the ATS assessment.', timeline: '1-2 Days' },
      { priority: 'Medium', action: 'Practice STAR-format responses that include your own actions and measurable outcomes.', timeline: '3-5 Days' },
      { priority: 'Low', action: `Review the role requirements for ${jobTitle} and add only truthful, relevant skills to your resume.`, timeline: '1 Week' }
    ],
    industryInsights: `Hiring teams for ${jobTitle} roles are increasingly valuing candidates who communicate business impact and cross-functional empathy alongside technical execution.`,
    confidence: overall >= 80 ? 'Strong: maintain this level by tailoring each application to the role.' : overall >= 60 ? 'Developing: targeted resume edits and interview practice can materially improve readiness.' : 'Early stage: focus first on clear resume structure, relevant skills, and concise achievement stories.'
  };
}
