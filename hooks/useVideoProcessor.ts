
import { useState, useCallback } from 'react';
import { SoundEvent, AnalysisStatus, AnalysisProgress, AnalysisType, VideoCalibration } from '../types';
import { extractFrames, analyzeFramesForSound, extractSyncFrames, syncVideoCalibration } from '../services/geminiService';

const useVideoProcessor = () => {
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const [progress, setProgress] = useState<AnalysisProgress>({ message: '', percentage: 0 });
  const [foleyEvents, setFoleyEvents] = useState<SoundEvent[]>([]);
  const [calibration, setCalibration] = useState<VideoCalibration | null>(null);
  const [error, setError] = useState<string | null>(null);

  const calibrateVideo = useCallback(async (videoFile: File) => {
    setStatus(AnalysisStatus.ANALYZING);
    setError(null);
    setProgress({ message: 'Starting video sync calibration...', percentage: 0 });

    try {
      const frames = await extractSyncFrames(videoFile, (p) => {
        setProgress({ message: p.message, percentage: p.percentage / 2 });
      });

      setProgress({ message: 'Sync frames extracted. Calibrating with AI...', percentage: 50 });

      const result = await syncVideoCalibration(frames);
      setCalibration(result);
      
      setProgress({ message: 'Calibration complete!', percentage: 100 });
      setStatus(AnalysisStatus.SUCCESS);
      return result;
    } catch (e: any) {
      setError(e.message || 'Calibration failed.');
      setStatus(AnalysisStatus.ERROR);
      return null;
    }
  }, []);

  const analyzeVideo = useCallback(async (videoFile: File, type: AnalysisType, startTime: number = 0, endTime?: number) => {
    setStatus(AnalysisStatus.ANALYZING);
    setFoleyEvents([]);
    setError(null);
    setProgress({ message: `Starting ${type} analysis...`, percentage: 0 });

    try {
      const frames = await extractFrames(videoFile, (p) => {
        setProgress({ message: p.message, percentage: p.percentage / 2 });
      }, startTime, endTime);

      setProgress({ message: 'Frames extracted. Sending to AI for analysis...', percentage: 50 });

      const events = await analyzeFramesForSound(frames, type);
      
      setProgress({ message: 'Analysis complete!', percentage: 100 });
      setFoleyEvents(events);
      setStatus(AnalysisStatus.SUCCESS);
    } catch (e: any) {
      setError(e.message || 'An unknown error occurred during analysis.');
      setStatus(AnalysisStatus.ERROR);
    }
  }, []);

  return { status, progress, foleyEvents, setFoleyEvents, calibration, error, analyzeVideo, calibrateVideo };
};

export default useVideoProcessor;
