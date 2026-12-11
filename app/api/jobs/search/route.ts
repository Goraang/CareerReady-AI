import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { searchJobs } from '@/lib/jsearch';
import getDb from '@/lib/db';

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9+#./\s-]/g, ' ');
const unique = (values: string[]) => Array.from(new Set(values.filter(Boolean)));
const splitSkills = (value: string) => unique(value.split(',').map(skill => skill.trim()).filter(Boolean));

function locationMatches(job: Awaited<ReturnType<typeof searchJobs>>['jobs'][number], location: string) {
  const requested = normalize(location).trim();
  if (!requested || requested === 'india') return true;
  const aliases: Record<string, string> = { bangalore: 'bengaluru', bengaluru: 'bangalore', bombay: 'mumbai', gurgaon: 'gurugram', gurugram: 'gurgaon' };
  const jobLocation = normalize([job.job_city, job.job_state, job.job_country].filter(Boolean).join(' '));
  const terms = requested.split(/\s+/).filter(term => term.length > 2 && !['india', 'state', 'city'].includes(term));
  return terms.some(term => jobLocation.includes(term) || (aliases[term] && jobLocation.includes(aliases[term])));
}

function skillsMatch(job: Awaited<ReturnType<typeof searchJobs>>['jobs'][number], requiredSkills: string[]) {
  if (!requiredSkills.length) return true;
  const haystack = normalize([job.job_title, job.job_description, ...(job.job_required_skills || [])].join(' '));
  return requiredSkills.every(skill => haystack.includes(normalize(skill)));
}

function internshipMatches(job: Awaited<ReturnType<typeof searchJobs>>['jobs'][number]) {
  return normalize(`${job.job_employment_type || ''} ${job.job_title} ${job.job_description}`).includes('intern');
}

function scoreMatch(job: Awaited<ReturnType<typeof searchJobs>>['jobs'][number], skills: string[], experienceYears: number, roleTerms: string[]) {
  const haystack = normalize([job.job_title, job.job_description, ...(job.job_required_skills || [])].join(' '));
  const matchedSkills = skills.filter(skill => haystack.includes(normalize(skill)));
  const required = unique((job.job_required_skills || []).map(normalize));
  const missingSkills = required.filter(skill => !skills.some(candidate => normalize(candidate) === skill)).slice(0, 5);
  const skillScore = skills.length ? Math.round((matchedSkills.length / Math.min(skills.length, 10)) * 55) : 0;
  const roleScore = roleTerms.some(term => normalize(job.job_title).includes(normalize(term))) ? 20 : 0;
  const requiredMonths = job.job_required_experience?.required_experience_in_months || 0;
  const experienceScore = !requiredMonths || experienceYears * 12 >= requiredMonths ? 15 : Math.max(0, 15 - Math.round((requiredMonths - experienceYears * 12) / 12) * 5);
  const ageHours = Math.max(0, (Date.now() - new Date(job.job_posted_at_datetime_utc).getTime()) / 3600000);
  const freshnessScore = ageHours <= 24 ? 10 : ageHours <= 72 ? 7 : ageHours <= 168 ? 4 : 1;
  return { matchScore: Math.min(100, skillScore + roleScore + experienceScore + freshnessScore), matchedSkills, missingSkills, ageHours: Math.round(ageHours) };
}

export async function GET(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const location = searchParams.get('location') || 'India';
    const page = parseInt(searchParams.get('page') || '1');
    const remote = searchParams.get('remote') === 'true';
    const internship = searchParams.get('internship') === 'true';
    const resumeId = searchParams.get('resumeId');
    const requestedSkills = splitSkills(searchParams.get('skills') || '');

    // Build the query from the latest selected resume when the user did not supply one.
    let searchQuery = query;
    const db = getDb();
    const resume = resumeId
      ? db.prepare('SELECT id, skills, parsed_data, experience_years FROM resumes WHERE id = ? AND user_id = ?').get(resumeId, user.userId)
      : db.prepare('SELECT id, skills, parsed_data, experience_years FROM resumes WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(user.userId);
    let skills: string[] = [];
    let experienceYears = 0;
    let roleTerms: string[] = [];
    if (resume) {
      const profile = resume as { skills: string; parsed_data: string; experience_years: number };
      skills = profile.skills ? JSON.parse(profile.skills) : [];
      experienceYears = profile.experience_years || 0;
      const parsed = profile.parsed_data ? JSON.parse(profile.parsed_data) : {};
      roleTerms = unique((parsed.experience || []).map((entry: { role?: string }) => entry.role || '')).slice(0, 2);
      if (!searchQuery) searchQuery = [roleTerms[0], ...skills.slice(0, 2)].filter(Boolean).join(' ');
    }

    if (!searchQuery) {
      searchQuery = 'software engineer';
    }

    const result = await searchJobs(internship ? `${searchQuery} internship` : searchQuery, location, page, remote, internship);
    const seen = new Set<string>();
    const jobs = result.jobs
      .filter(job => locationMatches(job, location))
      .filter(job => !remote || job.job_is_remote)
      .filter(job => !internship || internshipMatches(job))
      .filter(job => skillsMatch(job, requestedSkills))
      .filter(job => {
        const key = `${normalize(job.employer_name)}|${normalize(job.job_title)}|${normalize(job.job_city || '')}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map(job => ({ ...job, ...scoreMatch(job, skills, experienceYears, roleTerms) }))
      .sort((a, b) => b.matchScore - a.matchScore || a.ageHours - b.ageHours);

    return NextResponse.json({
      success: true,
      jobs,
      totalResults: jobs.length,
      query: searchQuery,
      source: result.source,
      fetchedAt: result.fetchedAt,
      profileUsed: Boolean(resume),
      filters: { location, skills: requestedSkills, remote, internship },
    });
  } catch (error) {
    console.error('Job search error:', error);
    return NextResponse.json({ error: 'Failed to search jobs' }, { status: 500 });
  }
}
