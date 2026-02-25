
import React from 'react';
import { SoundEvent, FoleyCategory } from '../types';
import { FootstepsIcon, PropsIcon, ClothIcon, SoundIcon } from './Icons';
import { formatTimecode } from '../src/utils/timecode';

interface EventListProps {
  events: SoundEvent[];
  onEventSelect: (time: number) => void;
  currentTime: number;
  offsetSeconds?: number;
}

const categoryIconMap: Record<FoleyCategory, React.ReactNode> = {
  [FoleyCategory.FOOTSTEPS]: <FootstepsIcon className="w-4 h-4 text-brand-primary" />,
  [FoleyCategory.PROPS]: <PropsIcon className="w-4 h-4 text-brand-primary" />,
  [FoleyCategory.CLOTH]: <ClothIcon className="w-4 h-4 text-brand-primary" />,
  [FoleyCategory.OTHER]: <SoundIcon className="w-4 h-4 text-brand-primary" />,
};

const EventList: React.FC<EventListProps> = ({ events, onEventSelect, currentTime, offsetSeconds = 0 }) => {
    
    const findNextEventIndex = () => {
        return events.findIndex(event => event.timestamp > currentTime);
    };

    const nextEventIndex = findNextEventIndex();

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4 text-center">
        <p className="text-[10px] font-mono text-brand-text-muted uppercase tracking-widest">Waiting for data...</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto custom-scrollbar">
      <div className="divide-y divide-brand-border">
        {events.map((event, index) => {
          const isActive = index === nextEventIndex -1 || (nextEventIndex === -1 && index === events.length - 1 && currentTime >= event.timestamp);
          return (
            <div
              key={index}
              onClick={() => onEventSelect(event.timestamp)}
              className={`flex items-center space-x-4 p-3 cursor-pointer transition-all duration-150 group ${isActive ? 'bg-brand-primary/10 border-l-2 border-brand-primary' : 'hover:bg-brand-secondary/50 border-l-2 border-transparent'}`}
            >
              <div className={`flex-shrink-0 p-1.5 rounded bg-brand-bg border border-brand-border group-hover:border-brand-primary/30 transition-colors ${isActive ? 'border-brand-primary/50' : ''}`}>
                  {categoryIconMap[event.category] || categoryIconMap[FoleyCategory.OTHER]}
              </div>
              <div className="flex-grow min-w-0">
                <div className="flex justify-between items-center mb-0.5">
                  <span className="font-mono text-[10px] text-brand-text-muted uppercase tracking-wider truncate mr-2">{event.category}</span>
                  <span className={`text-[11px] font-mono tabular-nums ${isActive ? 'text-brand-primary' : 'text-brand-text-muted'}`}>
                    {formatTimecode(event.timestamp + offsetSeconds)}
                  </span>
                </div>
                <p className="text-xs text-brand-text truncate font-medium">{event.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default EventList;
