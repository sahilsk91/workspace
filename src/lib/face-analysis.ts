import ZAI from 'z-ai-web-dev-sdk';

/**
 * Result returned by analyzeImage().
 * Mirrors the shape persisted in the DB.
 */
export interface FaceAnalysisResult {
  emotion: string;
  confidence: 'high' | 'medium' | 'low';
  faces: Array<{
    faceId: number;
    dominantEmotion: string;
    emotionScores: Record<string, number>;
    approximateRegion?: { x: string; y: string; size: string } | null;
  }>;
  suggestion: string;
  actionItems: string[];
  faceCount: number;
  description: string;
}

let zaiSingleton: Awaited<ReturnType<typeof ZAI.create>> | null = null;

async function getZai() {
  if (!zaiSingleton) {
    zaiSingleton = await ZAI.create();
  }
  return zaiSingleton;
}

const ALLOWED_EMOTIONS = [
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
] as const;

const SYSTEM_PROMPT = `You are an expert face detection & facial emotion recognition (FER) engine.
You will be given a single image that may contain one or more human faces.
Your job is to:
1. Detect every visible face in the image.
2. For each face, predict the dominant emotion from this fixed list:
   happy, sad, angry, surprised, neutral, fearful, disgusted, confused, calm, bored, excited, tired.
3. Provide emotion scores (0-1) for the top 3 emotions of each face (sum of the 3 does not need to equal 1, but each must be in [0,1]).
4. For each face, optionally describe an approximate region of the face using relative terms (e.g. "top-left", "center", "bottom-right"). This is best-effort — use null if uncertain.
5. Write an overall recovery / wellness suggestion tailored to the dominant emotion in the scene. Be warm, practical and concise (1-2 sentences).
6. Suggest 3-4 short actionable next-steps the person could take based on the dominant emotion.

You MUST respond with ONLY a JSON object matching the TypeScript type below. No prose, no code fences, no commentary.

type Response = {
  faces: Array<{
    faceId: number;
    dominantEmotion: string;
    emotionScores: Record<string, number>;
    approximateRegion: { x: string; y: string; size: string } | null;
  }>;
  dominantEmotion: string;
  confidence: 'high' | 'medium' | 'low';
  suggestion: string;
  actionItems: string[];
  description: string;
};

Rules:
- If no face is found, return faces = [], dominantEmotion = "neutral", confidence = "low", suggestion = "No face detected in this image. Try uploading a clearer photo.", actionItems = [], description = "No face was detected in the provided image."
- dominantEmotion MUST come from the fixed list above.
- Keep description under 60 words.
- Keep each actionItem under 12 words.
- Keep suggestion under 30 words.
- Output ONLY the JSON. No markdown fences, no explanations.`;

function sanitizeEmotion(raw: unknown): string {
  if (typeof raw !== 'string') return 'neutral';
  const lowered = raw.toLowerCase().trim();
  const match = ALLOWED_EMOTIONS.find((e) => e === lowered || lowered.includes(e));
  return match ?? 'neutral';
}

function sanitizeScores(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const num = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
    if (!Number.isNaN(num) && num >= 0 && num <= 1) {
      out[sanitizeEmotion(k)] = Math.max(0, Math.min(1, num));
    }
  }
  return out;
}

function sanitizeActionItems(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    .map((s) => s.trim())
    .slice(0, 5);
}

function sanitizeConfidence(raw: unknown): 'high' | 'medium' | 'low' {
  if (raw === 'high' || raw === 'medium' || raw === 'low') return raw;
  return 'low';
}

function stripJsonFence(text: string): string {
  let t = text.trim();
  // Remove ```json ... ``` or ``` ... ``` fences if present
  const fenceMatch = t.match(/^```(?:json)?\s*([\s\S]*?)```$/);
  if (fenceMatch) {
    t = fenceMatch[1].trim();
  }
  // Also strip any leading "```json"
  t = t.replace(/^```(?:json)?\s*/, '').replace(/```$/, '').trim();
  return t;
}

/**
 * Run face + emotion detection on a base64 image.
 * `sourceType` is just for logging, doesn't change behavior.
 */
export async function analyzeImage(
  base64Image: string,
  sourceType: 'upload' | 'webcam' = 'upload',
): Promise<FaceAnalysisResult> {
  const zai = await getZai();

  const response = await zai.chat.completions.createVision({
    messages: [
      {
        role: 'system',
        content: [{ type: 'text', text: SYSTEM_PROMPT }],
      },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Analyze this image and return ONLY the JSON object.' },
          {
            type: 'image_url',
            image_url: { url: base64Image },
          },
        ],
      },
    ],
    thinking: { type: 'disabled' },
  });

  const rawContent = response.choices?.[0]?.message?.content ?? '';

  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(stripJsonFence(rawContent)) as Record<string, unknown>;
  } catch (err) {
    // Last-resort: try to find a JSON object substring
    const match = rawContent.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        parsed = JSON.parse(match[0]) as Record<string, unknown>;
      } catch {
        parsed = {};
      }
    }
  }

  const facesRaw = Array.isArray(parsed.faces) ? parsed.faces : [];
  const faces: FaceAnalysisResult['faces'] = facesRaw.map((f, i) => {
    const face = f as Record<string, unknown>;
    return {
      faceId: typeof face.faceId === 'number' ? face.faceId : i + 1,
      dominantEmotion: sanitizeEmotion(face.dominantEmotion),
      emotionScores: sanitizeScores(face.emotionScores),
      approximateRegion:
        face.approximateRegion && typeof face.approximateRegion === 'object'
          ? (face.approximateRegion as { x: string; y: string; size: string })
          : null,
    };
  });

  const dominantEmotion = sanitizeEmotion(parsed.dominantEmotion);
  const confidence = sanitizeConfidence(parsed.confidence);
  const suggestion =
    typeof parsed.suggestion === 'string' && parsed.suggestion.trim().length > 0
      ? parsed.suggestion.trim()
      : 'No suggestion available for this image.';
  const actionItems = sanitizeActionItems(parsed.actionItems);
  const description =
    typeof parsed.description === 'string' && parsed.description.trim().length > 0
      ? parsed.description.trim()
      : 'No description available.';
  const faceCount = faces.length;

  // If VLM didn't return a dominantEmotion but we have faces, use the first face's.
  const finalDominant = dominantEmotion === 'neutral' && faceCount > 0
    ? faces[0].dominantEmotion
    : dominantEmotion;

  return {
    emotion: finalDominant,
    confidence,
    faces,
    suggestion,
    actionItems,
    faceCount,
    description,
  };
}

/**
 * Curated recovery suggestion per emotion. Used as a fallback / augmentation
 * to whatever the VLM produced, so the UI always has a thoughtful suggestion.
 */
export const RECOVERY_LIBRARY: Record<string, { title: string; tips: string[] }> = {
  happy: {
    title: 'Keep the good energy flowing',
    tips: [
      'Journal what made you feel this way to revisit later.',
      'Share a kind word with someone nearby.',
      'Take a photo to capture this moment.',
      'Channel this mood into something creative.',
    ],
  },
  sad: {
    title: 'Gentle steps toward feeling lighter',
    tips: [
      'Call or message a trusted friend.',
      'Step outside for 5 minutes of fresh air.',
      'Listen to a comforting playlist.',
      'Write down one thing you are grateful for.',
    ],
  },
  angry: {
    title: 'Cool down before you act',
    tips: [
      'Take 5 slow, deep breaths in through the nose.',
      'Drink a glass of cold water.',
      'Put the issue on paper, then step away for 10 minutes.',
      'Do 10 squats or push-ups to release the tension.',
    ],
  },
  surprised: {
    title: 'Pause and process',
    tips: [
      'Take a breath before responding.',
      'Replay the surprise in your head once, then move on.',
      'Tell someone about what just happened.',
      'Capture the moment if it is worth remembering.',
    ],
  },
  neutral: {
    title: 'A blank slate — pick a direction',
    tips: [
      'Try a 10-minute walk to wake up the body.',
      'Tackle one small task you have been avoiding.',
      'Rehydrate and check your posture.',
      'Queue up a song you love.',
    ],
  },
  fearful: {
    title: 'Find your footing',
    tips: [
      'Name the fear out loud — saying it shrinks it.',
      'Place both feet on the floor and feel them.',
      'Text someone you trust about how you feel.',
      'Do one tiny safe action toward what scares you.',
    ],
  },
  disgusted: {
    title: 'Reset your senses',
    tips: [
      'Rinse your face with cool water.',
      'Step away from the trigger if possible.',
      'Chew gum or sip water to refresh your mouth.',
      'Shift focus to something visually pleasant.',
    ],
  },
  confused: {
    title: 'Slow down to speed up',
    tips: [
      'Write the question out in one sentence.',
      'Ask "what do I actually know here?" and list it.',
      'Take a 3-minute screen break.',
      'Ask someone or look it up — confusion loves company.',
    ],
  },
  calm: {
    title: 'Build on this base',
    tips: [
      'Tackle a focused task while your mind is clear.',
      'Practice 2 minutes of box breathing.',
      'Sketch or write freely for 5 minutes.',
      'Send a thank-you message to someone.',
    ],
  },
  bored: {
    title: 'Break the loop',
    tips: [
      'Pick up a small creative project.',
      'Switch locations — even a different chair helps.',
      'Do something physical for 2 minutes.',
      'Message a friend with a question, not a scroll.',
    ],
  },
  excited: {
    title: 'Channel the spike',
    tips: [
      'Write the goal down before the energy fades.',
      'Tell someone who will hype you up.',
      'Move your body — dance, jump, walk fast.',
      'Plan the next small step toward the thing.',
    ],
  },
  tired: {
    title: 'Recharge first, push later',
    tips: [
      'Drink a glass of water now.',
      'Close your eyes for 60 seconds.',
      'Stretch your arms, neck and shoulders.',
      'Step into natural light for 2 minutes.',
    ],
  },
};

export function getRecoveryLibrary(emotion: string) {
  return RECOVERY_LIBRARY[emotion.toLowerCase()] ?? RECOVERY_LIBRARY.neutral;
}
