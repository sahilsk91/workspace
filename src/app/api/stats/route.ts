import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/stats
 * Returns aggregate counts used by the dashboard header chips and the
 * emotion distribution pie on the History tab.
 */
export async function GET() {
  const [totalRows, byEmotionRows, bySourceRows, lastActivity] = await Promise.all([
    db.detection.count(),
    db.detection.groupBy({
      by: ['emotion'],
      _count: { _all: true },
      orderBy: { _count: { emotion: 'desc' } },
    }),
    db.detection.groupBy({
      by: ['sourceType'],
      _count: { _all: true },
    }),
    db.detection.findFirst({ orderBy: { createdAt: 'desc' }, select: { createdAt: true } }),
  ]);

  const byEmotion = byEmotionRows.map((r) => ({
    emotion: r.emotion,
    count: r._count._all,
  }));

  const bySource = bySourceRows.map((r) => ({
    sourceType: r.sourceType,
    count: r._count._all,
  }));

  return NextResponse.json({
    total: totalRows,
    byEmotion,
    bySource,
    lastActivity: lastActivity?.createdAt.toISOString() ?? null,
  });
}
