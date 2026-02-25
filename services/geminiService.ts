
import { GoogleGenAI, Type } from '@google/genai';
import { FoleyCategory, SFXCategory, AmbienceCategory, AnalysisType, SoundEvent } from '../types';

if (!process.env.API_KEY) {
  console.warn("API_KEY environment variable not set. Using a placeholder.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

const getEventSchema = (type: AnalysisType) => {
    let categories: string[] = [];
    switch (type) {
        case AnalysisType.FOLEY:
            categories = Object.values(FoleyCategory);
            break;
        case AnalysisType.SFX:
            categories = Object.values(SFXCategory);
            break;
        case AnalysisType.AMBIENCE:
            categories = Object.values(AmbienceCategory);
            break;
    }

    return {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                timestamp: {
                    type: Type.NUMBER,
                    description: 'The exact time in seconds when the event occurs.'
                },
                description: {
                    type: Type.STRING,
                    description: 'A brief, clear description of the event.'
                },
                category: {
                    type: Type.STRING,
                    enum: categories,
                    description: 'The category of the sound event.'
                }
            },
            required: ['timestamp', 'description', 'category'],
        }
    };
};

interface FrameData {
    timestamp: number;
    base64Data: string;
}

const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64String = reader.result as string;
            resolve(base64String.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

export const extractFrames = async (
    videoFile: File,
    onProgress: (progress: { message: string, percentage: number }) => void,
    startTime: number = 0,
    endTime?: number
): Promise<FrameData[]> => {
    return new Promise((resolve, reject) => {
        const videoUrl = URL.createObjectURL(videoFile);
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        const frames: FrameData[] = [];
        
        video.addEventListener('loadedmetadata', async () => {
            // Force a small play/pause to ensure the video engine is active and frames can be captured
            try {
                await video.play();
                video.pause();
            } catch (e) {
                console.warn("Auto-play blocked or failed, continuing anyway", e);
            }

            // Resize frames to a manageable size for the AI
            const targetWidth = 640;
            const scale = Math.min(1, targetWidth / video.videoWidth);
            canvas.width = video.videoWidth * scale;
            canvas.height = video.videoHeight * scale;
            
            const duration = video.duration;
            const actualEndTime = endTime && endTime <= duration ? endTime : duration;
            const analysisDuration = actualEndTime - startTime;
            
            // User requested high granularity: at least 1 frame per second.
            // We'll target 1 frame per second, but cap at 150 frames to maintain API stability.
            const targetFPS = 1; 
            const requestedFrames = Math.ceil(analysisDuration * targetFPS);
            const maxFrames = 150; 
            
            const frameCount = Math.min(requestedFrames, maxFrames);
            const interval = analysisDuration / frameCount;
            let currentTime = startTime;

            const captureFrame = async () => {
                try {
                    if (currentTime < actualEndTime && frames.length < frameCount) {
                        video.currentTime = currentTime;
                        await new Promise((res, rej) => {
                            const onSeeked = () => {
                                video.removeEventListener('seeked', onSeeked);
                                video.removeEventListener('error', onErr);
                                res(null);
                            };
                            const onErr = () => {
                                video.removeEventListener('seeked', onSeeked);
                                video.removeEventListener('error', onErr);
                                rej(new Error('Seek error'));
                            };
                            video.addEventListener('seeked', onSeeked);
                            video.addEventListener('error', onErr);
                        });
                        
                        if (context) {
                            context.drawImage(video, 0, 0, canvas.width, canvas.height);
                            const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', 0.8));
                            if (blob) {
                               const base64Data = await blobToBase64(blob);
                               frames.push({ timestamp: currentTime, base64Data });
                            }
                        }
                        
                        const percentage = Math.round((frames.length / maxFrames) * 100);
                        onProgress({ message: `Analyzing frames... (${frames.length}/${maxFrames})`, percentage });

                        currentTime += interval;
                        setTimeout(captureFrame, 10);
                    } else {
                        URL.revokeObjectURL(videoUrl);
                        resolve(frames);
                    }
                } catch (err) {
                    URL.revokeObjectURL(videoUrl);
                    reject(err);
                }
            };
            captureFrame();
        });

        video.addEventListener('error', (e) => {
            URL.revokeObjectURL(videoUrl);
            reject('Error loading video file for analysis. Please ensure it is a valid video format.');
        });
        
        video.src = videoUrl;
        video.load();
    });
};

export const extractSyncFrames = async (
    videoFile: File,
    onProgress: (progress: { message: string, percentage: number }) => void
): Promise<FrameData[]> => {
    return new Promise((resolve, reject) => {
        const videoUrl = URL.createObjectURL(videoFile);
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        const frames: FrameData[] = [];
        
        video.addEventListener('loadedmetadata', async () => {
            try {
                await video.play();
                video.pause();
            } catch (e) {}

            const targetWidth = 640;
            const scale = Math.min(1, targetWidth / video.videoWidth);
            canvas.width = video.videoWidth * scale;
            canvas.height = video.videoHeight * scale;
            
            // Capture first 10 seconds at 4fps for high precision sync
            const duration = 10;
            const targetFPS = 4; 
            const frameCount = duration * targetFPS;
            const interval = 1 / targetFPS;
            let currentTime = 0;

            const captureFrame = async () => {
                try {
                    if (currentTime < duration && frames.length < frameCount) {
                        video.currentTime = currentTime;
                        await new Promise((res) => {
                            const onSeeked = () => {
                                video.removeEventListener('seeked', onSeeked);
                                res(null);
                            };
                            video.addEventListener('seeked', onSeeked);
                        });
                        
                        if (context) {
                            context.drawImage(video, 0, 0, canvas.width, canvas.height);
                            const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', 0.8));
                            if (blob) {
                               const base64Data = await blobToBase64(blob);
                               frames.push({ timestamp: currentTime, base64Data });
                            }
                        }
                        
                        onProgress({ 
                            message: `Capturing sync frames...`, 
                            percentage: Math.round((frames.length / frameCount) * 100) 
                        });

                        currentTime += interval;
                        setTimeout(captureFrame, 5);
                    } else {
                        URL.revokeObjectURL(videoUrl);
                        resolve(frames);
                    }
                } catch (err) {
                    URL.revokeObjectURL(videoUrl);
                    reject(err);
                }
            };
            captureFrame();
        });

        video.addEventListener('error', () => {
            URL.revokeObjectURL(videoUrl);
            reject('Error loading video for sync.');
        });
        
        video.src = videoUrl;
        video.load();
    });
};

export const syncVideoCalibration = async (frames: FrameData[]): Promise<any> => {
    const prompt = `Analyze the first 10 seconds of this video to calibrate the project. 
    Look for:
    1. On-screen Timecode (usually in a corner). Tell me the timecode shown in the VERY FIRST frame.
    2. "START FRAME" text: Find the exact timestamp (in seconds) when this text appears.
    3. "BIP" or "BEEP" visual cue (usually a white circle or flash): Find the exact timestamp.
    4. "FFOA" (First Frame of Action): Find the exact timestamp when the actual content/movie starts.
    
    Return the data in JSON format.`;

    const imageParts = frames.map(frame => ({
        inlineData: {
            mimeType: 'image/jpeg',
            data: frame.base64Data,
        },
    }));

    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ parts: [{text: prompt}, ...imageParts] }],
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    onScreenTimecode: { type: Type.STRING },
                    startFrameTimestamp: { type: Type.NUMBER, nullable: true },
                    bipTimestamp: { type: Type.NUMBER, nullable: true },
                    ffoaTimestamp: { type: Type.NUMBER, nullable: true },
                    offsetSeconds: { type: Type.NUMBER, description: "Difference between on-screen timecode and player time" }
                },
                required: ['onScreenTimecode', 'offsetSeconds']
            }
        }
    });

    return JSON.parse(response.text);
};

export const analyzeFramesForSound = async (frames: FrameData[], type: AnalysisType): Promise<SoundEvent[]> => {
  if (frames.length === 0) {
    return [];
  }

  let prompt = "";
  switch (type) {
    case AnalysisType.FOLEY:
      prompt = `You are a professional foley artist's assistant. Analyze the provided video frames (captured at approximately 1-second intervals) and identify foley sound events (footsteps, props, cloth movement). 
      
      CRITICAL INSTRUCTIONS:
      1. FOOTSTEPS: DO NOT mark every single step. Instead, provide ONE marker for the start of a footstep sequence or scene (e.g., "Character walks across room").
      2. DEDUPLICATION: Do not repeat markers with the same description if they occur within 2-3 seconds of each other. Group continuous actions.
      3. PRECISION: For unique prop interactions or specific movements, be meticulous with the timing.
      
      Focus on character-driven actions.`;
      break;
    case AnalysisType.SFX:
      prompt = `You are a sound effects editor. Analyze the provided video frames (captured at approximately 1-second intervals) and identify major sound effects (SFX). 
      
      CRITICAL INSTRUCTIONS:
      1. DEDUPLICATION: Do not repeat markers with the same description if they occur within 3-5 seconds of each other. Group continuous sounds (e.g., "Engine running", "Rain sequence") into a single marker at the start.
      2. PRECISION: Identify the exact second each unique major event starts. 
      
      Focus on environmental objects, vehicles, and large-scale actions.`;
      break;
    case AnalysisType.AMBIENCE:
      prompt = `You are a sound designer focusing on backgrounds/ambience. Analyze the provided video frames (captured at approximately 1-second intervals) and identify the setting. 
      
      CRITICAL INSTRUCTIONS:
      1. GROUPING: Only mark the START of a new environment or a significant shift in background tone. 
      2. DEDUPLICATION: Avoid redundant markers for the same environment.
      
      Be meticulous about the timing of environment changes (interior/exterior, room tone shifts, traffic changes).`;
      break;
  }

  const imageParts = frames.map(frame => ({
    inlineData: {
      mimeType: 'image/jpeg',
      data: frame.base64Data,
    },
  }));

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        { parts: [{text: prompt}, ...imageParts] }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: getEventSchema(type)
      }
    });
    
    const jsonString = response.text;
    const result = JSON.parse(jsonString);

    const rawEvents = (result as any[]).map(event => ({
        ...event,
        type: type
    })).sort((a, b) => a.timestamp - b.timestamp);

    // Post-processing: Deduplicate events with same description within a 2-second window
    const filteredEvents: SoundEvent[] = [];
    rawEvents.forEach(event => {
        const isDuplicate = filteredEvents.some(prev => 
            prev.description.toLowerCase() === event.description.toLowerCase() && 
            Math.abs(prev.timestamp - event.timestamp) < 2
        );
        if (!isDuplicate) {
            filteredEvents.push(event);
        }
    });

    return filteredEvents;

  } catch (error) {
    console.error("Error analyzing frames with Gemini:", error);
    throw new Error(`The AI model failed to process the ${type} analysis. Please try again.`);
  }
};
