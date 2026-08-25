import { Job, Candidate } from '../types';

export const makeJob = (overrides: Partial<Job> = {}): Job => ({
  id: 'job-1',
  title: 'Logistics Manager',
  company: 'Atlas Staffing Solutions',
  location: 'Spokane, WA',
  payRate: '$30.00 - $40.00 / hr',
  postedDate: 'Today',
  type: 'Direct Placement',
  description: 'Manage logistics operations.',
  requirements: ['Relevant certification or degree'],
  skills: ['Forklift', 'Inventory Control'],
  yearsExperience: 4,
  ...overrides,
});

export const makeCandidate = (overrides: Partial<Candidate> = {}): Candidate => ({
  id: 'cand-1',
  name: 'Alex Mercer',
  title: 'Logistics Specialist',
  location: 'Spokane, WA',
  skills: ['Forklift', 'Inventory Control'],
  experienceYears: 4,
  profileUrl: '#',
  bio: 'Dependable logistics professional.',
  ...overrides,
});
