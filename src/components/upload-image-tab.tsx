'use client';

import { useCallback, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { ResultPanel } from '@/components/result-panel';
import { AnalyzeResponse } from '@/lib/types';
import {
  Upload,
  ImagePlus,
  Loader2,
  Trash2,
  Sparkles,
  Wand2,
  History,
} from 'lucide-react';

const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8 MB
const ACCEPTED = 'image/png,image/jpeg,image/webp,image/bmp,image/gif';

interface UploadImageTabProps {
  onAnalyzed?: () => void;
}

export function UploadImageTab({ onAnalyzed }: UploadImageTabProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [dragging, setDragging] = useState(false);
  const { toast } = useToast();

  const readFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        toast({
          variant: 'destructive',
          title: 'Not an image',
          description: 'Please pick a PNG, JPEG, WebP, BMP or GIF file.',
        });
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        toast({
          variant: 'destructive',
          title: 'File too large',
          description: 'Please pick an image under 8 MB.',
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setImage(reader.result as string);
        setFileName(file.name);
        setResult(null);
      };
      reader.onerror = () => {
        toast({
          variant: 'destructive',
          title: 'Could not read file',
          description: 'Try a different image file.',
        });
      };
      reader.readAsDataURL(file);
    },
    [toast],
  );

  const handlePickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) readFile(file);
  };

  const analyze = async () => {
    if (!image) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image, sourceType: 'upload', persist: true }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Analysis failed (status ${res.status})`);
      }
      const data = (await res.json()) as AnalyzeResponse;
      setResult(data);
      toast({
        title: 'Analysis complete',
        description: `Detected ${data.faceCount} ${
          data.faceCount === 1 ? 'face' : 'faces'
        } — ${data.emotion}`,
      });
      onAnalyzed?.();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Analysis failed',
        description: err instanceof Error ? err.message : 'Unknown error.',
      });
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setImage(null);
    setFileName('');
    setResult(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="upload">
        <TabsList>
          <TabsTrigger value="upload">
            <Upload className="mr-2 h-4 w-4" />
            Upload
          </TabsTrigger>
        </TabsList>
        <TabsContent value="upload" className="mt-4 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ImagePlus className="h-4 w-4 text-sky-500" />
                Upload an image
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Drop a photo here or browse. PNG, JPEG, WebP, BMP and GIF up to 8 MB.
              </p>
            </CardHeader>
            <CardContent>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                  dragging
                    ? 'border-sky-400 bg-sky-500/5'
                    : 'border-border bg-muted/30 hover:border-sky-300'
                }`}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPTED}
                  onChange={handlePickFile}
                  className="sr-only"
                />
                {image ? (
                  <div className="w-full space-y-3">
                    <img
                      src={image}
                      alt="Selected"
                      className="mx-auto max-h-64 rounded-lg border border-border object-contain"
                    />
                    <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                      <span className="truncate">{fileName || 'Pasted image'}</span>
                      <Button variant="ghost" size="sm" onClick={reset} disabled={loading}>
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="flex flex-col items-center gap-2 px-4 py-2 text-sm"
                  >
                    <ImagePlus className="h-10 w-10 text-muted-foreground" />
                    <span className="font-medium text-foreground">
                      Drag &amp; drop or click to browse
                    </span>
                    <span className="text-xs text-muted-foreground">
                      JPG, PNG, WEBP, BMP, GIF — max 8 MB
                    </span>
                  </button>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button
                  onClick={analyze}
                  disabled={!image || loading}
                  className="gap-2"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Wand2 className="h-4 w-4" />
                  )}
                  {loading ? 'Analyzing…' : 'Analyze image'}
                </Button>
                <Button
                  variant="outline"
                  onClick={reset}
                  disabled={!image || loading}
                  className="gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear
                </Button>
              </div>

              {loading && (
                <div className="mt-4 space-y-1">
                  <Progress value={70} className="h-1" />
                  <p className="text-xs text-muted-foreground">
                    Calling the vision model — this can take a few seconds.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {result && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>Detection result</span>
              </div>
              <ResultPanel result={result} imageSrc={image ?? undefined} />
            </div>
          )}

          {!result && !loading && (
            <div className="flex items-center justify-center rounded-lg border border-dashed border-border/60 p-8 text-center text-sm text-muted-foreground">
              <History className="mr-2 h-4 w-4" />
              Upload an image and hit Analyze to see detected emotions &amp; recovery
              suggestions here.
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
