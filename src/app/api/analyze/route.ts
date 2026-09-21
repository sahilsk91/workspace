import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { analyzeImage, getRecoveryLibrary } from '@/lib/face-analysis';

// Generate a small JPEG thumbnail from a base64 image (server-side, using sharp).
// We resize so the stored DB rows stay small.
async function makeThumbnail(base64Image: string, maxWidth = 480): Promise<string> {
  try {
    const sharp = (await import('sharp')).default;
    // Strip the data: URL prefix if present
    const commaIdx = base64Image.indexOf(',');
    const b64 = commaIdx >= 0 ? base64Image.slice(commaIdx + 1) : base64Image;
    const buf = Buffer.from(b64, 'base64');
    const out = await sharp(buf)
      .resize({ width: maxWidth, withoutEnlargement: true })
      .jpeg({ quality: 70 })
      .toBuffer();
    return `data:image/jpeg;base64,${out.toString('base64')}`;
  } catch {
    // Fall back to the raw image (rare — sharp is installed).
    return base64Image;
  }
}

interface AnalyzeRequestBody {
  image?: string;
  sourceType?: 'upload' | 'webcam';
  persist?: boolean;
}

export async function POST(req: NextRequest) {
  let body: AnalyzeRequestBody;
  try {
    body = (await req.json()) as AnalyzeRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { image, sourceType = 'upload', persist = true } = body;

  if (!image || typeof image !== 'string' || !image.startsWith('data:image/')) {
    return NextResponse.json(
      { error: 'Image must be a data: URL (data:image/...;base64,...).' },
      { status: 400 },
    );
  }

  try {
    const result = await analyzeImage(image, sourceType);
    const recovery = getRecoveryLibrary(result.emotion);

    // Merge VLM action items with library tips for a richer UX
    const mergedActions = Array.from(
      new Set([...result.actionItems, ...recovery.tips]),
    ).slice(0, 5);

    let detectionId: string | null = null;
    let thumbnail = '';

    if (persist) {
      thumbnail = await makeThumbnail(image);
      const created = await db.detection.create({
        data: {
          emotion: result.emotion,
          confidence: result.confidence,
          facesJson: JSON.stringify(result.faces),
          suggestion: result.suggestion,
          actionItems: JSON.stringify(mergedActions),
          sourceType,
          thumbnail,
          faceCount: result.faceCount,
          description: result.description,
        },
      });
      detectionId = created.id;
    }

    return NextResponse.json({
      id: detectionId,
      emotion: result.emotion,
      confidence: result.confidence,
      faces: result.faces,
      suggestion: result.suggestion,
      actionItems: mergedActions,
      faceCount: result.faceCount,
      description: result.description,
      recoveryTitle: recovery.title,
      sourceType,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error during analysis.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
