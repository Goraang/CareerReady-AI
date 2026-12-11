import axios from 'axios';

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || '';
const RAPIDAPI_HOST = 'jsearch.p.rapidapi.com';

export interface Job {
  job_id: string;
  employer_name: string;
  employer_logo: string | null;
  job_title: string;
  job_description: string;
  job_city: string;
  job_state: string;
  job_country: string;
  job_employment_type: string;
  job_salary_min: number | null;
  job_salary_max: number | null;
  job_salary_currency: string | null;
  job_posted_at_datetime_utc: string;
  job_required_skills: string[] | null;
  job_required_experience: { required_experience_in_months: number | null } | null;
  job_apply_link: string;
  job_is_remote: boolean;
}

export interface JobSearchResponse {
  jobs: Job[];
  totalResults: number;
  source: 'live' | 'demo';
  fetchedAt: string;
}

export async function searchJobs(
  query: string,
  location?: string,
  page: number = 1,
  remote?: boolean,
  internship?: boolean
): Promise<JobSearchResponse> {
  if (!RAPIDAPI_KEY) return getMockJobs(query, internship);
  try {
    const params: Record<string, string> = {
      query: location ? `${query} in ${location}` : query,
      page: String(page),
      num_pages: '1',
      date_posted: 'week',
    };

    if (remote) params.remote_jobs_only = 'true';
    if (internship) params.employment_types = 'INTERN';

    const response = await axios.get('https://jsearch.p.rapidapi.com/search', {
      params,
      headers: {
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': RAPIDAPI_HOST,
      },
    });

    const data = response.data;
    return {
      jobs: data.data || [],
      totalResults: data.data?.length || 0,
      source: 'live',
      fetchedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('JSearch API error:', error);
    // Return mock data if API fails
    return getMockJobs(query, internship);
  }
}

export async function getJobDetails(jobId: string): Promise<Job | null> {
  try {
    const response = await axios.get('https://jsearch.p.rapidapi.com/job-details', {
      params: { job_id: jobId },
      headers: {
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': RAPIDAPI_HOST,
      },
    });
    return response.data.data?.[0] || null;
  } catch {
    return null;
  }
}

function getMockJobs(query: string, internship = false): JobSearchResponse {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

  const jobs: Job[] = [
    {
      job_id: 'mock-intern-1',
      employer_name: 'Microsoft India',
      employer_logo: null,
      job_title: `${query.replace(/\sinternship$/i, '')} Intern`,
      job_description: `Join the Microsoft India internship program and work with experienced engineers on real product features. This paid internship includes mentorship, practical learning, and an opportunity to apply ${query.replace(/\sinternship$/i, '')} skills in a collaborative team. Candidates should bring strong problem-solving ability, communication skills, and a learning mindset.`,
      job_city: 'Bengaluru',
      job_state: 'Karnataka',
      job_country: 'IN',
      job_employment_type: 'INTERN',
      job_salary_min: 35000,
      job_salary_max: 60000,
      job_salary_currency: 'INR',
      job_posted_at_datetime_utc: daysAgo(1),
      job_required_skills: ['JavaScript', 'React', 'Problem Solving', 'Communication'],
      job_required_experience: { required_experience_in_months: 0 },
      job_apply_link: 'https://careers.microsoft.com',
      job_is_remote: false,
    },
    {
      job_id: 'mock-intern-2',
      employer_name: 'Razorpay',
      employer_logo: null,
      job_title: `${query.replace(/\sinternship$/i, '')} Internship`,
      job_description: `A remote internship for students and early-career developers who want hands-on experience building reliable financial technology products. You will contribute to guided projects, learn modern engineering practices, and receive regular feedback from mentors.`,
      job_city: 'Remote',
      job_state: '',
      job_country: 'IN',
      job_employment_type: 'INTERN',
      job_salary_min: 30000,
      job_salary_max: 50000,
      job_salary_currency: 'INR',
      job_posted_at_datetime_utc: daysAgo(0),
      job_required_skills: ['JavaScript', 'Node.js', 'Git', 'Communication'],
      job_required_experience: { required_experience_in_months: 0 },
      job_apply_link: 'https://razorpay.com/jobs',
      job_is_remote: true,
    },
    {
      job_id: 'mock-in-1',
      employer_name: 'Infosys Limited',
      employer_logo: null,
      job_title: `Senior ${query}`,
      job_description: `Infosys is looking for a Senior ${query} to join our digital transformation practice in Bengaluru. You will work on enterprise-scale cloud and AI projects for Fortune 500 clients. Requirements: 4+ years of hands-on experience, strong analytical skills, excellent communication, and proficiency in modern tech stacks. We offer competitive CTC, Sodexo meal vouchers, health insurance for family, and flexible work-from-home options.`,
      job_city: 'Bengaluru',
      job_state: 'Karnataka',
      job_country: 'IN',
      job_employment_type: 'FULLTIME',
      job_salary_min: 1200000,
      job_salary_max: 2000000,
      job_salary_currency: 'INR',
      job_posted_at_datetime_utc: daysAgo(1),
      job_required_skills: ['JavaScript', 'React', 'Node.js', 'AWS', 'Agile', 'REST APIs'],
      job_required_experience: { required_experience_in_months: 48 },
      job_apply_link: 'https://careers.infosys.com',
      job_is_remote: false,
    },
    {
      job_id: 'mock-in-2',
      employer_name: 'Zoho Corporation',
      employer_logo: null,
      job_title: `${query} Engineer`,
      job_description: `Zoho is hiring a ${query} Engineer to build and scale features for our SaaS suite used by 80M+ users globally. You will design robust backend services, integrate AI/ML capabilities, and ship with high quality. We believe in product-focused engineering, zero hierarchy, and long-term career growth. CTC: 18–28 LPA depending on experience. Chennai/Remote options available.`,
      job_city: 'Chennai',
      job_state: 'Tamil Nadu',
      job_country: 'IN',
      job_employment_type: 'FULLTIME',
      job_salary_min: 1800000,
      job_salary_max: 2800000,
      job_salary_currency: 'INR',
      job_posted_at_datetime_utc: daysAgo(2),
      job_required_skills: ['Python', 'Java', 'SQL', 'System Design', 'Microservices', 'Docker'],
      job_required_experience: { required_experience_in_months: 36 },
      job_apply_link: 'https://careers.zoho.com',
      job_is_remote: true,
    },
    {
      job_id: 'mock-in-3',
      employer_name: 'Flipkart',
      employer_logo: null,
      job_title: `Lead ${query}`,
      job_description: `Flipkart is looking for a Lead ${query} to drive large-scale platform initiatives across our e-commerce tech stack serving 400M+ customers. You will mentor junior engineers, define architecture, and collaborate with product teams to launch features at massive scale. Strong DSA, distributed systems knowledge, and leadership skills required. Competitive CTC + ESOPs.`,
      job_city: 'Bengaluru',
      job_state: 'Karnataka',
      job_country: 'IN',
      job_employment_type: 'FULLTIME',
      job_salary_min: 3000000,
      job_salary_max: 5000000,
      job_salary_currency: 'INR',
      job_posted_at_datetime_utc: daysAgo(3),
      job_required_skills: ['Distributed Systems', 'Kubernetes', 'Java', 'Go', 'Leadership', 'System Design'],
      job_required_experience: { required_experience_in_months: 72 },
      job_apply_link: 'https://www.flipkartcareers.com',
      job_is_remote: false,
    },
    {
      job_id: 'mock-in-4',
      employer_name: 'Tata Consultancy Services',
      employer_logo: null,
      job_title: `${query} Developer`,
      job_description: `TCS Digital is hiring a ${query} Developer for our Ignite innovation labs. Work on next-gen digital solutions powered by AI, cloud-native architecture, and modern frontend frameworks. Competitive package, 5-day work week, globally acclaimed training programs, and pan-India job postings. Freshers and experienced candidates welcome. Locations: Mumbai, Pune, Hyderabad.`,
      job_city: 'Pune',
      job_state: 'Maharashtra',
      job_country: 'IN',
      job_employment_type: 'FULLTIME',
      job_salary_min: 700000,
      job_salary_max: 1400000,
      job_salary_currency: 'INR',
      job_posted_at_datetime_utc: daysAgo(4),
      job_required_skills: ['TypeScript', 'Angular', 'Spring Boot', 'MySQL', 'CI/CD', 'Communication'],
      job_required_experience: { required_experience_in_months: 12 },
      job_apply_link: 'https://careers.tcs.com',
      job_is_remote: false,
    },
    {
      job_id: 'mock-in-5',
      employer_name: 'Razorpay',
      employer_logo: null,
      job_title: `${query} (FinTech)`,
      job_description: `Razorpay is one of India's fastest-growing fintech companies. We are looking for a passionate ${query} to build reliable, high-throughput payment systems processing billions of transactions. You'll tackle hard engineering problems around latency, reliability, and security in financial systems. Excellent CTC, ESOP, 100% remote, and a truly world-class team.`,
      job_city: 'Bengaluru',
      job_state: 'Karnataka',
      job_country: 'IN',
      job_employment_type: 'FULLTIME',
      job_salary_min: 2500000,
      job_salary_max: 4500000,
      job_salary_currency: 'INR',
      job_posted_at_datetime_utc: daysAgo(0),
      job_required_skills: ['Golang', 'PostgreSQL', 'Kafka', 'Redis', 'FinTech', 'Security'],
      job_required_experience: { required_experience_in_months: 48 },
      job_apply_link: 'https://razorpay.com/jobs',
      job_is_remote: true,
    },
    {
      job_id: 'mock-in-6',
      employer_name: 'HCLTech',
      employer_logo: null,
      job_title: `${query} Consultant`,
      job_description: `HCLTech SuperCharger program is hiring a ${query} Consultant to work on global enterprise transformation projects. Exposure to cutting-edge technologies, international travel opportunities, world-class L&D programs, and strong CTC. Locations: Noida, Hyderabad, Chennai, Bengaluru.`,
      job_city: 'Hyderabad',
      job_state: 'Telangana',
      job_country: 'IN',
      job_employment_type: 'FULLTIME',
      job_salary_min: 900000,
      job_salary_max: 1600000,
      job_salary_currency: 'INR',
      job_posted_at_datetime_utc: daysAgo(5),
      job_required_skills: ['SAP', 'Cloud Migration', 'ITIL', 'Communication', 'Project Management'],
      job_required_experience: { required_experience_in_months: 24 },
      job_apply_link: 'https://hcltech.com/careers',
      job_is_remote: false,
    },
  ];

  const filteredJobs = internship ? jobs.filter(job => (job.job_employment_type || '').includes('INTERN')) : jobs;
  return { jobs: filteredJobs, totalResults: filteredJobs.length, source: 'demo', fetchedAt: now.toISOString() };
}
