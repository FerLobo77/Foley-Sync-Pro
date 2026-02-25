
import React, { useState, useEffect } from 'react';
import { FoleyCategory, SFXCategory, AmbienceCategory, AnalysisType } from '../types';
import { FootstepsIcon, PropsIcon, ClothIcon, SoundIcon } from './Icons';

interface AddEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddEvent: (description: string, category: string) => void;
  currentTime: number;
  analysisType: AnalysisType;
}

const formatTime = (seconds: number): string => {
  const date = new Date(0);
  date.setSeconds(seconds);
  const timeString = date.toISOString().substr(11, 8);
  const milliseconds = Math.floor((seconds % 1) * 1000).toString().padStart(3, '0');
  return `${timeString}.${milliseconds}`;
};

const AddEventModal: React.FC<AddEventModalProps> = ({ isOpen, onClose, onAddEvent, currentTime, analysisType }) => {
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('');

  const getCategoriesForType = () => {
    switch (analysisType) {
      case AnalysisType.FOLEY:
        return Object.values(FoleyCategory).map(c => ({ id: c, name: c }));
      case AnalysisType.SFX:
        return Object.values(SFXCategory).map(c => ({ id: c, name: c }));
      case AnalysisType.AMBIENCE:
        return Object.values(AmbienceCategory).map(c => ({ id: c, name: c }));
      default:
        return [];
    }
  };

  const categories = getCategoriesForType();

  useEffect(() => {
    if (isOpen) {
      setDescription('');
      setCategory(categories[0]?.id || '');
    }
  }, [isOpen, analysisType]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (description.trim()) {
      onAddEvent(description, category);
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div 
        className="bg-brand-surface border border-brand-border rounded-xl shadow-2xl w-full max-w-md p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6">
          <h2 className="text-xl font-bold text-brand-text uppercase tracking-tight">Add Manual {analysisType} Cue</h2>
          <div className="mt-2 flex items-center space-x-2">
            <span className="text-[10px] font-mono text-brand-text-muted uppercase tracking-widest">Timestamp</span>
            <span className="text-sm font-mono text-brand-primary tabular-nums">{formatTime(currentTime)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div>
              <label htmlFor="description" className="block text-[10px] font-mono text-brand-text-muted uppercase tracking-widest mb-2">
                Description
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full bg-brand-bg border border-brand-border rounded-lg p-3 text-brand-text focus:ring-1 focus:ring-brand-primary focus:border-brand-primary transition outline-none"
                placeholder="Enter cue description..."
                required
                autoFocus
              />
            </div>

            <div>
              <fieldset>
                <legend className="block text-[10px] font-mono text-brand-text-muted uppercase tracking-widest mb-3">Category</legend>
                <div className="grid grid-cols-2 gap-2">
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => setCategory(cat.id)}
                      className={`flex items-center justify-center p-2 rounded-lg text-xs font-mono uppercase tracking-wider transition-all border ${
                        category === cat.id
                          ? 'bg-brand-primary border-brand-primary text-white shadow-lg shadow-brand-primary/20'
                          : 'bg-brand-bg border-brand-border text-brand-text-muted hover:border-brand-primary/50'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>
          
          <div className="mt-8 flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded-lg text-xs font-mono uppercase tracking-widest text-brand-text-muted hover:text-brand-text transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!description.trim()}
              className="bg-brand-primary text-white font-bold py-2 px-8 rounded-lg hover:brightness-110 transition-all shadow-lg shadow-brand-primary/20 disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-widest text-xs"
            >
              Save Cue
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddEventModal;
