import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { parseResumeWithAI, rankCandidatesWithAI, rankJobsForCandidate } from '../services/geminiService';
import { makeCandidate, makeJob } from './factories';

const runWithTimers = async <T>(promise: Promise<T>): Promise<T> => {
  await vi.runAllTimersAsync();
  return promise;
};

describe('geminiService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Remove randomness from the soft skill / certification components.
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('parseResumeWithAI', () => {
    it('derives the candidate name from the file name', async () => {
      const file = new File(['resume'], 'john_doe.pdf', { type: 'application/pdf' });

      const candidate = await runWithTimers(parseResumeWithAI(file));

      expect(candidate.name).toBe('John doe');
      expect(candidate.title).toBe('Logistics Specialist');
      expect(candidate.skills).toContain('Forklift');
      expect(candidate.experienceYears).toBe(4);
    });

    it('replaces dashes in the file name with spaces', async () => {
      const candidate = await runWithTimers(parseResumeWithAI(new File([''], 'jane-vance.docx')));

      expect(candidate.name).toBe('Jane vance');
    });

    it('falls back to a default name when the file name is too short', async () => {
      const candidate = await runWithTimers(parseResumeWithAI(new File([''], 'ab.pdf')));

      expect(candidate.name).toBe('Alex Mercer');
    });
  });

  describe('rankCandidatesWithAI', () => {
    it('scores a perfectly aligned candidate using the default weights', async () => {
      const job = makeJob();
      const candidate = makeCandidate();

      const [result] = await runWithTimers(rankCandidatesWithAI(job, [candidate]));

      expect(result.candidateId).toBe(candidate.id);
      expect(result.breakdown).toEqual({
        hardSkills: 100,
        experience: 100,
        softSkills: 85,
        certifications: 50,
        location: 100,
      });
      // 100*.35 + 100*.25 + 85*.20 + 50*.10 + 100*.10
      expect(result.score).toBe(92);
      expect(result.reasoning).toBe('Analysis based on matching 2 skills and 4 years of experience.');
    });

    it('caps strengths at three entries', async () => {
      const [result] = await runWithTimers(rankCandidatesWithAI(makeJob(), [makeCandidate()]));

      expect(result.strengths).toEqual(['Tech Match', 'High Exp', 'Culture Fit']);
    });

    it('prorates experience when the candidate is under-experienced', async () => {
      const job = makeJob({ yearsExperience: 8 });
      const candidate = makeCandidate({ experienceYears: 2 });

      const [result] = await runWithTimers(rankCandidatesWithAI(job, [candidate]));

      expect(result.breakdown.experience).toBe(25);
      expect(result.strengths).not.toContain('High Exp');
    });

    it('avoids dividing by zero when the job requires no experience', async () => {
      const job = makeJob({ yearsExperience: 0 });
      const candidate = makeCandidate({ experienceYears: 0 });

      const [result] = await runWithTimers(rankCandidatesWithAI(job, [candidate]));

      expect(result.breakdown.experience).toBe(100);
    });

    it('uses the base hard skills score when the job lists no skills', async () => {
      const job = makeJob({ skills: [] });

      const [result] = await runWithTimers(rankCandidatesWithAI(job, [makeCandidate()]));

      expect(result.breakdown.hardSkills).toBe(50);
    });

    it('boosts partial skill overlap by thirty points', async () => {
      const job = makeJob({ skills: ['Forklift', 'SAP', 'Safety', 'Welding'] });
      const candidate = makeCandidate({ skills: ['Forklift', 'SAP'] });

      const [result] = await runWithTimers(rankCandidatesWithAI(job, [candidate]));

      // 2 of 4 job skills matched -> 50, boosted by 30.
      expect(result.breakdown.hardSkills).toBe(80);
    });

    it('scores remote candidates against remote jobs as a full location match', async () => {
      const job = makeJob({ location: 'Remote, US' });
      const candidate = makeCandidate({ location: 'Remote' });

      const [result] = await runWithTimers(rankCandidatesWithAI(job, [candidate]));

      expect(result.breakdown.location).toBe(100);
    });

    it('gives a partial location score for same-state candidates', async () => {
      const job = makeJob({ location: 'Minneapolis, MN' });
      const candidate = makeCandidate({ location: 'Duluth, MN' });

      const [result] = await runWithTimers(rankCandidatesWithAI(job, [candidate]));

      expect(result.breakdown.location).toBe(60);
    });

    it('gives a minimal location score for unrelated locations', async () => {
      const job = makeJob({ location: 'Boise, ID' });
      const candidate = makeCandidate({ location: 'Las Vegas, NV' });

      const [result] = await runWithTimers(rankCandidatesWithAI(job, [candidate]));

      expect(result.breakdown.location).toBe(10);
      expect(result.strengths).not.toContain('Local Candidate');
    });

    it('lowers soft skills and drops role alignment when titles do not overlap', async () => {
      const job = makeJob({ title: 'CNC Programmer' });
      const candidate = makeCandidate({ title: 'Executive Assistant' });

      const [result] = await runWithTimers(rankCandidatesWithAI(job, [candidate]));

      expect(result.breakdown.softSkills).toBe(60);
      expect(result.strengths).not.toContain('Role Aligned');
    });

    it('returns candidates sorted by descending score', async () => {
      const job = makeJob();
      const strong = makeCandidate({ id: 'strong' });
      const weak = makeCandidate({
        id: 'weak',
        title: 'Executive Assistant',
        location: 'Las Vegas, NV',
        skills: ['Calendaring'],
        experienceYears: 1,
      });

      const results = await runWithTimers(rankCandidatesWithAI(job, [weak, strong]));

      expect(results.map(r => r.candidateId)).toEqual(['strong', 'weak']);
      expect(results[0].score).toBeGreaterThan(results[1].score);
    });

    it('returns an empty list when there are no candidates', async () => {
      const results = await runWithTimers(rankCandidatesWithAI(makeJob(), []));

      expect(results).toEqual([]);
    });
  });

  describe('rankJobsForCandidate', () => {
    it('tags each result with its job id and the candidate id', async () => {
      const candidate = makeCandidate();
      const jobs = [makeJob({ id: 'job-a' }), makeJob({ id: 'job-b' })];

      const results = await runWithTimers(rankJobsForCandidate(candidate, jobs));

      expect(results).toHaveLength(2);
      expect(results.map(r => r.jobId).sort()).toEqual(['job-a', 'job-b']);
      expect(results.every(r => r.candidateId === candidate.id)).toBe(true);
    });

    it('sorts jobs by descending match score', async () => {
      const candidate = makeCandidate();
      const bestFit = makeJob({ id: 'best' });
      const poorFit = makeJob({
        id: 'poor',
        title: 'CNC Programmer',
        location: 'Las Vegas, NV',
        skills: ['Mastercam', 'GD&T', 'Welding'],
        yearsExperience: 10,
      });

      const results = await runWithTimers(rankJobsForCandidate(candidate, [poorFit, bestFit]));

      expect(results.map(r => r.jobId)).toEqual(['best', 'poor']);
    });

    it('returns an empty list when there are no jobs', async () => {
      const results = await runWithTimers(rankJobsForCandidate(makeCandidate(), []));

      expect(results).toEqual([]);
    });
  });
});
