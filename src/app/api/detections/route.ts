import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/detections?emotion=happy&sourceType=upload&limit=50&offset=0
 * Returns a paginated list of detection records, newest first.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const emotion = searchParams.get('emotion');
  const sourceType = searchParams.get('sourceType');
  const limitRaw = Number(searchParams.get('limit') ?? '50');
  const offsetRaw = Number(searchParams.get('offset') ?? '0');

  const limit = Math.max(1, Math.min(200, Number.isFinite(limitRaw) ? limitRaw : 50));
  const offset = Math.max(0, Number.isFinite(offsetRaw) ? offsetRaw : 0);

  const where: { emotion?: string; sourceType?: string } = {};
  if (emotion && emotion !== 'all') where.emotion = emotion;
  if (sourceType && sourceType !== 'all') where.sourceType = sourceType;

  const [rows, total] = await Promise.all([
    db.detection.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    db.detection.count({ where }),
  ]);

  // Strip heavy fields that the list view does not need
  const slim = rows.map((r) => ({
    id: r.id,
    emotion: r.emotion,
    confidence: r.confidence,
    suggestion: r.suggestion,
    actionItems: r.actionItems,
    sourceType: r.sourceType,
    thumbnail: r.thumbnail,
    faceCount: r.faceCount,
    description: r.description,
    createdAt: r.createdAt.toISOString(),
  }));

  return NextResponse.json({ items: slim, total, limit, offset });
}
