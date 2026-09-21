'use client';

import { useCallback, useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UploadImageTab } from '@/components/upload-image-tab';
import { LiveWebcamTab } from '@/components/live-webcam-tab';
import { HistoryTab } from '@/components/history-tab';
import { AboutTab } from '@/components/about-tab';
import { StatsResponse } from '@/lib/types';
import { ScanFace, Github, Activity, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [tab, setTab] = useState<'upload' | 'webcam' | 'history' | 'about'>('upload');

  const refreshStats = useCallback(async () => {
    try {
      const res = await fetch('/api/stats');
      const data = (await res.json()) as StatsResponse;
      setStats(data);
    } catch {
      // Stats are best-effort
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const res = await fetch('/api/stats');
        const data = (await res.json()) as StatsResponse;
        if (!cancelled) setStats(data);
      } catch {
        // Stats are best-effort
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Sticky header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground text-background">
              <ScanFace className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight">
                Face Detection &amp; Emotion Recovery System
              </h1>
              <p className="text-xs text-muted-foreground">
                Detect faces • Predict emotions • Suggest recovery actions
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void refreshStats();
                setRefreshKey((k) => k + 1);
              }}
              className="gap-2"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <a
              href="https://github.com/justadudewebhosting/face-api.js"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex"
            >
              <Button variant="ghost" size="sm" className="gap-2">
                <Github className="h-3.5 w-3.5" />
                About
              </Button>
            </a>
          </div>
        </div>

        {/* Stat strip */}
        <div className="mx-auto w-full max-w-6xl px-4 pb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="flex items-center gap-1 rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-muted-foreground">
              <Activity className="h-3 w-3" />
              {stats?.total ?? 0} total detections
            </span>
            {stats?.byEmotion.slice(0, 4).map((e) => (
              <span
                key={e.emotion}
                className="rounded-full border border-border/60 bg-muted/40 px-3 py-1 capitalize text-muted-foreground"
              >
                {e.emotion}: {e.count}
              </span>
            ))}
            {stats?.lastActivity && (
              <span className="ml-auto text-muted-foreground">
                Last activity: {new Date(stats.lastActivity).toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
            <TabsTrigger value="upload">Upload Image</TabsTrigger>
            <TabsTrigger value="webcam">Live Webcam</TabsTrigger>
            <TabsTrigger value="history">
              History
              {stats && stats.total > 0 ? (
                <span className="ml-2 rounded-full bg-foreground px-1.5 py-0.5 text-[10px] leading-none text-background">
                  {stats.total}
                </span>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="about">About</TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="space-y-4">
            <UploadImageTab
              onAnalyzed={() => {
                void refreshStats();
                setRefreshKey((k) => k + 1);
              }}
            />
          </TabsContent>

          <TabsContent value="webcam" className="space-y-4">
            <LiveWebcamTab
              onAnalyzed={() => {
                void refreshStats();
                setRefreshKey((k) => k + 1);
              }}
            />
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <HistoryTab refreshKey={refreshKey} />
          </TabsContent>

          <TabsContent value="about" className="space-y-4">
            <AboutTab />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-background/80">
        <div className="mx-auto w-full max-w-6xl px-4 py-4 text-center text-xs text-muted-foreground">
          Face Detection System for Emotion Detection &amp; Recovery Suggestion — built with
          Next.js, Prisma, and the Z.ai vision model.
        </div>
      </footer>
    </div>
  );
}
