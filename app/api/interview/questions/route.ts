import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import getDb from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { generateInterviewQuestions } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { resumeId, jobTitle, jobDescription, company } = await request.json();

    const db = getDb();
    let skills: string[] = [];
    let experience: object[] = [];

    if (resumeId) {
      const resume = db.prepare('SELECT parsed_data, skills FROM resumes WHERE id = ? AND user_id = ?').get(resumeId, user.userId) as { parsed_data: string; skills: string } | undefined;
      if (resume) {
        skills = resume.skills ? JSON.parse(resume.skills) : [];
        const parsed = resume.parsed_data ? JSON.parse(resume.parsed_data) : {};
        experience = parsed.experience || [];
      }
    }

    const questions = await generateInterviewQuestions(
      jobTitle || 'Software Engineer',
      jobDescription || '',
      skills,
      experience
    );

    const sessionId = uuidv4();
    db.prepare(`
      INSERT INTO interview_sessions (id, user_id, job_title, company, questions, answers, evaluations)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      sessionId,
      user.userId,
      jobTitle || 'Software Engineer',
      company || 'Company',
      JSON.stringify(questions),
      JSON.stringify([]),
      JSON.stringify([])
    );

    return NextResponse.json({
      success: true,
      sessionId,
      questions,
    });
  } catch (error) {
    console.error('Generate questions error:', error);
    return NextResponse.json({ error: 'Failed to generate questions' }, { status: 500 });
  }
}
