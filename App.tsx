
import React, { useState, useRef } from 'react';
import { AnalysisStatus, AnalysisType, SoundEvent } from './types';
import VideoUploader from './components/VideoUploader';
import VideoPlayer from './components/VideoPlayer';
import Timeline from './components/Timeline';
import EventList from './components/EventList';
import AddEventModal from './components/AddEventModal';
import useVideoProcessor from './hooks/useVideoProcessor';
import { formatTimecode } from './src/utils/timecode';
import { FilmIcon, SoundIcon, PlusIcon, DownloadIcon, GoogleDriveIcon } from './components/Icons';

export default function App() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isAddEventModalOpen, setIsAddEventModalOpen] = useState(false);
  const [selectedAnalysisType, setSelectedAnalysisType] = useState<AnalysisType>(AnalysisType.FOLEY);
  const [analysisStartTime, setAnalysisStartTime] = useState<number>(0);
  const [analysisEndTime, setAnalysisEndTime] = useState<number>(0);
  const [isGoogleAuthenticated, setIsGoogleAuthenticated] = useState(false);
  const [isSavingToDrive, setIsSavingToDrive] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);

  const {
    status,
    progress,
    foleyEvents,
    setFoleyEvents,
    calibration,
    analyzeVideo,
    calibrateVideo,
    error
  } = useVideoProcessor();

  const handleFileChange = async (file: File) => {
    setVideoFile(file);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setCurrentTime(0);
    setAnalysisStartTime(0);
    setAnalysisEndTime(0);
    
    // Start calibration
    await calibrateVideo(file);
  };

  const handleAnalyzeClick = () => {
    if (videoFile) {
      analyzeVideo(videoFile, selectedAnalysisType, analysisStartTime, analysisEndTime);
    }
  };
  
  const handleScrub = (time: number) => {
    if (videoRef.current) {
        videoRef.current.currentTime = time;
        setCurrentTime(time);
    }
  };

  const handleEventSelect = (time: number) => {
    handleScrub(time);
  };

  const handleLoadedMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
      const duration = e.currentTarget.duration;
      setVideoDuration(duration);
      if (analysisEndTime === 0) {
        // Default to 2 minutes or full duration if shorter
        setAnalysisEndTime(Math.min(120, duration));
      }
  };

  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
      setCurrentTime(e.currentTarget.currentTime);
  };

  const handleManualAddEvent = (description: string, category: string) => {
    const newEvent: SoundEvent = {
        timestamp: currentTime,
        description,
        category,
        type: selectedAnalysisType
    };
    setFoleyEvents(prevEvents => 
        [...prevEvents, newEvent].sort((a, b) => a.timestamp - b.timestamp)
    );
  };

  const handleExportCSV = () => {
    if (foleyEvents.length === 0) return;

    const headers = ['Timecode', 'Description', 'Category', 'Type'];
    const rows = foleyEvents.map(event => [
      formatTimecode(event.timestamp + (calibration?.offsetSeconds || 0)),
      `"${event.description.replace(/"/g, '""')}"`,
      event.category,
      event.type
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${selectedAnalysisType.toLowerCase()}_cues_${videoFile?.name || 'export'}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const checkGoogleAuth = async () => {
    try {
      const res = await fetch('/api/auth/google/status');
      const data = await res.json();
      setIsGoogleAuthenticated(data.isAuthenticated);
    } catch (err) {
      console.error('Failed to check Google auth status', err);
    }
  };

  const handleSaveToDrive = async () => {
    if (foleyEvents.length === 0) return;

    if (!isGoogleAuthenticated) {
      try {
        const res = await fetch('/api/auth/google/url');
        const { url } = await res.json();
        const popup = window.open(url, 'google_auth', 'width=600,height=700');
        if (!popup) {
          alert('Please allow popups to connect to Google Drive');
        }
      } catch (err) {
        console.error('Failed to get Google auth URL', err);
      }
      return;
    }

    setIsSavingToDrive(true);
    try {
      const headers = ['Timecode', 'Description', 'Category', 'Type'];
      const rows = foleyEvents.map(event => [
        formatTimecode(event.timestamp + (calibration?.offsetSeconds || 0)),
        `"${event.description.replace(/"/g, '""')}"`,
        event.category,
        event.type
      ]);
      const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
      const filename = `${selectedAnalysisType.toLowerCase()}_cues_${videoFile?.name || 'export'}.csv`;

      const res = await fetch('/api/drive/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, content: csvContent })
      });

      const data = await res.json();
      if (data.success) {
        alert(`Saved to Drive! View here: ${data.link}`);
      } else {
        throw new Error(data.error);
      }
    } catch (err) {
      console.error('Failed to save to Drive', err);
      alert('Failed to save to Drive. Please try again.');
    } finally {
      setIsSavingToDrive(false);
    }
  };

  useState(() => {
    checkGoogleAuth();
  });

  React.useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        setIsGoogleAuthenticated(true);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);


  return (
    <div className="h-screen bg-brand-bg flex flex-col font-sans selection:bg-brand-primary selection:text-white overflow-hidden">
      <header className="bg-brand-surface border-b border-brand-border p-4 flex items-center justify-between shadow-2xl z-10">
        <div className="flex items-center space-x-4">
          <div className="bg-brand-primary p-2 rounded-lg shadow-lg shadow-brand-primary/20">
            <FilmIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-brand-text tracking-tight uppercase">Foley Sync Pro</h1>
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse"></span>
              <span className="text-[10px] font-mono text-brand-text-muted uppercase tracking-widest">System Ready // AI-Engine Active</span>
            </div>
          </div>
        </div>
        <div className="hidden md:flex items-center space-x-6">
          <div className="text-right">
            <p className="text-[10px] font-mono text-brand-text-muted uppercase tracking-wider">Current Timecode</p>
            <p className="text-xl font-mono text-brand-primary tabular-nums">
              {formatTimecode(currentTime + (calibration?.offsetSeconds || 0))}
            </p>
          </div>
        </div>
      </header>

      <main className="flex-grow overflow-hidden bg-[radial-gradient(circle_at_50%_50%,_rgba(26,29,35,1)_0%,_rgba(15,17,21,1)_100%)]">
        <div className="grid grid-cols-1 md:grid-cols-[380px_1fr] gap-4 h-full w-full p-4">
          {/* Sidebar */}
          <aside className="bg-brand-surface rounded-xl border border-brand-border shadow-xl flex flex-col p-5 overflow-hidden h-full min-h-0">
              <div className="space-y-4 flex flex-col h-full">
                {/* Top Half: Parameters */}
                <div className="space-y-4">
                  <section>
                    <h3 className="text-[10px] font-mono text-brand-text-muted uppercase tracking-widest mb-2">Input Source</h3>
                    <VideoUploader onFileChange={handleFileChange} disabled={status === AnalysisStatus.ANALYZING} />
                  </section>

                  {videoFile && (
                    <div className="space-y-4">
                      <section>
                        <h3 className="text-[10px] font-mono text-brand-text-muted uppercase tracking-widest mb-2">Sync Points</h3>
                        <div className="grid grid-cols-3 gap-1.5">
                          <div className="bg-brand-bg/50 border border-brand-border rounded p-1.5 text-center">
                            <p className="text-[7px] text-brand-text-muted uppercase">Start</p>
                            <p className="text-[9px] font-mono text-brand-primary">{calibration?.startFrameTimestamp !== undefined ? formatTimecode(calibration.startFrameTimestamp + calibration.offsetSeconds) : '--:--:--:--'}</p>
                          </div>
                          <div className="bg-brand-bg/50 border border-brand-border rounded p-1.5 text-center">
                            <p className="text-[7px] text-brand-text-muted uppercase">Bip</p>
                            <p className="text-[9px] font-mono text-brand-primary">{calibration?.bipTimestamp !== undefined ? formatTimecode(calibration.bipTimestamp + calibration.offsetSeconds) : '--:--:--:--'}</p>
                          </div>
                          <div className="bg-brand-bg/50 border border-brand-border rounded p-1.5 text-center">
                            <p className="text-[7px] text-brand-text-muted uppercase">FFOA</p>
                            <p className="text-[9px] font-mono text-brand-primary">{calibration?.ffoaTimestamp !== undefined ? formatTimecode(calibration.ffoaTimestamp + calibration.offsetSeconds) : '--:--:--:--'}</p>
                          </div>
                        </div>
                      </section>

                      <section>
                        <h3 className="text-[10px] font-mono text-brand-text-muted uppercase tracking-widest mb-2">Analysis Mode</h3>
                        <div className="grid grid-cols-2 gap-1.5">
                          {Object.values(AnalysisType).map((type) => (
                            <button
                              key={type}
                              onClick={() => setSelectedAnalysisType(type)}
                              disabled={status === AnalysisStatus.ANALYZING}
                              className={`text-center py-1.5 rounded-md text-[9px] font-mono uppercase tracking-wider border transition-all ${
                                selectedAnalysisType === type 
                                  ? 'bg-brand-primary/10 border-brand-primary text-brand-primary' 
                                  : 'bg-brand-bg/50 border-brand-border text-brand-text-muted hover:border-brand-primary/50'
                              }`}
                            >
                              {type}
                            </button>
                          ))}
                        </div>
                      </section>

                      <section>
                        <h3 className="text-[10px] font-mono text-brand-text-muted uppercase tracking-widest mb-2">Analysis Range</h3>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <label className="text-[8px] text-brand-text-muted uppercase">Start</label>
                              <button 
                                onClick={() => setAnalysisStartTime(currentTime)}
                                className="text-[8px] text-brand-primary uppercase hover:underline"
                              >
                                Set
                              </button>
                            </div>
                            <div className="w-full bg-brand-bg border border-brand-border rounded px-2 py-1 text-[10px] text-brand-text font-mono text-center">
                              {formatTimecode(analysisStartTime)}
                            </div>
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <label className="text-[8px] text-brand-text-muted uppercase">End</label>
                              <button 
                                onClick={() => setAnalysisEndTime(currentTime)}
                                className="text-[8px] text-brand-primary uppercase hover:underline"
                              >
                                Set
                              </button>
                            </div>
                            <div className="w-full bg-brand-bg border border-brand-border rounded px-2 py-1 text-[10px] text-brand-text font-mono text-center">
                              {formatTimecode(analysisEndTime)}
                            </div>
                          </div>
                        </div>
                      </section>
                    </div>
                  )}
                </div>

                {/* Bottom Half: Action & List */}
                <div className="flex-grow flex flex-col min-h-0 pt-4 border-t border-brand-border">
                  {videoFile && (
                    <div className="mb-4">
                      <button
                        onClick={handleAnalyzeClick}
                        disabled={status === AnalysisStatus.ANALYZING}
                        className="w-full bg-brand-primary text-white font-bold py-2 px-4 rounded-lg hover:brightness-110 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-md shadow-brand-primary/20"
                      >
                        <SoundIcon className="w-4 h-4" />
                        <span className="uppercase tracking-wider text-xs">{status === AnalysisStatus.ANALYZING ? 'Processing...' : `Run ${selectedAnalysisType}`}</span>
                      </button>

                      {status === AnalysisStatus.ANALYZING && (
                        <div className="mt-2 space-y-1">
                            <div className="flex justify-between text-[8px] font-mono text-brand-text-muted uppercase">
                              <span>{progress.message}</span>
                              <span>{progress.percentage}%</span>
                            </div>
                            <div className="w-full bg-brand-secondary rounded-full h-1 overflow-hidden">
                                <div className="bg-brand-primary h-full transition-all duration-500 ease-out" style={{ width: `${progress.percentage}%` }}></div>
                            </div>
                        </div>
                      )}

                      {status === AnalysisStatus.ERROR && error && (
                        <div className="mt-2 p-2 bg-red-500/10 border border-red-500/20 rounded-md text-red-400 text-[9px] font-mono">
                          <p>{error}</p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex-grow flex flex-col min-h-0">
                    <div className="flex justify-between items-center mb-2">
                      <div>
                        <h2 className="text-[10px] font-bold text-brand-text uppercase tracking-wider">Cue List</h2>
                        <p className="text-[8px] font-mono text-brand-text-muted uppercase">{foleyEvents.length} Events</p>
                      </div>
                      <div className="flex space-x-1">
                        {foleyEvents.length > 0 && (
                          <>
                            <button
                              onClick={handleSaveToDrive}
                              disabled={isSavingToDrive}
                              className={`p-1.5 rounded-md transition-all border flex items-center justify-center ${
                                isGoogleAuthenticated 
                                  ? 'bg-brand-primary/10 border-brand-primary text-brand-primary hover:bg-brand-primary/20' 
                                  : 'bg-brand-secondary text-brand-text hover:bg-brand-border border-brand-border'
                              }`}
                              title={isGoogleAuthenticated ? "Save to Google Drive" : "Connect Google Drive"}
                            >
                              <GoogleDriveIcon className={`w-3.5 h-3.5 ${isSavingToDrive ? 'animate-pulse' : ''}`} />
                            </button>
                            <button
                              onClick={handleExportCSV}
                              className="p-1.5 bg-brand-secondary text-brand-text rounded-md hover:bg-brand-border transition-colors border border-brand-border"
                              title="Export CSV"
                            >
                              <DownloadIcon className="w-3 h-3" />
                            </button>
                          </>
                        )}
                        {videoUrl && (
                            <button
                                onClick={() => setIsAddEventModalOpen(true)}
                                className="p-1.5 bg-brand-primary text-white rounded-md hover:brightness-110 transition-all shadow-md shadow-brand-primary/20"
                                title="Add Manual Cue"
                            >
                                <PlusIcon className="w-3 h-3" />
                            </button>
                        )}
                      </div>
                    </div>
                    <div className="flex-grow overflow-hidden rounded-lg bg-brand-bg/50 border border-brand-border">
                      <EventList 
                        events={foleyEvents} 
                        onEventSelect={handleEventSelect} 
                        currentTime={currentTime}
                        offsetSeconds={calibration?.offsetSeconds}
                      />
                    </div>
                  </div>
                </div>
              </div>
          </aside>

          {/* Main Content */}
          <section className="flex-grow bg-brand-surface rounded-xl border border-brand-border shadow-2xl flex flex-col overflow-hidden h-full">
            {videoUrl ? (
              <div className="flex-grow flex flex-col relative h-full">
                <div className="flex-grow bg-black flex items-center justify-center overflow-hidden h-full">
                  <VideoPlayer 
                    key={videoUrl}
                    src={videoUrl} 
                    videoRef={videoRef}
                    onLoadedMetadata={handleLoadedMetadata}
                    onTimeUpdate={handleTimeUpdate}
                    events={foleyEvents}
                    currentTime={currentTime}
                  />
                </div>
                <div className="p-6 bg-brand-surface border-t border-brand-border">
                  <div className="mb-4 flex justify-between items-end">
                    <div className="font-mono text-[10px] text-brand-text-muted uppercase tracking-widest">Timeline View</div>
                    <div className="font-mono text-[10px] text-brand-primary uppercase tracking-widest">Sync Locked</div>
                  </div>
                  <Timeline 
                    duration={videoDuration} 
                    currentTime={currentTime} 
                    events={foleyEvents} 
                    onScrub={handleScrub}
                    analysisStartTime={analysisStartTime}
                    analysisEndTime={analysisEndTime}
                    offsetSeconds={calibration?.offsetSeconds}
                  />
                </div>
              </div>
            ) : (
              <div className="flex-grow flex flex-col items-center justify-center text-brand-text-muted p-12 text-center">
                <div className="relative mb-8">
                  <div className="absolute inset-0 bg-brand-primary/20 blur-3xl rounded-full"></div>
                  <FilmIcon className="w-32 h-32 text-brand-secondary relative z-10 opacity-50" />
                </div>
                <h2 className="text-2xl font-bold text-brand-text uppercase tracking-tight mb-2">Initialize Session</h2>
                <p className="max-w-md text-sm leading-relaxed">Upload a video file to begin the AI-assisted spotting process. Our neural engine will identify Foley opportunities and generate a synchronized cue sheet.</p>
              </div>
            )}
          </section>
        </div>
      </main>
      
      <AddEventModal 
        isOpen={isAddEventModalOpen}
        onClose={() => setIsAddEventModalOpen(false)}
        onAddEvent={handleManualAddEvent}
        currentTime={currentTime}
        analysisType={selectedAnalysisType}
      />
    </div>
  );
}
