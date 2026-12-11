import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import getDb from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { generateTailoredLatexResume } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { resumeId, jobId, jobTitle, jobDescription, company, personalInfo, additionalDetails } = await request.json();

    if (!resumeId || !jobTitle || !jobDescription) {
      return NextResponse.json({ error: 'Resume ID, job title, and description are required' }, { status: 400 });
    }

    const db = getDb();
    const resume = db.prepare('SELECT * FROM resumes WHERE id = ? AND user_id = ?').get(resumeId, user.userId) as {
      parsed_data: string;
      raw_text: string;
    } | undefined;

    if (!resume) {
      return NextResponse.json({ error: 'Resume not found' }, { status: 404 });
    }

    const parsedData = JSON.parse(resume.parsed_data);
    const candidateDetails = Object.fromEntries(
      Object.entries(personalInfo || {}).filter(([, value]) => typeof value === 'string' && value.trim())
    );
    const enrichedResume = { ...parsedData, ...candidateDetails };
    const latexResume = await generateTailoredLatexResume(
      enrichedResume,
      jobTitle,
      jobDescription,
      company || 'the company',
      `${resume.raw_text || ''}\n\nCANDIDATE-PROVIDED VERIFIED DETAILS:\n${additionalDetails || 'None'}`
    );

    // Save tailored job
    const savedJobId = uuidv4();
    const existingJob = db.prepare('SELECT id FROM saved_jobs WHERE user_id = ? AND job_id = ?').get(user.userId, jobId || 'custom');

    if (!existingJob) {
      db.prepare(`
        INSERT INTO saved_jobs (id, user_id, job_id, job_data, tailored_resume, resume_template)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        savedJobId,
        user.userId,
        jobId || 'custom',
        JSON.stringify({ jobTitle, jobDescription, company }),
        JSON.stringify({ latexGenerated: true, jobTitle, company }),
        latexResume
      );
    } else {
      db.prepare('UPDATE saved_jobs SET tailored_resume = ?, resume_template = ? WHERE user_id = ? AND job_id = ?').run(
        JSON.stringify({ latexGenerated: true, jobTitle, company }),
        latexResume,
        user.userId,
        jobId || 'custom'
      );
    }

    return NextResponse.json({
      success: true,
      tailored: { tailoredSummary: '', tailoredSkills: [], tailoredExperience: [], keyChanges: [], coverLetterDraft: '' },
      latexResume,
      resumeData: enrichedResume,
    });
  } catch (error) {
    console.error('Tailor resume error:', error);
    return NextResponse.json({ error: 'Failed to tailor resume' }, { status: 500 });
  }
}
