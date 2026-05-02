
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AppTab, UserCV, JobOpportunity, SearchResult, ApplicationStatus, AlertSettings, Notification, ClippedJob } from './types';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import JobCard from './components/JobCard';
import TailorLab from './components/TailorLab';
chrome.runtime.sendMessage(
    {
      type: "ANALYZE_CV",
      payload: { cv }
    },
    response => {
      console.log(response)
    }
)
chrome.runtime.sendMessage(
    {
      type: "PROCESS_CLIPPED_JOB",
      payload: { jobText }
    },
    response => {
      console.log(response)
    }
)


async function testGemini() {
  const model = genAI.getGenerativeModel({ model: "gemini-pro" })
  const result = await model.generateContent("Hello")
  console.log(result.response.text())
}

testGemini()




const App: React.FC = () => {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
        (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.DASHBOARD);
  const [cv, setCv] = useState<UserCV | null>(null);
  const [cvText, setCvText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [jobs, setJobs] = useState<JobOpportunity[]>([]);
  const [clips, setClips] = useState<ClippedJob[]>([]);
  const [isProcessingClip, setIsProcessingClip] = useState(false);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'match'>('match');
  const [savedJobs, setSavedJobs] = useState<string[]>([]);
  const [tailorJob, setTailorJob] = useState<JobOpportunity | null>(null);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Load and sync extension state
  useEffect(() => {
    const loadState = () => {
      // Load CV
      const savedCv = localStorage.getItem('intern_track_cv');
      if (savedCv) setCv(JSON.parse(savedCv));

      // Load Processed Jobs
      const savedJobsData = localStorage.getItem('ig_jobs');
      if (savedJobsData) setJobs(JSON.parse(savedJobsData));

      // Load Saved State
      const savedList = localStorage.getItem('ig_saved_jobs');
      if (savedList) setSavedJobs(JSON.parse(savedList));

      // Load Clips (Extension Storage or LocalStorage)
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(['ig_clipped_jobs'], (result) => {
          if (result.ig_clipped_jobs) setClips(result.ig_clipped_jobs);
        });
      } else {
        const rawClips = localStorage.getItem('ig_clipped_jobs');
        if (rawClips) setClips(JSON.parse(rawClips));
      }
    };

    loadState();

    // Listener for storage changes (Chrome Extension API)
    const storageListener = (changes: any) => {
      if (changes.ig_clipped_jobs) {
        setClips(changes.ig_clipped_jobs.newValue || []);
      }
    };

    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.onChanged.addListener(storageListener);
    }

    // Fallback polling for preview mode
    const interval = setInterval(() => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        const rawClips = localStorage.getItem('ig_clipped_jobs');
        if (rawClips) {
          const parsed = JSON.parse(rawClips);
          if (parsed.length !== clips.length) setClips(parsed);
        }
      }
    }, 1500);

    return () => {
      clearInterval(interval);
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.onChanged.removeListener(storageListener);
      }
    };
  }, [clips.length]);

  const handleCvUpload = async () => {
    if (!cvText.trim()) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeCV(cvText);
      setCv(result);
      localStorage.setItem('intern_track_cv', JSON.stringify(result));
      setActiveTab(AppTab.DASHBOARD);
    } catch (error) {
      console.error("Error analyzing CV:", error);
      alert("Failed to analyze CV. Please check your API key.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const importClip = async (clip: ClippedJob) => {
    if (!cv) {
      alert("Upload your CV first to calculate match scores!");
      setActiveTab(AppTab.CV_PROFILE);
      return;
    }
    setIsProcessingClip(true);
    try {
      const job = await processClippedJob(clip, cv);
      const updatedJobs = [job, ...jobs];
      setJobs(updatedJobs);
      localStorage.setItem('ig_jobs', JSON.stringify(updatedJobs));
      
      // Update clips in storage
      const updatedClips = clips.filter(c => c.id !== clip.id);
      setClips(updatedClips);
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ ig_clipped_jobs: updatedClips });
      } else {
        localStorage.setItem('ig_clipped_jobs', JSON.stringify(updatedClips));
      }
    } catch (error) {
      console.error("Error importing clip:", error);
    } finally {
      setIsProcessingClip(false);
    }
  };

  const toggleSaveJob = (id: string) => {
    const updated = savedJobs.includes(id) ? savedJobs.filter(jid => jid !== id) : [...savedJobs, id];
    setSavedJobs(updated);
    localStorage.setItem('ig_saved_jobs', JSON.stringify(updated));
  };

  const handleUpdateStatus = (id: string, status: ApplicationStatus) => {
    const updated = jobs.map(job => 
      job.id === id ? { ...job, status: status, isApplied: status !== 'Interested' } : job
    );
    setJobs(updated);
    localStorage.setItem('ig_jobs', JSON.stringify(updated));
  };

  const sortedJobs = useMemo(() => {
    return [...jobs].sort((a, b) => {
      if (sortOrder === 'match') return b.matchScore - a.matchScore;
      if (sortOrder === 'newest') return b.postedAt - a.postedAt;
      return a.postedAt - b.postedAt;
    });
  }, [jobs, sortOrder]);

  const renderContent = () => {
    switch (activeTab) {
      case AppTab.DASHBOARD:
        return (
          <div className="space-y-12 max-w-6xl mx-auto">
            <Dashboard 
              cv={cv} 
              jobs={sortedJobs} 
              sortOrder={sortOrder} 
              onSortChange={setSortOrder}
              onSaveJob={toggleSaveJob}
              onUpdateStatus={handleUpdateStatus}
              onTailorJob={setTailorJob}
              savedJobs={savedJobs}
            />

            {clips.length > 0 && (
              <section className="animate-in slide-in-from-bottom-6 duration-700 bg-white dark:bg-slate-900/50 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center">
                      <i className="fas fa-paperclip text-xl"></i>
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-slate-900 dark:text-white">Daily Clips</h3>
                      <p className="text-sm text-slate-500">Collected from LinkedIn & Indeed. Process them to see match scores.</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      if (typeof chrome !== 'undefined' && chrome.storage) {
                        chrome.storage.local.set({ ig_clipped_jobs: [] });
                      } else {
                        localStorage.setItem('ig_clipped_jobs', '[]');
                        setClips([]);
                      }
                    }}
                    className="px-4 py-2 text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-colors uppercase tracking-widest"
                  >
                    Clear All
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {clips.map(clip => (
                    <div key={clip.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between group hover:border-indigo-500 transition-all shadow-sm hover:shadow-xl">
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white mb-1 line-clamp-1">{clip.title}</h4>
                        <p className="text-xs text-slate-500 mb-4">{clip.company}</p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-600 font-mono mb-4 line-clamp-2 italic">"{clip.description.substring(0, 100)}..."</p>
                      </div>
                      <button 
                        onClick={() => importClip(clip)}
                        disabled={isProcessingClip}
                        className="w-full py-3 bg-indigo-600 text-white rounded-2xl text-xs font-bold hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 active:scale-95"
                      >
                        {isProcessingClip ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-sparkles"></i>}
                        Analyze Match with Gemini
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        );
      
      case AppTab.CV_PROFILE:
        return (
          <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <header>
              <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">Professional Profile</h2>
              <p className="text-slate-500 dark:text-slate-400 mt-1">Your data is stored locally. We use Gemini to parse your experience.</p>
            </header>
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
               <textarea
                  className="w-full h-96 p-8 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-3xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-600 dark:text-slate-300 font-mono text-sm leading-relaxed"
                  placeholder="Paste your CV text here..."
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                />
              <button
                onClick={handleCvUpload}
                disabled={isAnalyzing || !cvText.trim()}
                className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center justify-center gap-3 shadow-xl shadow-indigo-600/20"
              >
                {isAnalyzing ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-brain"></i>}
                Sync & Audit Profile
              </button>
            </div>
          </div>
        );

      case AppTab.TRACKING:
        const appliedJobs = jobs.filter(j => j.status && j.status !== 'Interested');
        return (
          <div className="max-w-5xl mx-auto space-y-8">
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">Active Pipeline</h2>
            {appliedJobs.length > 0 ? (
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {appliedJobs.map(job => (
                  <JobCard key={job.id} job={job} onSave={toggleSaveJob} onUpdateStatus={handleUpdateStatus} onTailor={setTailorJob} isSaved={savedJobs.includes(job.id)} />
                ))}
              </div>
            ) : (
              <div className="py-20 text-center opacity-50">
                <i className="fas fa-folder-open text-5xl mb-4"></i>
                <p>No active applications tracked yet.</p>
              </div>
            )}
          </div>
        );

      case AppTab.SAVED:
        const savedJobItems = jobs.filter(j => savedJobs.includes(j.id));
        return (
          <div className="max-w-5xl mx-auto space-y-8">
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">Watchlist</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {savedJobItems.map(job => (
                <JobCard key={job.id} job={job} onSave={toggleSaveJob} onUpdateStatus={handleUpdateStatus} onTailor={setTailorJob} isSaved={true} />
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pl-64 transition-colors duration-300">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        hasUnreadAlerts={clips.length > 0}
        darkMode={darkMode}
        toggleDarkMode={() => setDarkMode(!darkMode)}
      />
      <main className="p-10 pb-24">{renderContent()}</main>
      
      {tailorJob && cv && (
        <TailorLab job={tailorJob} cv={cv} onClose={() => setTailorJob(null)} onApply={(id) => handleUpdateStatus(id, 'Applied')} />
      )}
    </div>
  );
};

export default App;
