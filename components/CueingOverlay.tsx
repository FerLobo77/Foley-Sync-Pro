
import React, { useState, useEffect } from 'react';
import { SoundEvent } from '../types';

interface CueingOverlayProps {
  currentTime: number;
  events: SoundEvent[];
}

const CUE_DURATION = 3; // seconds

const CueingOverlay: React.FC<CueingOverlayProps> = ({ currentTime, events }) => {
  const [activeCue, setActiveCue] = useState<{ event: SoundEvent; startTime: number } | null>(null);
  const [showPunch, setShowPunch] = useState(false);

  useEffect(() => {
    let nextEvent: SoundEvent | undefined;
    for (const event of events) {
      if (event.timestamp > currentTime) {
        nextEvent = event;
        break;
      }
    }

    if (nextEvent) {
      const timeUntilEvent = nextEvent.timestamp - currentTime;
      
      // Punch logic: Flash when we hit the timestamp
      if (Math.abs(timeUntilEvent) < 0.05) {
        setShowPunch(true);
        setTimeout(() => setShowPunch(false), 100);
      }

      if (timeUntilEvent > 0 && timeUntilEvent <= CUE_DURATION) {
        if (!activeCue || activeCue.event.timestamp !== nextEvent.timestamp) {
          setActiveCue({ event: nextEvent, startTime: currentTime });
        }
      } else {
        setActiveCue(null);
      }
    } else {
      setActiveCue(null);
    }
  }, [currentTime, events, activeCue]);

  const elapsedTime = activeCue ? currentTime - activeCue.startTime : 0;
  const progress = activeCue ? (elapsedTime / CUE_DURATION) * 100 : 0;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      {/* Streamer Bar */}
      {activeCue && (
        <div 
          className="absolute top-0 bottom-0 h-full w-1 bg-brand-primary shadow-[0_0_20px_rgba(255,78,0,0.8)]"
          style={{ 
              left: `${progress}%`,
              transition: 'left 50ms linear'
          }}
        >
          <div className="absolute top-4 left-4 bg-brand-primary/20 border border-brand-primary/40 px-2 py-1 rounded text-[10px] font-mono text-white uppercase tracking-widest backdrop-blur-sm">
            Cue: {activeCue.event.category}
          </div>
        </div>
      )}

      {/* Punch Flash */}
      {showPunch && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-32 h-32 bg-white rounded-full animate-ping opacity-50"></div>
          <div className="absolute w-24 h-24 bg-white rounded-full opacity-80 scale-150"></div>
        </div>
      )}
    </div>
  );
};

export default CueingOverlay;
