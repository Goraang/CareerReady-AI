import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { evaluateInterviewAnswer } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { sessionId, questionId, answer, question, expectedKeyPoints, jobTitle, delivery } = await request.json();

    if (!sessionId || !answer || !question) {
      return NextResponse.json({ error: 'Session ID, question, and answer are required' }, { status: 400 });
    }

    const evaluation = await evaluateInterviewAnswer(
      question,
      answer,
      expectedKeyPoints || [],
      jobTitle || 'Software Engineer',
      delivery
    );

    const db = getDb();
    const session = db.prepare('SELECT * FROM interview_sessions WHERE id = ? AND user_id = ?').get(sessionId, user.userId) as {
      answers: string; evaluations: string;
    } | undefined;

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const answers = JSON.parse(session.answers || '[]');
    const evaluations = JSON.parse(session.evaluations || '[]');

    answers.push({ questionId, question, answer });
    evaluations.push({ questionId, ...evaluation });

    db.prepare('UPDATE interview_sessions SET answers = ?, evaluations = ? WHERE id = ?').run(
      JSON.stringify(answers),
      JSON.stringify(evaluations),
      sessionId
    );

    return NextResponse.json({
      success: true,
      evaluation,
    });
  } catch (error) {
    console.error('Evaluate answer error:', error);
    return NextResponse.json({ error: 'Failed to evaluate answer' }, { status: 500 });
  }
}
