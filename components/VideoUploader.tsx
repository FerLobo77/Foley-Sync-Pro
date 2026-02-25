
import React, { useRef } from 'react';
import { UploadIcon } from './Icons';

interface VideoUploaderProps {
  onFileChange: (file: File) => void;
  disabled: boolean;
}

const VideoUploader: React.FC<VideoUploaderProps> = ({ onFileChange, disabled }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileChange(file);
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  return (
    <div
      onClick={handleClick}
      className={`border-2 border-dashed border-brand-secondary rounded-lg p-6 text-center cursor-pointer hover:border-brand-primary transition-all duration-200 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <input
        type="file"
        ref={inputRef}
        onChange={handleFileSelect}
        accept="video/*"
        className="hidden"
        disabled={disabled}
      />
      <div className="flex flex-col items-center text-brand-text-muted">
        <UploadIcon className="w-8 h-8 mb-2" />
        <p className="font-semibold text-brand-text text-sm">Select local video file</p>
        
        <div className="mt-4 space-y-2 w-full">
          <p className="text-[9px] leading-tight opacity-80">
            <span className="text-brand-primary font-bold uppercase">Privacy:</span> Video stays local. Only frames sent to AI.
          </p>
          <div className="h-px bg-brand-border/30 w-full"></div>
          <p className="text-[9px] leading-tight opacity-80">
            <span className="text-brand-secondary font-bold uppercase">Codec:</span> MP4/H.264 recommended. ProRes/PCM not supported.
          </p>
        </div>
      </div>
    </div>
  );
};

export default VideoUploader;
