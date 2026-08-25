import { Job, Candidate } from '../types';
import { parseResumeWithAI } from './geminiService';
import { wait, resolveAfter } from '../utils/async';
import { readJson, writeJson, removeKey } from '../utils/storage';
import { randomBetween, randomInt, randomItem } from '../utils/random';

export class ScrapeError extends Error {
  public type: 'NETWORK_ERROR' | 'PARSING_ERROR' | 'RATE_LIMIT' | 'UNKNOWN';
  constructor(message: string, type: 'NETWORK_ERROR' | 'PARSING_ERROR' | 'RATE_LIMIT' | 'UNKNOWN' = 'UNKNOWN') {
    super(message);
    this.name = 'ScrapeError';
    this.type = type;
  }
}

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
  const title = randomItem(BASE_TITLES);
  const location = randomItem(ATLAS_LOCATIONS);
  const company = randomItem(COMPANIES);
  const payMin = 22 + randomInt(25);
  const payMax = payMin + 5 + randomInt(15);
  
  let postedDate = 'Recently Updated';
  if (!isNew) {
    const daysAgo = randomInt(10);
    postedDate = daysAgo === 0 ? 'Today' : `${daysAgo}d ago`;
  }
  
  const skills = [title.split(' ')[0], 'Critical Thinking', 'Strategic Planning', 'Process Optimization'].slice(0, 3 + randomInt(2));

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
    yearsExperience: randomBetween(2, 7),
    isNew
  };
};

let _cachedAllJobs: Job[] = Array.from({ length: 40 }, (_, i) => generateRandomJob(`init-${i}`, false));

export const getJobs = async (): Promise<Job[]> => {
  return resolveAfter(_cachedAllJobs, 400);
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
  return resolveAfter(_cachedAllJobs, 600);
};

export const getJobById = async (id: string): Promise<Job | undefined> => {
  return _cachedAllJobs.find(j => j.id === id);
};

export const updateJobCache = (jobs: Job[]) => {
  _cachedAllJobs = jobs;
};

// --- History Logic ---
const HISTORY_KEY = 'atlasmatcher_history';
export const getRecentlyViewed = (): Job[] => readJson<Job[]>(HISTORY_KEY, []);
export const addToRecentlyViewed = (job: Job) => {
  const current = getRecentlyViewed();
  writeJson(HISTORY_KEY, [job, ...current.filter(j => j.id !== job.id)].slice(0, 5));
};
export const removeFromRecentlyViewed = (jobId: string) => {
  writeJson(HISTORY_KEY, getRecentlyViewed().filter(j => j.id !== jobId));
};
export const clearRecentlyViewed = () => removeKey(HISTORY_KEY);

// --- User Logic ---
const USER_KEY = 'atlasmatcher_user';
export const getCurrentUser = (): Candidate | null => readJson<Candidate | null>(USER_KEY, null);
export const clearCurrentUser = () => removeKey(USER_KEY);
export const uploadResume = async (file: File): Promise<Candidate> => {
  const profile = await parseResumeWithAI(file);
  writeJson(USER_KEY, profile);
  return profile;
};

export const getCandidatesForJob = async (jobId: string): Promise<Candidate[]> => {
  return resolveAfter<Candidate[]>([
    { id: 'c1', name: 'Alex Sterling', title: 'Senior Operations Specialist', location: 'Spokane, WA', skills: ['Lean Six Sigma', 'Project Management'], experienceYears: 8, profileUrl: '#', bio: 'Proven leader in industrial operations.' },
    { id: 'c2', name: 'Jordan Vance', title: 'Logistics Lead', location: 'Boise, ID', skills: ['WMS', 'Supply Chain'], experienceYears: 5, profileUrl: '#', bio: 'Dedicated logistics professional.' }
  ], 600);
};