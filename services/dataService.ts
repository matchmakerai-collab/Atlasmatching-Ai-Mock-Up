import { Job, Candidate } from '../types';
import { parseResumeWithAI } from './geminiService';

export class ScrapeError extends Error {
  public type: 'NETWORK_ERROR' | 'PARSING_ERROR' | 'RATE_LIMIT' | 'UNKNOWN';
  constructor(message: string, type: 'NETWORK_ERROR' | 'PARSING_ERROR' | 'RATE_LIMIT' | 'UNKNOWN' = 'UNKNOWN') {
    super(message);
    this.name = 'ScrapeError';
    this.type = type;
  }
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function retryOperation<T>(
  operation: () => Promise<T>, 
  maxRetries: number = 3, 
  baseDelay: number = 800
): Promise<T> {
  let lastError: any;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;
      if (error instanceof ScrapeError && error.type === 'PARSING_ERROR') throw error;
      if (attempt === maxRetries) break;
      const delay = baseDelay * Math.pow(2, attempt - 1);
      await wait(delay);
    }
  }
  throw lastError;
}

const BASE_TITLES = [
  'Systems Engineer', 'Logistics Manager', 'Production Supervisor', 'CNC Programmer',
  'Quality Assurance Lead', 'Executive Assistant', 'Inventory Specialist', 'Project Coordinator',
  'Manufacturing Tech', 'Data Analyst', 'HR Business Partner', 'Operations Manager'
];

const ATLAS_LOCATIONS = [
  'Spokane, WA', 'Boise, ID', 'Yakima, WA', 'Liberty Lake, WA', 
  'Airway Heights, WA', 'Post Falls, ID', 'Spokane Valley, WA', 
  'Nampa, ID', 'Coeur D Alene, ID', 'Las Vegas, NV'
];

const COMPANIES = [
  'Atlas Staffing Solutions', 'Atlas Executive Search', 'Precision Dynamics', 
  'MedCore Systems', 'NorthPoint Logistics', 'West Coast Industrial'
];

const generateRandomJob = (id: string, isNew: boolean = false): Job => {
  const title = BASE_TITLES[Math.floor(Math.random() * BASE_TITLES.length)];
  const location = ATLAS_LOCATIONS[Math.floor(Math.random() * ATLAS_LOCATIONS.length)];
  const company = COMPANIES[Math.floor(Math.random() * COMPANIES.length)];
  const payMin = 22 + Math.floor(Math.random() * 25);
  const payMax = payMin + 5 + Math.floor(Math.random() * 15);
  
  let postedDate = 'Recently Updated';
  if (!isNew) {
    const daysAgo = Math.floor(Math.random() * 10);
    postedDate = daysAgo === 0 ? 'Today' : `${daysAgo}d ago`;
  }
  
  const skills = [title.split(' ')[0], 'Critical Thinking', 'Strategic Planning', 'Process Optimization'].slice(0, 3 + Math.floor(Math.random() * 2));

  return {
    id,
    title,
    company,
    location,
    payRate: `$${payMin}.00 - $${payMax}.00 / hr`,
    postedDate,
    type: Math.random() > 0.6 ? 'Direct Placement' : 'Contract-to-Hire',
    description: `Expert ${title} required for high-performing team at ${company} in ${location}. Focus on efficiency, safety, and operational excellence.`,
    requirements: [
      'Relevant certification or degree',
      'Minimum 2+ years professional experience',
      'Advanced problem solving capabilities'
    ],
    skills,
    yearsExperience: 2 + Math.floor(Math.random() * 6),
    isNew
  };
};

let _cachedAllJobs: Job[] = Array.from({ length: 40 }, (_, i) => generateRandomJob(`init-${i}`, false));

export const getJobs = async (): Promise<Job[]> => {
  return new Promise((resolve) => setTimeout(() => resolve(_cachedAllJobs), 400));
};

export const scrapeLiveJobs = async (): Promise<Job[]> => {
  return retryOperation(async () => {
    await wait(1200);
    const scrapedJobs: Job[] = Array.from({ length: 20 }, (_, i) => generateRandomJob(`scraped-${Date.now()}-${i}`, true));
    _cachedAllJobs = [...scrapedJobs, ..._cachedAllJobs];
    return _cachedAllJobs;
  });
};

export const loadMoreJobs = async (): Promise<Job[]> => {
  const newBatch = Array.from({ length: 30 }, (_, i) => generateRandomJob(`batch-${Date.now()}-${i}`, false));
  _cachedAllJobs = [..._cachedAllJobs, ...newBatch];
  return new Promise((resolve) => setTimeout(() => resolve(_cachedAllJobs), 600));
};

export const getJobById = async (id: string): Promise<Job | undefined> => {
  return _cachedAllJobs.find(j => j.id === id);
};

export const updateJobCache = (jobs: Job[]) => {
  _cachedAllJobs = jobs;
};

// --- History Logic ---
const HISTORY_KEY = 'atlasmatcher_history';
const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null
);

const stringArray = (value: unknown): string[] => (
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
);

const normalizeJob = (value: unknown): Job | null => {
  if (!isRecord(value)
    || typeof value.id !== 'string'
    || typeof value.title !== 'string'
    || typeof value.company !== 'string'
    || typeof value.location !== 'string'
    || typeof value.payRate !== 'string'
    || typeof value.postedDate !== 'string'
    || typeof value.type !== 'string'
    || typeof value.description !== 'string'
    || typeof value.yearsExperience !== 'number'
    || !Number.isFinite(value.yearsExperience)) {
    return null;
  }

  return {
    id: value.id,
    title: value.title,
    company: value.company,
    location: value.location,
    payRate: value.payRate,
    postedDate: value.postedDate,
    type: value.type,
    description: value.description,
    requirements: stringArray(value.requirements),
    skills: stringArray(value.skills),
    yearsExperience: value.yearsExperience,
    ...(typeof value.isNew === 'boolean' ? { isNew: value.isNew } : {}),
  };
};

const normalizeCandidate = (value: unknown): Candidate | null => {
  if (!isRecord(value)
    || typeof value.id !== 'string'
    || typeof value.name !== 'string'
    || typeof value.title !== 'string'
    || typeof value.location !== 'string'
    || typeof value.experienceYears !== 'number'
    || !Number.isFinite(value.experienceYears)
    || typeof value.profileUrl !== 'string'
    || typeof value.bio !== 'string'
    || (value.currentEmployer !== undefined && typeof value.currentEmployer !== 'string')) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    title: value.title,
    location: value.location,
    skills: stringArray(value.skills),
    experienceYears: value.experienceYears,
    profileUrl: value.profileUrl,
    bio: value.bio,
    ...(typeof value.currentEmployer === 'string' ? { currentEmployer: value.currentEmployer } : {}),
  };
};

export const getRecentlyViewed = (): Job[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(parsed)
      ? parsed.map(normalizeJob).filter((job): job is Job => job !== null)
      : [];
  } catch {
    return [];
  }
};
export const addToRecentlyViewed = (job: Job) => {
  const current = getRecentlyViewed();
  const updated = [job, ...current.filter(j => j.id !== job.id)].slice(0, 5);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
};
export const removeFromRecentlyViewed = (jobId: string) => {
  const updated = getRecentlyViewed().filter(j => j.id !== jobId);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
};
export const clearRecentlyViewed = () => localStorage.removeItem(HISTORY_KEY);

// --- User Logic ---
const USER_KEY = 'atlasmatcher_user';
export const getCurrentUser = (): Candidate | null => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    return normalizeCandidate(parsed);
  } catch {
    return null;
  }
};
export const clearCurrentUser = () => localStorage.removeItem(USER_KEY);
export const uploadResume = async (file: File): Promise<Candidate> => {
  const profile = await parseResumeWithAI(file);
  localStorage.setItem(USER_KEY, JSON.stringify(profile));
  return profile;
};

export const getCandidatesForJob = async (jobId: string): Promise<Candidate[]> => {
  return new Promise((resolve) => {
    setTimeout(() => resolve([
      { id: 'c1', name: 'Alex Sterling', title: 'Senior Operations Specialist', location: 'Spokane, WA', skills: ['Lean Six Sigma', 'Project Management'], experienceYears: 8, profileUrl: '#', bio: 'Proven leader in industrial operations.' },
      { id: 'c2', name: 'Jordan Vance', title: 'Logistics Lead', location: 'Boise, ID', skills: ['WMS', 'Supply Chain'], experienceYears: 5, profileUrl: '#', bio: 'Dedicated logistics professional.' }
    ]), 600);
  });
};