// Shared types for the Face Detection + Emotion + Recovery Suggestion app.
// These match what the /api/analyze and /api/detections endpoints return.

export type Emotion =
  | 'happy'
  | 'sad'
  | 'angry'
  | 'surprised'
  | 'neutral'
  | 'fearful'
  | 'disgusted'
  | 'confused'
  | 'calm'
  | 'bored'
  | 'excited'
  | 'tired';

export type Confidence = 'high' | 'medium' | 'low';

export interface FaceRecord {
  faceId: number;
  dominantEmotion: Emotion | string;
  emotionScores: Record<string, number>;
  approximateRegion?: { x: string; y: string; size: string } | null;
}

export interface AnalyzeResponse {
  id: string | null;
  emotion: Emotion | string;
  confidence: Confidence;
  faces: FaceRecord[];
  suggestion: string;
  actionItems: string[];
  faceCount: number;
  description: string;
  recoveryTitle: string;
  sourceType: 'upload' | 'webcam';
}

export interface DetectionListItem {
  id: string;
  emotion: Emotion | string;
  confidence: Confidence;
  suggestion: string;
  actionItems: string; // JSON string
  sourceType: 'upload' | 'webcam';
  thumbnail: string;
  faceCount: number;
  description: string;
  createdAt: string;
}

export interface DetectionDetail extends DetectionListItem {
  faces: FaceRecord[];
}

export interface StatsResponse {
  total: number;
  byEmotion: { emotion: string; count: number }[];
  bySource: { sourceType: string; count: number }[];
  lastActivity: string | null;
}

export const EMOTION_PRESET: Emotion[] = [
  'happy',
  'sad',
  'angry',
  'surprised',
  'neutral',
  'fearful',
  'disgusted',
  'confused',
  'calm',
  'bored',
  'excited',
  'tired',
];

export const EMOTION_META: Record<string, { label: string; emoji: string; color: string }> = {
  happy: { label: 'Happy', emoji: '😊', color: 'text-amber-500' },
  sad: { label: 'Sad', emoji: '😢', color: 'text-sky-500' },
  angry: { label: 'Angry', emoji: '😠', color: 'text-red-500' },
  surprised: { label: 'Surprised', emoji: '😮', color: 'text-fuchsia-500' },
  neutral: { label: 'Neutral', emoji: '😐', color: 'text-slate-500' },
  fearful: { label: 'Fearful', emoji: '😨', color: 'text-purple-500' },
  disgusted: { label: 'Disgusted', emoji: '🤢', color: 'text-lime-600' },
  confused: { label: 'Confused', emoji: '😕', color: 'text-orange-500' },
  calm: { label: 'Calm', emoji: '😌', color: 'text-teal-500' },
  bored: { label: 'Bored', emoji: '🥱', color: 'text-zinc-500' },
  excited: { label: 'Excited', emoji: '🤩', color: 'text-pink-500' },
  tired: { label: 'Tired', emoji: '😴', color: 'text-indigo-500' },
};

export function getEmotionMeta(emotion: string) {
  return (
    EMOTION_META[(emotion || 'neutral').toLowerCase()] ?? {
      label: emotion || 'Neutral',
      emoji: '😐',
      color: 'text-slate-500',
    }
  );
}
