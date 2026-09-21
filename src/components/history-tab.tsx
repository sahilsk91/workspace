'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import {
  Camera,
  Upload,
  Trash2,
  RefreshCw,
  Loader2,
  History,
  Filter,
  PieChart,
  Calendar,
} from 'lucide-react';
import {
  AnalyzeResponse,
  DetectionListItem,
  DetectionDetail,
  EMOTION_PRESET,
  getEmotionMeta,
  StatsResponse,
} from '@/lib/types';
import { ResultPanel } from '@/components/result-panel';
import { EmotionBadge } from '@/components/emotion-badge';
import { cn } from '@/lib/utils';

interface HistoryTabProps {
  refreshKey: number;
}

export function HistoryTab({ refreshKey }: HistoryTabProps) {
  const [items, setItems] = useState<DetectionListItem[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | string>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'upload' | 'webcam'>('all');
  const [detail, setDetail] = useState<DetectionDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (filter !== 'all') params.set('emotion', filter);
      if (sourceFilter !== 'all') params.set('sourceType', sourceFilter);
      const [listRes, statsRes] = await Promise.all([
        fetch(`/api/detections?${params.toString()}`),
        fetch('/api/stats'),
      ]);
      const listData = (await listRes.json()) as { items: DetectionListItem[]; total: number };
      const statsData = (await statsRes.json()) as StatsResponse;
      setItems(listData.items);
      setStats(statsData);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Failed to load history',
        description: err instanceof Error ? err.message : 'Unknown error.',
      });
    } finally {
      setLoading(false);
    }
  }, [filter, sourceFilter, toast]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const openDetail = async (item: DetectionListItem) => {
    try {
      const res = await fetch(`/api/detections/${item.id}`);
      if (!res.ok) throw new Error('Failed to load detail');
      const data = (await res.json()) as DetectionDetail;
      setDetail({
        ...data,
        actionItems:
          typeof data.actionItems === 'string'
            ? JSON.stringify(JSON.parse(data.actionItems))
            : data.actionItems,
      } as DetectionDetail);
      setDetailOpen(true);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not open detail',
        description: err instanceof Error ? err.message : 'Unknown error.',
      });
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/detections/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      // Refetch fresh state from server so the stats and list are both accurate.
      await load();
      toast({ title: 'Record deleted' });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unknown error.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-4">
      {/* Stats row */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card>
            <CardContent className="py-3">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">
                Total records
              </div>
              <div className="mt-1 text-2xl font-semibold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-3">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">
                Uploads
              </div>
              <div className="mt-1 text-2xl font-semibold">
                {stats.bySource.find((s) => s.sourceType === 'upload')?.count ?? 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-3">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">
                Webcam captures
              </div>
              <div className="mt-1 text-2xl font-semibold">
                {stats.bySource.find((s) => s.sourceType === 'webcam')?.count ?? 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-3">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">
                Top emotion
              </div>
              <div className="mt-1 text-2xl font-semibold capitalize">
                {stats.byEmotion[0]?.emotion ?? '—'}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Emotion distribution */}
      {stats && stats.byEmotion.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <PieChart className="h-4 w-4 text-sky-500" />
              Emotion distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {stats.byEmotion.map((e) => {
                const meta = getEmotionMeta(e.emotion);
                const pct = stats.total > 0 ? (e.count / stats.total) * 100 : 0;
                return (
                  <div key={e.emotion} className="flex items-center gap-3">
                    <span className="w-28 shrink-0 text-sm">
                      <span className="mr-1">{meta.emoji}</span>
                      <span className="capitalize">{meta.label}</span>
                    </span>
                    <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          'absolute inset-y-0 left-0 rounded-full bg-foreground/70',
                          meta.color.replace('text-', 'bg-'),
                        )}
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right tabular-nums text-sm text-muted-foreground">
                      {e.count} ({Math.round(pct)}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select
          value={filter}
          onValueChange={(v) => setFilter(v)}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Filter by emotion" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All emotions</SelectItem>
            {EMOTION_PRESET.map((e) => (
              <SelectItem key={e} value={e} className="capitalize">
                {getEmotionMeta(e).emoji} {getEmotionMeta(e).label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={sourceFilter}
          onValueChange={(v) => setSourceFilter(v as 'all' | 'upload' | 'webcam')}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Filter by source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            <SelectItem value="upload">
              <span className="flex items-center gap-2">
                <Upload className="h-3.5 w-3.5" />
                Uploads
              </span>
            </SelectItem>
            <SelectItem value="webcam">
              <span className="flex items-center gap-2">
                <Camera className="h-3.5 w-3.5" />
                Webcam
              </span>
            </SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" onClick={() => void load()} className="ml-auto gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Refresh
        </Button>
      </div>

      {/* Records */}
      {loading && items.length === 0 ? (
        <div className="flex items-center justify-center rounded-lg border border-dashed border-border/60 p-12 text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading history…
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border/60 p-12 text-center text-muted-foreground">
          <History className="mb-2 h-8 w-8" />
          <p className="text-sm">No detection records yet.</p>
          <p className="mt-1 text-xs">
            Analyze an image or webcam snapshot to populate the history.
          </p>
        </div>
      ) : (
        <ScrollArea className="max-h-[640px] rounded-lg border border-border/60">
          <div className="divide-y divide-border/60">
            {items.map((item) => {
              const meta = getEmotionMeta(item.emotion);
              const actionItems: string[] = (() => {
                try {
                  const parsed = JSON.parse(item.actionItems);
                  return Array.isArray(parsed) ? parsed : [];
                } catch {
                  return [];
                }
              })();
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 transition-colors hover:bg-muted/30 sm:flex-row"
                >
                  <img
                    src={item.thumbnail}
                    alt="Detection thumbnail"
                    className="h-20 w-20 shrink-0 rounded-lg border border-border object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <EmotionBadge emotion={item.emotion} size="sm" />
                      <Badge variant="outline" className="gap-1">
                        {item.sourceType === 'webcam' ? (
                          <Camera className="h-3 w-3" />
                        ) : (
                          <Upload className="h-3 w-3" />
                        )}
                        <span className="capitalize">{item.sourceType}</span>
                      </Badge>
                      <Badge variant="outline" className="capitalize">
                        {item.confidence} confidence
                      </Badge>
                      <Badge variant="secondary" className="gap-1">
                        <span className="capitalize">{meta.label}</span>
                      </Badge>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-foreground/90 line-clamp-2">
                      {item.suggestion}
                    </p>
                    {actionItems.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {actionItems.slice(0, 3).map((a, i) => (
                          <span
                            key={i}
                            className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-1 sm:items-end">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void openDetail(item)}
                          className="gap-1"
                        >
                          View detail
                        </Button>
                      </DialogTrigger>
                    </Dialog>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleDelete(item.id)}
                      disabled={deletingId === item.id}
                      className="gap-1 text-destructive hover:text-destructive"
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      )}

      {/* Detail dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-4 w-4" />
              Detection detail
            </DialogTitle>
          </DialogHeader>
          {detail && (
            <ResultPanel
              result={
                {
                  id: detail.id,
                  emotion: detail.emotion,
                  confidence: detail.confidence,
                  faces: detail.faces,
                  suggestion: detail.suggestion,
                  actionItems:
                    typeof detail.actionItems === 'string'
                      ? (() => {
                          try {
                            const p = JSON.parse(detail.actionItems);
                            return Array.isArray(p) ? p : [];
                          } catch {
                            return [];
                          }
                        })()
                      : detail.actionItems,
                  faceCount: detail.faceCount,
                  description: detail.description,
                  recoveryTitle: 'Recovery Suggestion',
                  sourceType: detail.sourceType,
                } as AnalyzeResponse
              }
              imageSrc={detail.thumbnail}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
