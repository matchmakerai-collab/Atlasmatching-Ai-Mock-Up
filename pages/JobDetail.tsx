import React, { useEffect, useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { getJobById, getCandidatesForJob, addToRecentlyViewed, readCurrentUser } from '../services/dataService';
import { rankCandidatesWithAI } from '../services/geminiService';
import { getErrorMessage, logError } from '../services/errors';
import ErrorNotice from '../components/ErrorNotice';
import { Job, Candidate, MatchResult } from '../types';
import { 
  ArrowLeft, MapPin, DollarSign, Calendar, 
  CheckCircle, Bot, Loader2, ExternalLink,
  BrainCircuit, Sparkles
} from 'lucide-react';

const JobDetail: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  
  const [job, setJob] = useState<Job | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [currentUser, setCurrentUser] = useState<Candidate | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const runAnalysis = async (jobData: Job, candidateData: Candidate[]) => {
    setAnalyzing(true);
    setMatchError(null);
    try {
      setMatches(await rankCandidatesWithAI(jobData, candidateData));
    } catch (error) {
      logError('JobDetail.rankCandidates', error);
      setMatches([]);
      setMatchError(getErrorMessage(error, 'Candidate ranking failed.'));
    } finally {
      setAnalyzing(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    setLoadError(null);

    if (!jobId) {
      setLoadError('No job was specified in the URL.');
      setLoading(false);
      return;
    }

    const { user, error: userError } = readCurrentUser();
    setCurrentUser(user);
    if (userError) logError('JobDetail.readCurrentUser', userError);

    try {
      const jobData = await getJobById(jobId);
      setJob(jobData || null);

      if (jobData) {
        // History is a convenience feature: a storage failure must not block the page.
        try {
          addToRecentlyViewed(jobData);
          setHistoryError(null);
        } catch (error) {
          logError('JobDetail.addToRecentlyViewed', error);
          setHistoryError(getErrorMessage(error, 'Unable to save this job to your history.'));
        }

        // Immediately fetch candidates (Simulating PDL lookup)
        const candidateData = await getCandidatesForJob(jobId);
        setCandidates(candidateData);

        await runAnalysis(jobData, candidateData);
      }
    } catch (error) {
      logError('JobDetail.fetchData', error);
      setLoadError(getErrorMessage(error, 'Unable to load this job.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [jobId]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="bg-gray-50 min-h-screen py-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <ErrorNotice title="Could not load job" message={loadError} onRetry={fetchData} retryLabel="Retry" />
          <Link to="/" className="inline-flex items-center text-gray-500 hover:text-primary font-medium">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Job Listings
          </Link>
        </div>
      </div>
    );
  }

  // If job is not found (e.g., stale URL after reload), redirect to home
  if (!job) {
    return <Navigate to="/" replace />;
  }

  // Helper for score bars
  const ScoreBar = ({ label, score, colorClass = "bg-blue-500" }: { label: string, score: number, colorClass?: string }) => (
    <div className="mb-1">
      <div className="flex justify-between text-[10px] uppercase font-bold text-gray-500 mb-0.5">
        <span>{label}</span>
        <span>{score}%</span>
      </div>
      <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${colorClass}`} style={{ width: `${score}%` }}></div>
      </div>
    </div>
  );

  return (
    <div className="bg-gray-50 min-h-screen py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link to="/" className="inline-flex items-center text-gray-500 hover:text-primary mb-6 transition-colors font-medium">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Job Listings
        </Link>

        {historyError && (
          <ErrorNotice className="mb-6" title="History not saved" message={historyError} />
        )}

        {/* Job Details Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-8">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{job.title}</h1>
              <p className="text-lg text-primary font-medium">{job.company}</p>
            </div>
            <div className="bg-blue-50 text-blue-700 px-4 py-1.5 rounded-full text-sm font-bold">
              {job.type}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 p-6 bg-gray-50 rounded-xl border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg shadow-sm text-gray-400">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">Location</p>
                <p className="font-medium text-gray-900">{job.location}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg shadow-sm text-gray-400">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">Pay Rate</p>
                <p className="font-medium text-gray-900">{job.payRate}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg shadow-sm text-gray-400">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">Posted</p>
                <p className="font-medium text-gray-900">{job.postedDate}</p>
              </div>
            </div>
          </div>

          <div className="prose prose-blue max-w-none text-gray-600 mb-8">
            <h3 className="text-gray-900 text-lg font-bold mb-3">Job Description</h3>
            <p>{job.description}</p>
            
            <h3 className="text-gray-900 text-lg font-bold mt-6 mb-3">Requirements</h3>
            <ul className="space-y-2">
              {job.requirements.map((req, i) => (
                <li key={i} className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-accent mr-3 flex-shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-gray-100 pt-6">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3">Required Skills</h3>
              <div className="flex flex-wrap gap-2">
                {job.skills.map((skill, i) => (
                  <span key={i} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-md text-sm font-medium">
                    {skill}
                  </span>
                ))}
              </div>
          </div>
        </div>

        {/* AI Matches Section */}
        <div className="bg-white rounded-xl shadow-lg border border-indigo-100 overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-2 text-white">
              <Bot className="w-5 h-5" />
              <h3 className="font-bold text-lg">AI Smart Match</h3>
            </div>
            <div className="bg-white/20 text-white text-xs px-2 py-1 rounded font-medium backdrop-blur-sm flex items-center gap-1">
              <BrainCircuit className="w-3 h-3" />
              v2.0
            </div>
          </div>

          <div className="p-4 bg-indigo-50 border-b border-indigo-100">
            <p className="text-xs text-indigo-800 leading-relaxed">
              <span className="font-bold">Enhanced Analysis:</span> Ranking now includes soft skills inference, experience recency, and certification matching.
            </p>
          </div>

          <div className="divide-y divide-gray-100">
            {analyzing ? (
                <div className="p-8 text-center">
                  <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Analyzing deep profile metrics...</p>
                </div>
            ) : matchError ? (
              <div className="p-4">
                <ErrorNotice
                  title="Matching failed"
                  message={matchError}
                  onRetry={() => { void runAnalysis(job, candidates); }}
                  retryLabel="Re-run"
                />
              </div>
            ) : matches.length > 0 ? (
              matches.map((match) => {
                const candidate = candidates.find(c => c.id === match.candidateId);
                if (!candidate) return null;
                
                // Color coding based on score
                let scoreColor = 'text-green-600 bg-green-50 ring-green-100';
                if (match.score < 70) scoreColor = 'text-yellow-600 bg-yellow-50 ring-yellow-100';
                if (match.score < 50) scoreColor = 'text-red-600 bg-red-50 ring-red-100';

                return (
                  <div key={match.candidateId} className="p-4 hover:bg-gray-50 transition-colors group">
                    <div className="flex flex-col md:flex-row gap-6">
                      
                      {/* Left: Score & Profile */}
                      <div className="md:w-1/3 min-w-[250px]">
                        <div className="flex items-start gap-4 mb-3">
                          <div className={`w-14 h-14 rounded-xl flex flex-col items-center justify-center ring-1 ${scoreColor} flex-shrink-0 shadow-sm`}>
                            <span className="text-xl font-extrabold leading-none">{match.score}</span>
                            <span className="text-[9px] uppercase font-bold opacity-75">Match</span>
                          </div>
                          <div className="flex-grow min-w-0">
                            <div className="flex flex-col gap-1 mb-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-bold text-gray-900 truncate leading-tight">{candidate.name}</h4>
                                  <a href={candidate.profileUrl} className="text-gray-400 hover:text-indigo-600 ml-auto" title="View Profile">
                                    <ExternalLink className="w-4 h-4" />
                                  </a>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {match.strengths?.map((tag, i) => (
                                    <span key={i} className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                                      <Sparkles className="w-2.5 h-2.5 mr-1 text-indigo-500" />
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                            </div>
                            <p className="text-xs text-gray-500 mb-1">{candidate.title}</p>
                            <div className="flex items-center text-xs text-gray-400">
                              <MapPin className="w-3 h-3 mr-1" />
                              {candidate.location}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right: Breakdown & Reasoning */}
                      <div className="flex-grow">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3 bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                          <ScoreBar label="Hard Skills" score={match.breakdown.hardSkills} colorClass="bg-blue-500" />
                          <ScoreBar label="Soft Skills" score={match.breakdown.softSkills} colorClass="bg-purple-500" />
                          <ScoreBar label="Experience" score={match.breakdown.experience} colorClass="bg-emerald-500" />
                          <ScoreBar label="Certs" score={match.breakdown.certifications} colorClass="bg-orange-500" />
                        </div>
                        <div className="text-xs text-gray-600 italic relative pl-3 border-l-2 border-indigo-200">
                            "{match.reasoning}"
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-6 text-center text-gray-500 text-sm">
                No matching candidates found.
              </div>
            )}
          </div>
          
          <div className="p-4 bg-gray-50 border-t border-gray-200 text-center">
              {currentUser && (
                  <p className="text-xs text-gray-400">Comparing your profile vs {candidates.length} others</p>
              )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobDetail;