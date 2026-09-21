import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

/** GET /api/detections/[id] — fetch a single record including the full facesJson payload. */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const row = await db.detection.findUnique({ where: { id } });
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json({
    id: row.id,
    emotion: row.emotion,
    confidence: row.confidence,
    faces: JSON.parse(row.facesJson),
    suggestion: row.suggestion,
    actionItems: JSON.parse(row.actionItems),
    sourceType: row.sourceType,
    thumbnail: row.thumbnail,
    faceCount: row.faceCount,
    description: row.description,
    createdAt: row.createdAt.toISOString(),
  });
}

/** DELETE /api/detections/[id] — remove a record. */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    await db.detection.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Not found or already deleted' }, { status: 404 });
  }
}
