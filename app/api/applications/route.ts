import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getAuthUser } from '@/lib/auth';
import getDb from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { job } = await request.json();
    if (!job?.job_id || !job?.job_title || !job?.employer_name) {
      return NextResponse.json({ error: 'A valid job is required' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM applications WHERE user_id = ? AND job_id = ?').get(user.userId, job.job_id);
    if (existing) {
      db.prepare("UPDATE applications SET job_data = ?, status = 'started', updated_at = datetime('now') WHERE user_id = ? AND job_id = ?")
        .run(JSON.stringify(job), user.userId, job.job_id);
    } else {
      db.prepare('INSERT INTO applications (id, user_id, job_id, job_data) VALUES (?, ?, ?, ?)')
        .run(uuidv4(), user.userId, job.job_id, JSON.stringify(job));
    }

    return NextResponse.json({ success: true, status: 'started' });
  } catch (error) {
    console.error('Application start error:', error);
    return NextResponse.json({ error: 'Could not start the application' }, { status: 500 });
  }
}
