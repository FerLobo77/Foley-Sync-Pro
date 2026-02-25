
import React, { useRef } from 'react';
import { SoundEvent, FoleyCategory, AnalysisType } from '../types';
import { formatTimecode } from '../src/utils/timecode';

interface TimelineProps {
  duration: number;
  currentTime: number;
  events: SoundEvent[];
  onScrub: (time: number) => void;
  analysisStartTime?: number;
  analysisEndTime?: number;
  offsetSeconds?: number;
}

const categoryColorMap: Record<FoleyCategory, string> = {
    [FoleyCategory.FOOTSTEPS]: 'bg-brand-primary',
    [FoleyCategory.PROPS]: 'bg-brand-primary',
    [FoleyCategory.CLOTH]: 'bg-brand-primary',
    [FoleyCategory.OTHER]: 'bg-brand-primary',
};

const Timeline: React.FC<TimelineProps> = ({ 
  duration, 
  currentTime, 
  events, 
  onScrub, 
  analysisStartTime = 0, 
  analysisEndTime = 0,
  offsetSeconds = 0
}) => {
  const timelineRef = useRef<HTMLDivElement>(null);

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (timelineRef.current && duration > 0) {
      const rect = timelineRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const percentage = clickX / rect.width;
      onScrub(duration * percentage);
    }
  };

  const playheadPosition = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="flex flex-col space-y-3">
      <div className="relative h-12 w-full bg-brand-bg/30 rounded-lg border border-brand-border/50 overflow-hidden" ref={timelineRef} onClick={handleTimelineClick}>
        {/* Ruler Marks */}
        <div className="absolute inset-0 flex justify-between px-1 pointer-events-none opacity-20">
          {Array.from({ length: 20 }).map((_, i) => (
            <div key={i} className="h-full w-px bg-brand-text-muted"></div>
          ))}
        </div>

        <div className="absolute top-1/2 -translate-y-1/2 w-full h-px bg-brand-border"></div>
        
        {/* Analysis Range Highlight */}
        {analysisEndTime > 0 && (
          <div 
            className="absolute top-0 h-full bg-brand-primary/10 border-x border-brand-primary/30 pointer-events-none"
            style={{ 
              left: `${(analysisStartTime / duration) * 100}%`, 
              width: `${((analysisEndTime - analysisStartTime) / duration) * 100}%` 
            }}
          >
            <div className="absolute top-1 left-2 text-[8px] font-mono text-brand-primary uppercase opacity-50">Analysis Zone</div>
          </div>
        )}
        
        {events.map((event, index) => {
          const eventPosition = (event.timestamp / duration) * 100;
          return (
            <div
              key={index}
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-1.5 h-6 bg-brand-primary/40 border border-brand-primary/60 cursor-pointer group hover:bg-brand-primary transition-colors"
              style={{ left: `${eventPosition}%` }}
              title={`${event.category}: ${event.description}`}
            >
               <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-max bg-brand-surface border border-brand-border text-brand-text text-[10px] font-mono rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20 shadow-xl">
                {formatTimecode(event.timestamp + offsetSeconds)} // {event.description}
               </div>
            </div>
          );
        })}

        {/* Playhead */}
        <div 
          className="absolute top-0 w-px h-full bg-brand-primary shadow-[0_0_10px_rgba(255,78,0,0.5)] pointer-events-none z-10"
          style={{ left: `${playheadPosition}%` }}
        >
          <div className="absolute -top-1 -left-1.5 w-3 h-3 bg-brand-primary rotate-45 border border-white/20"></div>
        </div>
      </div>
      
      <div className="flex justify-between font-mono text-[10px] text-brand-text-muted uppercase tracking-widest">
        <span className="text-brand-primary">{formatTimecode(currentTime + offsetSeconds)}</span>
        <span>{formatTimecode(duration + offsetSeconds)}</span>
      </div>
    </div>
  );
};

export default Timeline;
