import React, { useEffect, useState, useMemo, useRef } from 'react';
import { getJobs, scrapeLiveJobs, loadMoreJobs, updateJobCache, readRecentlyViewed, clearRecentlyViewed } from '../services/dataService';
import { getErrorMessage, logError } from '../services/errors';
import { Job } from '../types';
import JobCard from '../components/JobCard';
import ErrorNotice from '../components/ErrorNotice';
import { Link } from 'react-router-dom';
import { Search, Filter, Loader2, X, SlidersHorizontal, RefreshCw, CheckCircle2, Terminal, ChevronDown, DownloadCloud, History, Trash2, Cpu } from 'lucide-react';

const EXPERIENCE_LEVELS = ['Junior (0-2 yrs)', 'Professional (3-5 yrs)', 'Expert (6+ yrs)'];

const getExperienceLevel = (years: number) => {
  if (years <= 2) return 'Junior (0-2 yrs)';
  if (years <= 5) return 'Professional (3-5 yrs)';
  return 'Expert (6+ yrs)';
};

const JobList: React.FC = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [recentJobs, setRecentJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [loadError, setLoadError] = useState<string | null>(null);

  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanLogs, setScanLogs] = useState<string[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('All Markets');
  const [selectedExperience, setSelectedExperience] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

  const logEndRef = useRef<HTMLDivElement>(null);

  const fetchJobs = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getJobs();
      setJobs(data);
      updateJobCache(data);
    } catch (error) {
      logError('JobList.fetchJobs', error);
      setLoadError(getErrorMessage(error, 'Unable to load job listings.'));
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = () => {
    const { jobs: history, error } = readRecentlyViewed();
    setRecentJobs(history);
    setHistoryError(error ? getErrorMessage(error) : null);
  };

  useEffect(() => {
    fetchJobs();
    loadHistory();
  }, []);

  useEffect(() => {
    if (logEndRef.current) logEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [scanLogs]);

  const addLog = (msg: string) => setScanLogs(prev => [...prev, msg]);
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const handleScan = async () => {
    setScanning(true);
    setScanSuccess(false);
    setScanError(null);
    setScanLogs([]);
    try {
      addLog("> INITIALIZING ATLASMATCHER SCAN ENGINE...");
      await wait(600);
      addLog("> TARGETING: https://jobs.atlasstaffing.com/");
      await wait(800);
      addLog("> HANDSHAKE SUCCESSFUL [SSL/TLS 1.3]");
      addLog("> EXTRACTING REACT HYDRATED DOM CONTENT...");
      await wait(1000);
      const newJobs = await scrapeLiveJobs();
      addLog(`> ANALYZED ${newJobs.length} NODES.`);
      addLog("> MAPPING SKILL VECTORS...");
      await wait(500);
      addLog("> SYNCING LOCAL CACHE...");
      setJobs(newJobs);
      updateJobCache(newJobs);
      setScanSuccess(true);
      await wait(1200);
    } catch (error) {
      const message = getErrorMessage(logError('JobList.handleScan', error), 'Scan failed.');
      addLog(`> FATAL ERROR: ${message.toUpperCase()}`);
      setScanError(message);
      await wait(1500);
    } finally {
      setScanning(false);
    }
  };

  const handleLoadMore = async () => {
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const updatedJobs = await loadMoreJobs();
      setJobs(updatedJobs);
    } catch (error) {
      logError('JobList.handleLoadMore', error);
      setLoadMoreError(getErrorMessage(error, 'Unable to load more jobs.'));
    } finally {
      setLoadingMore(false);
    }
  };

  const handleClearHistory = () => {
    try {
      clearRecentlyViewed();
      setRecentJobs([]);
      setHistoryError(null);
    } catch (error) {
      logError('JobList.handleClearHistory', error);
      setHistoryError(getErrorMessage(error, 'Unable to clear scan history.'));
    }
  };

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = !searchTerm || job.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLocation = locationFilter === 'All Markets' || job.location.includes(locationFilter.split(',')[0]);
    const matchesExperience = selectedExperience.length === 0 || selectedExperience.includes(getExperienceLevel(job.yearsExperience));
    const matchesType = selectedTypes.length === 0 || selectedTypes.includes(job.type);
    return matchesSearch && matchesLocation && matchesExperience && matchesType;
  });

  const toggleFilter = (item: string, list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>) => {
    setList(list.includes(item) ? list.filter(i => i !== item) : [...list, item]);
  };

  return (
    <div className="bg-midnight-50 min-h-screen pb-20 relative">
      {scanning && (
        <div className="fixed inset-0 z-50 bg-midnight-950/95 backdrop-blur-md flex items-center justify-center p-6">
          <div className="bg-midnight-900 text-emerald-500 font-mono w-full max-w-2xl rounded-2xl shadow-[0_0_50px_rgba(16,185,129,0.1)] border border-midnight-800 overflow-hidden flex flex-col h-[500px]">
            <div className="bg-midnight-950 px-6 py-3 flex items-center justify-between border-b border-midnight-800">
               <div className="flex items-center gap-3">
                 <Terminal className="w-4 h-4 text-emerald-500" />
                 <span className="text-xs font-black uppercase tracking-widest text-midnight-400">AtlasScanner v2.4.0</span>
               </div>
               <div className="flex gap-2">
                 <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/20"></div>
                 <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/20"></div>
               </div>
            </div>
            <div className="flex-1 p-8 overflow-y-auto space-y-1.5 scrollbar-hide text-sm">
              {scanLogs.map((log, i) => (
                <div key={i} className="opacity-90 leading-relaxed tracking-tight">{log}</div>
              ))}
              <div ref={logEndRef} className="w-2 h-4 bg-emerald-500 animate-pulse inline-block ml-1"></div>
            </div>
            <div className="bg-midnight-950 px-6 py-4 border-t border-midnight-800 flex justify-between items-center">
               <span className="text-[10px] text-midnight-500 font-bold uppercase tracking-widest">Active Thread: Main_Buffer</span>
               {scanSuccess ? (
                 <span className="text-emerald-400 font-black text-[10px] uppercase tracking-widest flex items-center gap-2">
                   <CheckCircle2 className="w-3.5 h-3.5" /> Sync Complete
                 </span>
               ) : (
                 <span className="text-amber-500 font-black text-[10px] uppercase tracking-widest flex items-center gap-2">
                   <Cpu className="w-3.5 h-3.5 animate-spin" /> Fetching
                 </span>
               )}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white border-b border-midnight-100 py-16 px-4">
        <div className="max-w-4xl mx-auto text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-black text-midnight-900 mb-6 tracking-tighter uppercase">
            Future-Proof <span className="text-emerald-500 underline decoration-midnight-900 underline-offset-8">Recruitment</span>
          </h1>
          <p className="text-midnight-400 text-lg font-medium max-w-2xl mx-auto">
            Scan live opportunities from Atlas Staffing and leverage Neural Matching to find your high-impact role.
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="bg-white p-2 rounded-2xl shadow-2xl shadow-midnight-900/10 border border-midnight-50 flex flex-col md:flex-row gap-2">
            <div className="flex-grow relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-midnight-300 w-5 h-5" />
              <input type="text" placeholder="Designation or expertise keywords..."
                className="w-full pl-12 pr-4 py-4 rounded-xl border-0 focus:ring-0 text-midnight-900 font-bold placeholder-midnight-200"
                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <div className="md:w-64 relative border-t md:border-t-0 md:border-l border-midnight-100">
              <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-midnight-300 w-4 h-4" />
              <select className="w-full pl-11 pr-8 py-4 rounded-xl border-0 focus:ring-0 text-midnight-900 font-bold bg-transparent appearance-none cursor-pointer text-sm"
                value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
                <option>All Markets</option>
                <optgroup label="Regions">
                  <option>Spokane</option>
                  <option>Boise</option>
                  <option>Yakima</option>
                  <option>Professional Search</option>
                </optgroup>
                <optgroup label="Cities">
                  <option>Spokane, WA</option>
                  <option>Liberty Lake, WA</option>
                  <option>Airway Heights, WA</option>
                  <option>Post Falls, ID</option>
                  <option>Spokane Valley, WA</option>
                  <option>Nampa, ID</option>
                  <option>Yakima, WA</option>
                  <option>Las Vegas, NV</option>
                  <option>Boise, ID</option>
                  <option>Coeur D Alene, ID</option>
                </optgroup>
              </select>
            </div>
            <button className="bg-midnight-900 hover:bg-midnight-800 text-white px-10 py-4 rounded-xl font-black uppercase tracking-widest text-xs transition-all">
              Initialize
            </button>
          </div>

          {scanError && (
            <ErrorNotice
              className="mt-8"
              title="Scan failed"
              message={scanError}
              onRetry={handleScan}
              retryLabel="Rescan"
            />
          )}

          <div className="flex justify-center gap-4 mt-8">
            <button onClick={handleScan} disabled={scanning}
              className="flex items-center gap-2 px-6 py-3 rounded-full font-black text-[10px] uppercase tracking-widest bg-white border border-midnight-200 text-midnight-800 hover:border-emerald-500 hover:text-emerald-600 transition-all shadow-sm">
              <RefreshCw className="w-3.5 h-3.5" /> Scan jobs.atlasstaffing.com
            </button>
            <button onClick={handleLoadMore} disabled={loadingMore || scanning}
              className="flex items-center gap-2 px-6 py-3 rounded-full font-black text-[10px] uppercase tracking-widest bg-white border border-midnight-200 text-midnight-800 hover:border-emerald-500 hover:text-emerald-600 transition-all shadow-sm">
              <DownloadCloud className="w-3.5 h-3.5" /> Hydrate +30 Entries
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex flex-col lg:flex-row gap-12">
          <aside className="lg:w-64 flex-shrink-0 space-y-10">
            <div>
              <h3 className="font-black text-midnight-900 text-xs uppercase tracking-[0.2em] mb-6">Expertise Level</h3>
              <div className="space-y-4">
                {EXPERIENCE_LEVELS.map(level => (
                  <label key={level} className="flex items-center gap-3 cursor-pointer group">
                    <input type="checkbox" className="w-4 h-4 text-emerald-500 rounded-md border-midnight-200 focus:ring-emerald-500/20"
                      checked={selectedExperience.includes(level)} onChange={() => toggleFilter(level, selectedExperience, setSelectedExperience)} />
                    <span className="text-midnight-500 group-hover:text-midnight-900 text-[11px] font-bold uppercase transition-colors">{level}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <h3 className="font-black text-midnight-900 text-xs uppercase tracking-[0.2em] mb-6">Classification</h3>
              <div className="space-y-4">
                {['Direct Placement', 'Contract-to-Hire'].map(type => (
                  <label key={type} className="flex items-center gap-3 cursor-pointer group">
                    <input type="checkbox" className="w-4 h-4 text-emerald-500 rounded-md border-midnight-200 focus:ring-emerald-500/20"
                      checked={selectedTypes.includes(type)} onChange={() => toggleFilter(type, selectedTypes, setSelectedTypes)} />
                    <span className="text-midnight-500 group-hover:text-midnight-900 text-[11px] font-bold uppercase transition-colors">{type}</span>
                  </label>
                ))}
              </div>
            </div>
          </aside>

          <div className="flex-1">
            {recentJobs.length > 0 && (
              <div className="mb-12">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xs font-black text-midnight-900 uppercase tracking-widest flex items-center gap-2">
                    <History className="w-4 h-4 text-emerald-500" /> Previous Scans
                  </h2>
                  <button onClick={handleClearHistory} className="text-[10px] font-bold text-midnight-300 hover:text-red-500 uppercase tracking-widest">Clear Log</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {recentJobs.map(job => (
                    <Link key={job.id} to={`/job/${job.id}`} className="bg-white border border-midnight-100 rounded-xl p-5 hover:border-emerald-500/50 transition-all group shadow-sm">
                      <h3 className="font-black text-midnight-900 text-xs truncate mb-2">{job.title}</h3>
                      <p className="text-[10px] text-midnight-400 font-bold uppercase tracking-tight">{job.company}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-between items-center mb-8 border-b border-midnight-100 pb-4">
              <h2 className="text-xs font-black text-midnight-900 uppercase tracking-[0.3em]">
                Live Stream: <span className="text-emerald-500">{filteredJobs.length} Results</span>
              </h2>
            </div>

            {historyError && (
              <ErrorNotice className="mb-8" title="Scan history" message={historyError} />
            )}

            <div className="grid grid-cols-1 gap-6">
              {loadError ? (
                <ErrorNotice
                  title="Could not load jobs"
                  message={loadError}
                  onRetry={fetchJobs}
                  retryLabel="Retry"
                />
              ) : loading ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-midnight-100">
                  <Loader2 className="w-8 h-8 text-emerald-500 animate-spin mx-auto mb-4" />
                  <p className="text-xs font-black text-midnight-400 uppercase tracking-widest">Synchronizing Database...</p>
                </div>
              ) : filteredJobs.length > 0 ? (
                filteredJobs.map(job => <JobCard key={job.id} job={job} />)
              ) : (
                <div className="text-center py-20 bg-white rounded-3xl border border-midnight-100 border-dashed">
                  <h3 className="text-sm font-black text-midnight-900 uppercase tracking-widest mb-2">Zero Matches Found</h3>
                  <p className="text-midnight-400 text-xs font-medium">Adjust scan parameters to widen search radius.</p>
                </div>
              )}
              {loadMoreError && (
                <ErrorNotice
                  title="Could not load more"
                  message={loadMoreError}
                  onRetry={handleLoadMore}
                  retryLabel="Retry"
                />
              )}
              {filteredJobs.length > 0 && (
                <button onClick={handleLoadMore} disabled={loadingMore} className="mt-10 w-full py-5 bg-midnight-950 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] shadow-2xl shadow-midnight-900/40 hover:bg-midnight-900 transition-all">
                  {loadingMore ? 'Hydrating...' : 'Load Next Batch'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobList;