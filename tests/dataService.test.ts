import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  ScrapeError,
  addToRecentlyViewed,
  clearCurrentUser,
  clearRecentlyViewed,
  getCandidatesForJob,
  getCurrentUser,
  getJobById,
  getJobs,
  getRecentlyViewed,
  loadMoreJobs,
  removeFromRecentlyViewed,
  scrapeLiveJobs,
  updateJobCache,
  uploadResume,
} from '../services/dataService';
import { parseResumeWithAI } from '../services/geminiService';
import { makeCandidate, makeJob } from './factories';

vi.mock('../services/geminiService', () => ({
  parseResumeWithAI: vi.fn(),
}));

const parseResumeMock = vi.mocked(parseResumeWithAI);

// Attaches handlers up front so a rejection is never reported as unhandled while
// the fake timers are being drained.
const runWithTimers = <T>(promise: Promise<T>): Promise<T> => {
  const settled = promise.then(
    value => () => value,
    (error: unknown) => () => {
      throw error;
    }
  );
  return vi.runAllTimersAsync().then(() => settled).then(unwrap => unwrap());
};

describe('dataService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    updateJobCache([makeJob({ id: 'seed-1' }), makeJob({ id: 'seed-2' })]);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe('ScrapeError', () => {
    it('defaults to the unknown error type', () => {
      const error = new ScrapeError('boom');

      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe('ScrapeError');
      expect(error.message).toBe('boom');
      expect(error.type).toBe('UNKNOWN');
    });

    it('keeps the explicit error type', () => {
      expect(new ScrapeError('slow down', 'RATE_LIMIT').type).toBe('RATE_LIMIT');
    });
  });

  describe('job cache', () => {
    it('returns the cached jobs', async () => {
      const jobs = await runWithTimers(getJobs());

      expect(jobs.map(j => j.id)).toEqual(['seed-1', 'seed-2']);
    });

    it('finds a cached job by id', async () => {
      await expect(getJobById('seed-2')).resolves.toMatchObject({ id: 'seed-2' });
    });

    it('resolves undefined for an unknown job id', async () => {
      await expect(getJobById('missing')).resolves.toBeUndefined();
    });

    it('replaces the cache contents', async () => {
      updateJobCache([makeJob({ id: 'only' })]);

      await expect(runWithTimers(getJobs())).resolves.toHaveLength(1);
    });
  });

  describe('scrapeLiveJobs', () => {
    it('prepends twenty freshly scraped jobs to the cache', async () => {
      const jobs = await runWithTimers(scrapeLiveJobs());

      expect(jobs).toHaveLength(22);
      expect(jobs.slice(0, 20).every(j => j.isNew)).toBe(true);
      expect(jobs.slice(20).map(j => j.id)).toEqual(['seed-1', 'seed-2']);
    });

    it('retries with backoff after a transient failure', async () => {
      // generateRandomJob is the first thing that touches Math.random, so making it
      // throw simulates the scrape blowing up mid-flight.
      const random = vi.spyOn(Math, 'random').mockImplementationOnce(() => {
        throw new ScrapeError('upstream unavailable', 'NETWORK_ERROR');
      });

      const jobs = await runWithTimers(scrapeLiveJobs());

      expect(jobs).toHaveLength(22);
      random.mockRestore();
    });

    it('gives up after exhausting the retries', async () => {
      const random = vi.spyOn(Math, 'random').mockImplementation(() => {
        throw new ScrapeError('upstream unavailable', 'NETWORK_ERROR');
      });

      await expect(runWithTimers(scrapeLiveJobs())).rejects.toThrow('upstream unavailable');
      random.mockRestore();
    });

    it('does not retry parsing errors', async () => {
      const random = vi.spyOn(Math, 'random').mockImplementation(() => {
        throw new ScrapeError('unexpected markup', 'PARSING_ERROR');
      });

      await expect(runWithTimers(scrapeLiveJobs())).rejects.toMatchObject({ type: 'PARSING_ERROR' });
      expect(random).toHaveBeenCalledTimes(1);
      random.mockRestore();
    });

    it('marks scraped jobs as recently updated and gives them unique ids', async () => {
      const jobs = await runWithTimers(scrapeLiveJobs());
      const scraped = jobs.slice(0, 20);

      expect(new Set(scraped.map(j => j.id)).size).toBe(20);
      expect(scraped.every(j => j.postedDate === 'Recently Updated')).toBe(true);
      expect(scraped.every(j => j.skills.length >= 3)).toBe(true);
      expect(scraped.every(j => /^\$\d+\.00 - \$\d+\.00 \/ hr$/.test(j.payRate))).toBe(true);
    });
  });

  describe('loadMoreJobs', () => {
    it('appends thirty older jobs to the cache', async () => {
      const jobs = await runWithTimers(loadMoreJobs());

      expect(jobs).toHaveLength(32);
      expect(jobs.slice(0, 2).map(j => j.id)).toEqual(['seed-1', 'seed-2']);
      expect(jobs.slice(2).every(j => j.isNew === false)).toBe(true);
      expect(jobs.slice(2).every(j => j.postedDate !== 'Recently Updated')).toBe(true);
    });

    it('accumulates across calls', async () => {
      await runWithTimers(loadMoreJobs());
      const jobs = await runWithTimers(loadMoreJobs());

      expect(jobs).toHaveLength(62);
    });
  });

  describe('recently viewed history', () => {
    it('starts empty', () => {
      expect(getRecentlyViewed()).toEqual([]);
    });

    it('stores the most recently viewed job first', () => {
      addToRecentlyViewed(makeJob({ id: 'a' }));
      addToRecentlyViewed(makeJob({ id: 'b' }));

      expect(getRecentlyViewed().map(j => j.id)).toEqual(['b', 'a']);
    });

    it('moves a re-viewed job to the front without duplicating it', () => {
      addToRecentlyViewed(makeJob({ id: 'a' }));
      addToRecentlyViewed(makeJob({ id: 'b' }));
      addToRecentlyViewed(makeJob({ id: 'a' }));

      expect(getRecentlyViewed().map(j => j.id)).toEqual(['a', 'b']);
    });

    it('keeps at most five entries', () => {
      for (let i = 0; i < 7; i++) addToRecentlyViewed(makeJob({ id: `job-${i}` }));

      expect(getRecentlyViewed().map(j => j.id)).toEqual(['job-6', 'job-5', 'job-4', 'job-3', 'job-2']);
    });

    it('removes a single entry', () => {
      addToRecentlyViewed(makeJob({ id: 'a' }));
      addToRecentlyViewed(makeJob({ id: 'b' }));

      removeFromRecentlyViewed('a');

      expect(getRecentlyViewed().map(j => j.id)).toEqual(['b']);
    });

    it('ignores removal of an unknown entry', () => {
      addToRecentlyViewed(makeJob({ id: 'a' }));

      removeFromRecentlyViewed('nope');

      expect(getRecentlyViewed().map(j => j.id)).toEqual(['a']);
    });

    it('clears the whole history', () => {
      addToRecentlyViewed(makeJob({ id: 'a' }));

      clearRecentlyViewed();

      expect(localStorage.getItem('atlasmatcher_history')).toBeNull();
      expect(getRecentlyViewed()).toEqual([]);
    });

    it('recovers from corrupted stored history', () => {
      localStorage.setItem('atlasmatcher_history', '{not json');

      expect(getRecentlyViewed()).toEqual([]);
    });
  });

  describe('current user', () => {
    it('is null when nothing is stored', () => {
      expect(getCurrentUser()).toBeNull();
    });

    it('recovers from corrupted stored user data', () => {
      localStorage.setItem('atlasmatcher_user', 'not json');

      expect(getCurrentUser()).toBeNull();
    });

    it('persists the parsed profile on resume upload', async () => {
      const profile = makeCandidate({ id: 'parsed' });
      parseResumeMock.mockResolvedValue(profile);
      const file = new File([''], 'resume.pdf');

      await expect(uploadResume(file)).resolves.toEqual(profile);

      expect(parseResumeMock).toHaveBeenCalledWith(file);
      expect(getCurrentUser()).toEqual(profile);
    });

    it('does not persist anything when parsing fails', async () => {
      parseResumeMock.mockRejectedValue(new Error('parse failed'));

      await expect(uploadResume(new File([''], 'resume.pdf'))).rejects.toThrow('parse failed');
      expect(getCurrentUser()).toBeNull();
    });

    it('clears the stored user', async () => {
      parseResumeMock.mockResolvedValue(makeCandidate());
      await uploadResume(new File([''], 'resume.pdf'));

      clearCurrentUser();

      expect(getCurrentUser()).toBeNull();
    });
  });

  describe('getCandidatesForJob', () => {
    it('returns the mock candidate shortlist', async () => {
      const candidates = await runWithTimers(getCandidatesForJob('seed-1'));

      expect(candidates.map(c => c.id)).toEqual(['c1', 'c2']);
      expect(candidates[0]).toMatchObject({ name: 'Alex Sterling', experienceYears: 8 });
    });
  });
});
