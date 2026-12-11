import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import getDb from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { calculateATSScore, generateReadinessReport } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { sessionId, resumeId } = await request.json();

    const db = getDb();

    const session = db.prepare('SELECT * FROM interview_sessions WHERE id = ? AND user_id = ?').get(sessionId, user.userId) as {
      job_title: string; company: string; questions: string; answers: string; evaluations: string; overall_score: number;
    } | undefined;

    if (!session) {
      return NextResponse.json({ error: 'Interview session not found' }, { status: 404 });
    }

    let atsScore = 0;
    let skills: string[] = [];
    let resolvedResumeId: string | null = null;

    const resume = resumeId
      ? db.prepare('SELECT id, raw_text, skills FROM resumes WHERE id = ? AND user_id = ?').get(resumeId, user.userId)
      : db.prepare('SELECT id, raw_text, skills FROM resumes WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(user.userId);
    if (resume) {
      const selectedResume = resume as { id: string; raw_text: string; skills: string };
      resolvedResumeId = selectedResume.id;
      if (selectedResume.raw_text?.trim()) {
        const refreshedAts = await calculateATSScore(selectedResume.raw_text);
        atsScore = refreshedAts.score;
        db.prepare('UPDATE resumes SET ats_score = ?, ats_feedback = ? WHERE id = ?').run(
          refreshedAts.score,
          JSON.stringify(refreshedAts),
          selectedResume.id
        );
      }
      skills = selectedResume.skills ? JSON.parse(selectedResume.skills) : [];
    }

    const evaluations = JSON.parse(session.evaluations || '[]') as Array<{ score: number; feedback: string; question?: string }>;
    const answers = JSON.parse(session.answers || '[]') as Array<{ question: string; answer: string }>;

    const avgInterviewScore = evaluations.length > 0
      ? evaluations.reduce((sum, e) => sum + (e.score || 0), 0) / evaluations.length
      : 0;

    if (!evaluations.length) {
      return NextResponse.json({ error: 'Complete at least one interview answer before generating a readiness report.' }, { status: 400 });
    }

    const answersWithFeedback = answers.map((a, i) => ({
      question: a.question,
      answer: a.answer,
      score: evaluations[i]?.score || 0,
      feedback: evaluations[i]?.feedback || '',
    }));

    const generatedReport = await generateReadinessReport(
      user.name,
      session.job_title,
      session.company,
      atsScore,
      avgInterviewScore,
      answersWithFeedback,
      skills
    );
    const overallScore = Math.round((atsScore * 0.45) + (avgInterviewScore * 10 * 0.55));
    const readinessLevel = overallScore < 45 ? 'Not Ready'
      : overallScore < 65 ? 'Partially Ready'
      : overallScore < 80 ? 'Almost Ready'
      : overallScore < 90 ? 'Job Ready'
      : 'Highly Competitive';
    const report = { ...generatedReport, overallScore, readinessLevel };

    // Complete interview session
    db.prepare('UPDATE interview_sessions SET status = ?, overall_score = ?, completed_at = datetime("now") WHERE id = ?').run(
      'completed',
      Math.round(avgInterviewScore * 10),
      sessionId
    );

    const reportId = uuidv4();
    db.prepare(`
      INSERT INTO readiness_reports (id, user_id, interview_session_id, resume_id, overall_score, ats_score, interview_score, strengths, improvements, recommendations, job_readiness)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      reportId,
      user.userId,
      sessionId,
      resolvedResumeId,
      report.overallScore,
      atsScore,
      Math.round(avgInterviewScore * 10),
      JSON.stringify(report.strengths),
      JSON.stringify(report.areasForImprovement),
      JSON.stringify(report.actionPlan),
      report.readinessLevel
    );

    return NextResponse.json({
      success: true,
      reportId,
      report,
      atsScore,
      interviewScore: avgInterviewScore,
    });
  } catch (error) {
    console.error('Generate report error:', error);
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = getDb();
    const reports = db.prepare('SELECT * FROM readiness_reports WHERE user_id = ? ORDER BY created_at DESC').all(user.userId);

    return NextResponse.json({
      reports: reports.map((r: unknown) => {
        const report = r as { strengths: string; improvements: string; recommendations: string };
        return {
          ...report,
          strengths: report.strengths ? JSON.parse(report.strengths) : [],
          improvements: report.improvements ? JSON.parse(report.improvements) : [],
          recommendations: report.recommendations ? JSON.parse(report.recommendations) : [],
        };
      }),
    });
  } catch (error) {
    console.error('Get reports error:', error);
    return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
  }
}
