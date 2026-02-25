
/**
 * Formats seconds into a standard SMPTE timecode (HH:MM:SS:FF)
 * @param seconds Total seconds
 * @param fps Frames per second (default 24)
 */
export const formatTimecode = (seconds: number, fps: number = 24): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const f = Math.floor((seconds % 1) * fps);

  const pad = (n: number) => n.toString().padStart(2, '0');

  return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(f)}`;
};

/**
 * Parses a SMPTE timecode string (HH:MM:SS:FF) back to seconds
 */
export const parseTimecode = (timecode: string, fps: number = 24): number => {
  const parts = timecode.split(':').map(Number);
  if (parts.length !== 4) return 0;
  
  const [h, m, s, f] = parts;
  return (h * 3600) + (m * 60) + s + (f / fps);
};
