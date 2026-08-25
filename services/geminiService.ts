import { Job, Candidate, MatchResult, ScoringWeights } from '../types';
import { ValidationError } from './errors';

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

// --- Configuration: Adjustable Weights ---
const DEFAULT_WEIGHTS: ScoringWeights = {
  hardSkills: 0.35,     // 35%
  experience: 0.25,     // 25%
  softSkills: 0.20,     // 20%
  certifications: 0.10, // 10%
  location: 0.10        // 10%
};

// --- Mock Logic (Simulation) ---

/**
 * Creates a "simulated" parsed profile based on the uploaded file name
 * to make the mock feel slightly more dynamic.
 */
const getMockProfileForFile = (filename: string): Candidate => {
  const namePart = filename.split('.')[0].replace(/[-_]/g, ' ');
  const displayName = namePart.charAt(0).toUpperCase() + namePart.slice(1);

  return {
    id: `mock-user-${Date.now()}`,
    name: displayName.length > 3 ? displayName : 'Alex Mercer',
    title: 'Logistics Specialist',
    location: 'Minneapolis, MN',
    skills: ['Forklift', 'Inventory Control', 'SAP', 'Shipping & Receiving', 'Team Leadership', 'Safety'],
    experienceYears: 4,
    profileUrl: '#',
    currentEmployer: 'Global Logistics Inc.',
    bio: 'Dependable logistics professional with experience managing high-volume warehouses. Certified Forklift Operator committed to safety and efficiency.'
  };
};

/**
 * Robust mock scoring that actually compares the strings in the objects
 * to provide a realistic-feeling "match" score without AI.
 */
const mockSingleScore = (job: Job, candidate: Candidate): MatchResult => {
  // 1. Hard Skills (Simple String Overlap)
  const normalizedJobSkills = job.skills.map(s => s.toLowerCase());
  const candidateSkills = candidate.skills.map(s => s.toLowerCase());
  
  // Calculate overlap
  const matches = candidateSkills.filter(s => 
    normalizedJobSkills.some(j => j.includes(s) || s.includes(j))
  );
  
  // Calculate score based on coverage of JOB skills
  let hardSkillsScore = 50; // Base score
  if (job.skills.length > 0) {
    hardSkillsScore = Math.round((matches.length / job.skills.length) * 100);
    // Boost score because exact string matching is hard
    hardSkillsScore = Math.min(hardSkillsScore + 30, 100); 
  }

  // 2. Experience (Numeric comparison)
  let experienceScore = 0;
  if (candidate.experienceYears >= job.yearsExperience) {
    experienceScore = 100;
  } else {
    experienceScore = Math.round((candidate.experienceYears / Math.max(job.yearsExperience, 1)) * 100);
  }

  // 3. Location (Substring match)
  let locationScore = 10;
  const jobCity = job.location.split(',')[0].trim().toLowerCase();
  const candidateCity = candidate.location.split(',')[0].trim().toLowerCase();
  
  if (job.location.includes('Remote') && candidate.location.includes('Remote')) locationScore = 100;
  else if (candidateCity === jobCity) locationScore = 100;
  else if (job.location.includes('MN') && candidate.location.includes('MN')) locationScore = 60; // Same state

  // 4. Soft Skills & Certs (Randomized for Mock + Title Relevance)
  // If the job title words appear in candidate title, boost soft skills (proxy for "culture fit")
  const titleMatch = job.title.toLowerCase().split(' ').some(w => candidate.title.toLowerCase().includes(w));
  
  const softSkillsScore = titleMatch ? 85 + Math.floor(Math.random() * 15) : 60 + Math.floor(Math.random() * 30);
  const certificationsScore = 50 + Math.floor(Math.random() * 50);

  // Calculate Weighted Final Score
  const finalScore = Math.round(
    (hardSkillsScore * DEFAULT_WEIGHTS.hardSkills) +
    (experienceScore * DEFAULT_WEIGHTS.experience) +
    (softSkillsScore * DEFAULT_WEIGHTS.softSkills) +
    (certificationsScore * DEFAULT_WEIGHTS.certifications) +
    (locationScore * DEFAULT_WEIGHTS.location)
  );

  // Derive Mock Strengths
  const strengths: string[] = [];
  if (hardSkillsScore >= 80) strengths.push("Tech Match");
  if (experienceScore >= 90) strengths.push("High Exp");
  if (softSkillsScore >= 85) strengths.push("Culture Fit");
  if (locationScore === 100) strengths.push("Local Candidate");
  if (titleMatch) strengths.push("Role Aligned");

  return {
    candidateId: candidate.id, // Or Job ID in reverse context
    score: finalScore,
    reasoning: `Analysis based on matching ${matches.length} skills and ${candidate.experienceYears} years of experience.`,
    breakdown: {
      hardSkills: hardSkillsScore,
      experience: experienceScore,
      softSkills: softSkillsScore,
      certifications: certificationsScore,
      location: locationScore
    },
    strengths: strengths.slice(0, 3) // Limit to 3
  };
};

// --- Public Services ---

/**
 * Parses a resume file (Simulated).
 * Returns a static profile after a delay.
 */
export const parseResumeWithAI = async (file: File): Promise<Candidate> => {
  if (!file || file.size === 0) {
    throw new ValidationError('The selected file is empty. Please choose a resume file.');
  }
  if (file.size > MAX_RESUME_BYTES) {
    throw new ValidationError('Resume is larger than the 5MB limit. Please upload a smaller file.');
  }

  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 2000));

  return getMockProfileForFile(file.name);
};

export const rankCandidatesWithAI = async (
  job: Job, 
  candidates: Candidate[], 
  weights: ScoringWeights = DEFAULT_WEIGHTS
): Promise<MatchResult[]> => {
  if (!job) throw new ValidationError('Cannot rank candidates without a job.');

  // Simulate processing time based on number of candidates
  await new Promise(resolve => setTimeout(resolve, 800));

  return candidates.map(c => mockSingleScore(job, c)).sort((a, b) => b.score - a.score);
};

export interface JobMatchResult extends MatchResult {
  jobId: string;
}

/**
 * Reverse Matching: Scores one Candidate against multiple Jobs.
 */
export const rankJobsForCandidate = async (
  candidate: Candidate,
  jobs: Job[],
  weights: ScoringWeights = DEFAULT_WEIGHTS
): Promise<JobMatchResult[]> => {
  if (!candidate) throw new ValidationError('Cannot rank jobs without a candidate profile.');

  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 1500));

  return jobs.map(job => {
    const score = mockSingleScore(job, candidate);
    return { 
      ...score, 
      jobId: job.id, 
      candidateId: candidate.id 
    };
  }).sort((a, b) => b.score - a.score);
};