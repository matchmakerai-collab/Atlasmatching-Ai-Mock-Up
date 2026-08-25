import { Job, Candidate } from '../types';
import { parseResumeWithAI } from './geminiService';
import { ValidationError, logError, toError } from './errors';
import { readJson, removeItem, writeJson } from './storage';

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
  let lastError: Error = new ScrapeError('Operation was never attempted.', 'UNKNOWN');
  for (let attempt = 1; attempt <= Math.max(maxRetries, 1); attempt++) {
    try {
      return await operation();
    } catch (error: unknown) {
      lastError = toError(error);
      // Parsing failures are deterministic; retrying cannot help.
      if (lastError instanceof ScrapeError && lastError.type === 'PARSING_ERROR') throw lastError;
      logError(`retryOperation attempt ${attempt}/${maxRetries}`, lastError);
      if (attempt >= maxRetries) break;
      await wait(baseDelay * Math.pow(2, attempt - 1));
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
  if (!id) throw new ValidationError('A job id is required to load a job.');
  return _cachedAllJobs.find(j => j.id === id);
};

export const updateJobCache = (jobs: Job[]) => {
  _cachedAllJobs = jobs;
};

// --- History Logic ---
const HISTORY_KEY = 'atlasmatcher_history';

const asJobList = (value: unknown): Job[] => {
  if (!Array.isArray(value)) throw new ValidationError('Stored job history is not a list.');
  return value.filter((entry): entry is Job =>
    typeof entry === 'object' && entry !== null && typeof (entry as Job).id === 'string'
  );
};

const asCandidate = (value: unknown): Candidate => {
  if (typeof value !== 'object' || value === null || typeof (value as Candidate).id !== 'string') {
    throw new ValidationError('Stored profile is not a valid candidate.');
  }
  return value as Candidate;
};

/**
 * Reads the view history. Storage problems are reported alongside the data so
 * callers can surface them instead of silently rendering an empty list.
 */
export const readRecentlyViewed = (): { jobs: Job[]; error: Error | null } => {
  const { value, error } = readJson(HISTORY_KEY, asJobList);
  return { jobs: value ?? [], error };
};

export const getRecentlyViewed = (): Job[] => readRecentlyViewed().jobs;

export const addToRecentlyViewed = (job: Job) => {
  const updated = [job, ...getRecentlyViewed().filter(j => j.id !== job.id)].slice(0, 5);
  writeJson(HISTORY_KEY, updated);
};

export const removeFromRecentlyViewed = (jobId: string) => {
  writeJson(HISTORY_KEY, getRecentlyViewed().filter(j => j.id !== jobId));
};

export const clearRecentlyViewed = () => removeItem(HISTORY_KEY);

// --- User Logic ---
const USER_KEY = 'atlasmatcher_user';

export const readCurrentUser = (): { user: Candidate | null; error: Error | null } => {
  const { value, error } = readJson(USER_KEY, asCandidate);
  return { user: value, error };
};

export const getCurrentUser = (): Candidate | null => readCurrentUser().user;

export const clearCurrentUser = () => removeItem(USER_KEY);

export const uploadResume = async (file: File): Promise<Candidate> => {
  const profile = await parseResumeWithAI(file);
  writeJson(USER_KEY, profile);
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