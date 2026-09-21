'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ResultPanel } from '@/components/result-panel';
import { AnalyzeResponse } from '@/lib/types';
import {
  Camera,
  CameraOff,
  Play,
  Square,
  RefreshCw,
  Loader2,
  Activity,
  Sparkles,
} from 'lucide-react';

interface LiveWebcamTabProps {
  onAnalyzed?: () => void;
}

const AUTO_INTERVAL_MS = 5000;

export function LiveWebcamTab({ onAnalyzed }: LiveWebcamTabProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [autoCapture, setAutoCapture] = useState(false);
  const [lastCapture, setLastCapture] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const { toast } = useToast();

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    setStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setActive(true);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not access webcam.';
      toast({
        variant: 'destructive',
        title: 'Webcam unavailable',
        description: msg,
      });
    } finally {
      setStarting(false);
    }
  }, [toast]);

  const stopCamera = useCallback(() => {
    stopStream();
    setActive(false);
    setAutoCapture(false);
    setCountdown(0);
  }, [stopStream]);

  const captureFrame = useCallback(async (): Promise<string | null> => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;
    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    if (!w || !h) return null;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.save();
    // Mirror the preview so the captured snapshot matches what the user sees.
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();
    return canvas.toDataURL('image/jpeg', 0.85);
  }, []);

  const analyzeCapture = useCallback(async () => {
    if (analyzing) return;
    const dataUrl = await captureFrame();
    if (!dataUrl) {
      toast({
        variant: 'destructive',
        title: 'Camera not ready',
        description: 'Wait for the webcam feed to start first.',
      });
      return;
    }
    setAnalyzing(true);
    setLastCapture(dataUrl);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUrl, sourceType: 'webcam', persist: true }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Analysis failed (status ${res.status})`);
      }
      const data = (await res.json()) as AnalyzeResponse;
      setResult(data);
      toast({
        title: 'Snapshot analyzed',
        description: `${data.emotion} — ${data.faceCount} ${
          data.faceCount === 1 ? 'face' : 'faces'
        } detected`,
      });
      onAnalyzed?.();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Analysis failed',
        description: err instanceof Error ? err.message : 'Unknown error.',
      });
    } finally {
      setAnalyzing(false);
    }
  }, [analyzing, captureFrame, toast, onAnalyzed]);

  // Auto-capture loop
  useEffect(() => {
    if (!active || !autoCapture) {
      setCountdown(0);
      return;
    }
    let cancelled = false;
    let remaining = Math.ceil(AUTO_INTERVAL_MS / 1000);
    setCountdown(remaining);

    const tick = setInterval(() => {
      if (cancelled) return;
      remaining -= 1;
      if (remaining <= 0) {
        setCountdown(0);
        void analyzeCapture();
        remaining = Math.ceil(AUTO_INTERVAL_MS / 1000);
      } else {
        setCountdown(remaining);
      }
    }, 1000);

    return () => {
      cancelled = true;
      clearInterval(tick);
    };
  }, [active, autoCapture, analyzeCapture]);

  // Cleanup on unmount
  useEffect(() => stopStream, [stopStream]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Camera className="h-4 w-4 text-sky-500" />
            Live webcam feed
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Grant camera access, then capture a snapshot to detect faces and emotions in
            real time. Enable auto-capture to refresh every 5 seconds.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-black/90">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-cover ${active ? 'block' : 'hidden'}`}
              style={{ transform: 'scaleX(-1)' }}
            />
            {!active && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                <CameraOff className="h-12 w-12" />
                <p className="text-sm">Camera is off</p>
                <Button onClick={startCamera} disabled={starting} variant="secondary">
                  {starting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="mr-2 h-4 w-4" />
                  )}
                  {starting ? 'Starting…' : 'Start camera'}
                </Button>
              </div>
            )}
            {active && (
              <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                LIVE
              </div>
            )}
            {active && autoCapture && countdown > 0 && !analyzing && (
              <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
                Next capture in {countdown}s
              </div>
            )}
            {analyzing && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <div className="flex items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-sm text-white">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing snapshot…
                </div>
              </div>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />

          <div className="flex flex-wrap items-center gap-3">
            {active ? (
              <Button variant="secondary" onClick={stopCamera} className="gap-2">
                <Square className="h-4 w-4" />
                Stop camera
              </Button>
            ) : (
              <Button onClick={startCamera} disabled={starting} className="gap-2">
                {starting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                {starting ? 'Starting…' : 'Start camera'}
              </Button>
            )}
            <Button
              variant="default"
              onClick={analyzeCapture}
              disabled={!active || analyzing}
              className="gap-2"
            >
              {analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
              Capture &amp; analyze
            </Button>

            <div className="flex items-center gap-2">
              <Switch
                id="auto-capture"
                checked={autoCapture}
                onCheckedChange={setAutoCapture}
                disabled={!active}
              />
              <Label htmlFor="auto-capture" className="flex items-center gap-1 text-sm">
                <Activity className="h-3.5 w-3.5" />
                Auto-capture every 5s
              </Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Latest detection
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setResult(null);
                setLastCapture(null);
              }}
              className="gap-1"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>
          <ResultPanel result={result} imageSrc={lastCapture ?? undefined} />
        </div>
      )}

      {!result && (
        <div className="flex items-center justify-center rounded-lg border border-dashed border-border/60 p-8 text-center text-sm text-muted-foreground">
          <Camera className="mr-2 h-4 w-4" />
          Start the camera and capture a frame to see live emotion detection.
        </div>
      )}
    </div>
  );
}
