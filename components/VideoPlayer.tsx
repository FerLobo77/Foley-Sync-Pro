
import React from 'react';
import { SoundEvent } from '../types';
import CueingOverlay from './CueingOverlay';

interface VideoPlayerProps {
  src: string;
  videoRef: React.RefObject<HTMLVideoElement>;
  onLoadedMetadata: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  onTimeUpdate: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  events: SoundEvent[];
  currentTime: number;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
    src, 
    videoRef, 
    onLoadedMetadata, 
    onTimeUpdate,
    events,
    currentTime 
}) => {
  const [error, setError] = React.useState<string | null>(null);

  const handleVideoError = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    console.error("Video Error:", video.error);
    if (video.error?.code === 4) {
      setError("Codec Not Supported: Browsers usually don't support Apple ProRes natively. Please use an H.264/MP4 proxy for spotting.");
    } else {
      setError("Error loading video. Please check the file format.");
    }
  };

  return (
    <div className="relative w-full h-full bg-black flex items-center justify-center overflow-hidden">
      {error ? (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center p-8 text-center bg-brand-bg/90">
          <div className="bg-red-500/20 p-4 rounded-full mb-4">
            <svg className="w-12 h-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 15c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-brand-text mb-2">Playback Issue</h3>
          <p className="text-sm text-brand-text-muted max-w-md mb-6">{error}</p>
          <div className="flex gap-4">
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-brand-surface border border-brand-border rounded-lg text-xs uppercase tracking-widest hover:border-brand-primary transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : null}
      <video
        ref={videoRef}
        src={src}
        controls
        onLoadedMetadata={onLoadedMetadata}
        onTimeUpdate={onTimeUpdate}
        onError={handleVideoError}
        className="w-full h-full block object-contain"
        playsInline
      >
        Your browser does not support the video tag.
      </video>
      <CueingOverlay currentTime={currentTime} events={events} />
    </div>
  );
};

export default VideoPlayer;
