import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import getDb from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { parseResumeWithAI, calculateATSScore } from '@/lib/gemini';

// Parse PDF buffer safely using pdf-parse or fallback to raw stream text extraction
async function parsePDF(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfModule = await import('pdf-parse') as any;
    const { PDFParse } = pdfModule;

    if (PDFParse) {
      try {
        const workerPath = require.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');
        if (typeof PDFParse.setWorker === 'function') {
          PDFParse.setWorker(workerPath);
        }
      } catch {
        // Continue if worker resolve fails
      }

      const parser = new PDFParse({ data: buffer });
      const textResult = await parser.getText();
      const extracted = textResult?.text || (typeof textResult === 'string' ? textResult : '');
      if (extracted && extracted.trim().length > 0) {
        return extracted;
      }
    }

    const parseFn = pdfModule.default || pdfModule;
    if (typeof parseFn === 'function') {
      const data = await parseFn(buffer);
      if (data?.text?.trim()) return data.text;
    }
  } catch (err) {
    console.warn('pdf-parse library error, falling back to direct stream parser:', err);
  }

  // Fallback: extract plain text streams directly from PDF binary
  try {
    const rawString = buffer.toString('latin1');
    const matches: string[] = [];
    const textMatches = rawString.match(/\(([^()]{2,})\)\s*T[jJ]/g) || [];
    for (const match of textMatches) {
      const clean = match.replace(/^\(/, '').replace(/\)\s*T[jJ]$/, '').trim();
      if (clean.length > 1) matches.push(clean);
    }
    if (matches.length > 5) {
      return matches.join(' ');
    }
  } catch {
    // ignore
  }

  return buffer.toString('utf-8');
}

async function parseDOCX(buffer: Buffer): Promise<string> {
  const mammoth = (await import('mammoth')).default;
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export async function POST(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('resume') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No resume file provided' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let rawText = '';

    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      rawText = await parsePDF(buffer);
    } else if (
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      file.name.endsWith('.docx')
    ) {
      rawText = await parseDOCX(buffer);
    } else if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
      rawText = buffer.toString('utf-8');
    } else {
      return NextResponse.json({ error: 'Unsupported file format. Please upload PDF, DOCX, or TXT.' }, { status: 400 });
    }

    if (!rawText.trim()) {
      return NextResponse.json({ error: 'Could not extract text from resume' }, { status: 400 });
    }

    // Parse resume with AI
    const parsedData = await parseResumeWithAI(rawText);

    // Calculate ATS score
    const atsResult = await calculateATSScore(rawText);

    const resumeId = uuidv4();
    const db = getDb();

    db.prepare(`
      INSERT INTO resumes (id, user_id, file_name, raw_text, parsed_data, ats_score, ats_feedback, skills, experience_years)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      resumeId,
      user.userId,
      file.name,
      rawText,
      JSON.stringify(parsedData),
      atsResult.score,
      JSON.stringify(atsResult),
      JSON.stringify(parsedData.skills),
      parsedData.experienceYears
    );

    return NextResponse.json({
      success: true,
      resumeId,
      parsedData,
      atsResult,
    });
  } catch (error) {
    console.error('Resume parse error:', error);
    return NextResponse.json({ error: 'Failed to parse resume' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = getDb();
    const resumes = db.prepare('SELECT * FROM resumes WHERE user_id = ? ORDER BY created_at DESC').all(user.userId);

    return NextResponse.json({
      resumes: resumes.map((r: unknown) => {
        const resume = r as { id: string; file_name: string; ats_score: number; parsed_data: string; ats_feedback: string; skills: string; created_at: string };
        return {
          ...resume,
          parsed_data: resume.parsed_data ? JSON.parse(resume.parsed_data) : null,
          ats_feedback: resume.ats_feedback ? JSON.parse(resume.ats_feedback) : null,
          skills: resume.skills ? JSON.parse(resume.skills) : [],
        };
      }),
    });
  } catch (error) {
    console.error('Get resumes error:', error);
    return NextResponse.json({ error: 'Failed to fetch resumes' }, { status: 500 });
  }
}
