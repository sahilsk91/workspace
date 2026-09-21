'use client';

import { AnalyzeResponse, getEmotionMeta } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { EmotionBadge } from '@/components/emotion-badge';
import { cn } from '@/lib/utils';
import {
  CheckCircle2,
  Lightbulb,
  ListChecks,
  ScanFace,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

interface ResultPanelProps {
  result: AnalyzeResponse;
  imageSrc?: string;
  loading?: boolean;
  className?: string;
}

const confidenceColor: Record<string, string> = {
  high: 'text-emerald-500',
  medium: 'text-amber-500',
  low: 'text-slate-400',
};

export function ResultPanel({ result, imageSrc, className }: ResultPanelProps) {
  const meta = getEmotionMeta(result.emotion);
  const isNoFace = result.faceCount === 0;

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {/* Hero card: dominant emotion + face count + confidence */}
      <Card className="overflow-hidden border-border/60 shadow-sm">
        <div className="grid gap-0 md:grid-cols-2">
          {/* Left: image preview */}
          {imageSrc ? (
            <img
              src={imageSrc}
              alt="Analyzed face"
              className="h-56 w-full object-cover md:h-full"
            />
          ) : (
            <div className="flex h-56 items-center justify-center bg-muted/40 text-muted-foreground md:h-full">
              <ScanFace className="h-10 w-10" />
            </div>
          )}

          {/* Right: summary */}
          <CardHeader className="gap-2 pb-2">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5" />
              {result.sourceType === 'webcam' ? 'Live webcam capture' : 'Uploaded image'}
            </div>
            <CardTitle className="flex items-baseline gap-3 text-2xl">
              <span className="text-4xl">{meta.emoji}</span>
              <span className={cn('capitalize', meta.color)}>{meta.label}</span>
            </CardTitle>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="secondary" className="gap-1">
                <ScanFace className="h-3.5 w-3.5" />
                {result.faceCount} {result.faceCount === 1 ? 'face' : 'faces'}
              </Badge>
              <Badge
                variant="outline"
                className={cn('gap-1 capitalize', confidenceColor[result.confidence])}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {result.confidence} confidence
              </Badge>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{result.description}</p>
          </CardHeader>
        </div>
      </Card>

      {/* Suggestion + Action items */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              {result.recoveryTitle || 'Recovery Suggestion'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm leading-relaxed">{result.suggestion}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ListChecks className="h-4 w-4 text-emerald-500" />
              Suggested next steps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {isNoFace ? (
              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>No face was detected. Try a clearer, well-lit photo with a visible face.</p>
              </div>
            ) : result.actionItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">No action items returned.</p>
            ) : (
              <ul className="space-y-2">
                {result.actionItems.map((a, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                    <span className="leading-relaxed">{a}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Per-face breakdown */}
      {result.faces.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ScanFace className="h-4 w-4 text-sky-500" />
              Per-face emotion breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {result.faces.map((face) => {
                const top3 = Object.entries(face.emotionScores || {})
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 3);
                return (
                  <div
                    key={face.faceId}
                    className="rounded-lg border border-border/60 bg-muted/30 p-3"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">
                        Face #{face.faceId}
                      </span>
                      <EmotionBadge emotion={face.dominantEmotion} size="sm" />
                    </div>
                    {face.approximateRegion && (
                      <p className="mb-2 text-[11px] text-muted-foreground">
                        Region: {face.approximateRegion.x}, {face.approximateRegion.y} — size{' '}
                        {face.approximateRegion.size}
                      </p>
                    )}
                    {top3.length > 0 ? (
                      <div className="space-y-1.5">
                        {top3.map(([emotion, score]) => (
                          <div key={emotion}>
                            <div className="mb-0.5 flex items-center justify-between text-[11px]">
                              <span className="capitalize text-muted-foreground">{emotion}</span>
                              <span className="tabular-nums text-muted-foreground">
                                {Math.round(score * 100)}%
                              </span>
                            </div>
                            <Progress value={Math.round(score * 100)} className="h-1.5" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        No emotion scores returned.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
