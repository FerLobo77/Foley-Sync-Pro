
export enum FoleyCategory {
  FOOTSTEPS = 'Footsteps',
  PROPS = 'Props',
  CLOTH = 'Cloth',
  OTHER = 'Other',
}

export enum SFXCategory {
  VEHICLES = 'Vehicles',
  MACHINERY = 'Machinery',
  NATURE = 'Nature',
  IMPACT = 'Impact',
  OTHER = 'Other',
}

export enum AmbienceCategory {
  INTERIOR = 'Interior',
  EXTERIOR = 'Exterior',
  CITY = 'City',
  NATURE = 'Nature',
  ROOM_TONE = 'Room Tone',
}

export enum AnalysisType {
  FOLEY = 'Foley',
  SFX = 'Sound Effects',
  AMBIENCE = 'Ambience',
}

export interface SoundEvent {
  timestamp: number;
  description: string;
  category: string;
  type: AnalysisType;
}

// Keep FoleyEvent for backward compatibility if needed, but SoundEvent is better
export type FoleyEvent = SoundEvent;

export enum AnalysisStatus {
  IDLE = 'idle',
  ANALYZING = 'analyzing',
  SUCCESS = 'success',
  ERROR = 'error',
}

export interface AnalysisProgress {
  message: string;
  percentage: number;
}

export interface VideoCalibration {
  onScreenTimecode: string;
  startFrameTimestamp: number | null;
  bipTimestamp: number | null;
  ffoaTimestamp: number | null;
  offsetSeconds: number;
}
