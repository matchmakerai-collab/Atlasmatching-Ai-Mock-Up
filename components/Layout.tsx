import React, { useState, useEffect } from 'react';
import { Briefcase, UploadCloud, X, Loader2, CheckCircle2, FileText, LogOut, Sparkles, LayoutGrid } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { getCurrentUser, uploadResume, clearCurrentUser } from '../services/dataService';
import { Candidate } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<Candidate | null>(null);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'success'>('idle');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const validateResumeFile = (file: File): string | null => {
    const extension = file.name.split('.').pop()?.toLowerCase();
    const allowedMimeTypes: Record<string, string> = {
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      txt: 'text/plain',
    };

    if (!extension || !Object.prototype.hasOwnProperty.call(allowedMimeTypes, extension)) {
      return 'Please select a PDF, DOC, DOCX, or TXT file.';
    }
    if (file.type && file.type !== allowedMimeTypes[extension]) {
      return 'The selected file type does not match its extension.';
    }
    if (file.size > 5 * 1024 * 1024) {
      return 'Please select a file smaller than 5MB.';
    }
    return null;
  };

  useEffect(() => {
    const currentUser = getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
  }, [location.pathname]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateResumeFile(file);
    if (validationError) {
      setSelectedFile(null);
      setUploadError(validationError);
      e.target.value = '';
      return;
    }

    setUploadError(null);
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    const validationError = validateResumeFile(selectedFile);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setUploadError(null);
    setUploadState('uploading');
    try {
      const profile = await uploadResume(selectedFile);
      setUser(profile);
      setUploadState('success');
      setTimeout(() => {
        setIsModalOpen(false);
        setUploadState('idle');
        setSelectedFile(null);
        navigate('/my-matches');
      }, 1500);
    } catch (error) {
      console.error("Upload failed", error);
      setUploadState('idle');
    }
  };

  const handleSignOut = () => {
    clearCurrentUser();
    setUser(null);
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-midnight-50 text-midnight-900 selection:bg-emerald-500/30">
      <header className="bg-white/80 backdrop-blur-md border-b border-midnight-200 sticky top-0 z-40 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-midnight-900 rounded-md flex items-center justify-center shadow-lg">
              <LayoutGrid className="text-emerald-500 w-5 h-5" />
            </div>
            <span className="text-xl font-black text-midnight-900 tracking-tighter uppercase">
              Atlas<span className="text-emerald-500">Matcher</span>
            </span>
          </Link>

          <div className="flex items-center gap-6">
             {user && (
               <div className="flex items-center gap-4">
                 <Link to="/my-matches" className="hidden sm:flex items-center gap-1.5 text-sm font-bold text-emerald-600 hover:text-emerald-700">
                   <Sparkles className="w-4 h-4" />
                   My Matches
                 </Link>
                 <div className="h-4 w-px bg-midnight-200 hidden sm:block" />
                 <div className="text-right hidden sm:block">
                   <p className="text-[10px] text-midnight-400 font-bold uppercase tracking-wider">Session</p>
                   <p className="text-xs font-bold text-midnight-800 leading-none">{user.name}</p>
                 </div>
                 <button onClick={handleSignOut} className="text-midnight-400 hover:text-red-500 transition-colors">
                   <LogOut className="w-4 h-4" />
                 </button>
               </div>
             )}
             
             {!user && (
               <button 
                 onClick={() => setIsModalOpen(true)}
                 className="bg-midnight-900 hover:bg-midnight-800 text-white px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest shadow-xl transition-all flex items-center gap-2"
               >
                 <UploadCloud className="w-4 h-4" />
                 Analyze Resume
               </button>
             )}
          </div>
        </div>
      </header>

      <main className="flex-grow">
        {children}
      </main>

      <footer className="bg-midnight-950 text-midnight-400 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            <div className="col-span-1 md:col-span-1">
              <h3 className="text-white font-black text-lg mb-4 tracking-tighter uppercase">Atlas<span className="text-emerald-500">Matcher</span></h3>
              <p className="text-sm leading-relaxed font-medium">
                The next generation of intelligent staffing. We bridge the gap between human potential and organizational excellence.
              </p>
            </div>
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-widest mb-4">Talent</h4>
              <ul className="space-y-3 text-sm">
                <li><Link to="/" className="hover:text-emerald-500 transition-colors">Find Opportunities</Link></li>
                <li><button onClick={() => !user && setIsModalOpen(true)} className="hover:text-emerald-500 transition-colors">AI Analysis</button></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-widest mb-4">Enterprise</h4>
              <ul className="space-y-3 text-sm">
                <li><a href="#" className="hover:text-emerald-500 transition-colors">Post Opening</a></li>
                <li><a href="#" className="hover:text-emerald-500 transition-colors">Partnership</a></li>
              </ul>
            </div>
             <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-widest mb-4">Support</h4>
              <p className="text-sm">1-800-MATCHER</p>
              <p className="text-sm mt-2 font-bold text-emerald-500">support@atlasmatcher.io</p>
            </div>
          </div>
          <div className="border-t border-midnight-900 pt-8 flex flex-col md:flex-row justify-between items-center text-[11px] font-bold uppercase tracking-widest">
            <p>&copy; 2024 ATLASMATCHER TECHNOLOGIES. ALL RIGHTS RESERVED.</p>
            <div className="flex gap-6 mt-4 md:mt-0">
               <a href="#" className="hover:text-white">Privacy</a>
               <a href="#" className="hover:text-white">Terms</a>
            </div>
          </div>
        </div>
      </footer>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight-950/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 relative border border-midnight-200">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-6 right-6 text-midnight-400 hover:text-midnight-900">
              <X className="w-5 h-5" />
            </button>
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <FileText className="w-8 h-8 text-emerald-500" />
              </div>
              <h2 className="text-2xl font-black text-midnight-900 tracking-tight">RESUME ANALYSIS</h2>
              <p className="text-sm text-midnight-400 mt-2 font-medium">Extracting deep metrics for optimal matching.</p>
            </div>
            {uploadState === 'success' ? (
               <div className="text-center py-12">
                 <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4 animate-bounce" />
                 <h3 className="text-lg font-bold text-midnight-900 uppercase">Analysis Complete</h3>
                 <p className="text-midnight-400 text-sm mt-2">Syncing with active database...</p>
               </div>
            ) : uploadState === 'uploading' ? (
              <div className="text-center py-12">
                <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mx-auto mb-6" />
                <h3 className="text-lg font-bold text-midnight-900 uppercase tracking-widest">Neural Parsing...</h3>
                <p className="text-midnight-400 text-sm mt-2">Mapping skills to market demand.</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all ${
                    selectedFile ? 'border-emerald-500 bg-emerald-50/30' : 'border-midnight-100 hover:border-emerald-500'
                  }`}>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    className="hidden"
                    id="resume-upload"
                    onChange={handleFileSelect}
                  />
                  <label htmlFor="resume-upload" className="cursor-pointer flex flex-col items-center">
                    {selectedFile ? (
                      <>
                        <FileText className="w-10 h-10 text-emerald-500 mb-3" />
                        <span className="font-bold text-midnight-900 text-sm">{selectedFile.name}</span>
                        <span className="text-emerald-600 text-[10px] font-black uppercase mt-4">Change File</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="w-8 h-8 text-midnight-200 mb-4" />
                        <span className="text-sm font-bold text-midnight-800">DROP RESUME HERE</span>
                        <span className="text-[10px] text-midnight-400 mt-2 font-bold">PDF, DOCX, TXT UP TO 5MB</span>
                      </>
                    )}
                  </label>
                </div>
                {uploadError && (
                  <p className="text-sm font-bold text-red-600" role="alert">{uploadError}</p>
                )}
                <button onClick={handleUpload} disabled={!selectedFile}
                  className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-midnight-100 disabled:text-midnight-300 text-white font-black py-4 rounded-xl transition-all shadow-xl shadow-emerald-500/20 uppercase tracking-widest text-xs"
                >
                  Start Deep Analysis
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;