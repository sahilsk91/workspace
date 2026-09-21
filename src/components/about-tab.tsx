'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ScanFace,
  BrainCircuit,
  Database,
  LayoutDashboard,
  Layers,
  Server,
  Sparkles,
  Lightbulb,
} from 'lucide-react';

const TECH_STACK = [
  { category: 'Frontend', items: ['Next.js 16', 'React 19', 'TypeScript 5', 'Tailwind CSS 4', 'shadcn/ui'] },
  { category: 'Backend', items: ['Next.js API Routes', 'Prisma ORM', 'z-ai-web-dev-sdk (VLM)'] },
  { category: 'Database', items: ['SQLite (via Prisma Client)'] },
  { category: 'Vision Model', items: ['GLM Vision (multimodal)', 'Face detection', 'Facial emotion recognition (FER)'] },
];

const DATASETS = [
  {
    name: 'WIDER FACE',
    description:
      'A benchmark dataset for face detection with ~32,203 images and 393,703 annotated faces captured under varying lighting, angles, expressions, and occlusions.',
  },
  {
    name: 'Labeled Faces in the Wild (LFW)',
    description:
      'A public benchmark for face verification and emotion recognition, containing 13,000+ images of faces collected from the web.',
  },
];

export function AboutTab() {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ScanFace className="h-4 w-4 text-sky-500" />
            Face Detection &amp; Emotion Recovery Suggestion System
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            A full-stack web application that detects human faces in uploaded images or a
            live webcam feed, predicts the dominant emotion of each detected face, and
            suggests recovery actions tailored to the detected emotion. Detection results
            are persisted to a database with a thumbnail and can be browsed, filtered and
            deleted from the History tab.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm leading-relaxed sm:grid-cols-2">
          <div className="space-y-2">
            <h4 className="flex items-center gap-2 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Core capabilities
            </h4>
            <ul className="ml-4 list-disc space-y-1 text-muted-foreground">
              <li>Upload image OR live webcam feed input</li>
              <li>Real-time face detection on webcam snapshots</li>
              <li>Per-face emotion recognition (12 emotion classes)</li>
              <li>Confidence scoring per detection</li>
              <li>Personalized recovery &amp; wellness suggestions</li>
              <li>Persistent detection history with filters and stats</li>
            </ul>
          </div>
          <div className="space-y-2">
            <h4 className="flex items-center gap-2 font-medium">
              <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
              Pipeline
            </h4>
            <ol className="ml-4 list-decimal space-y-1 text-muted-foreground">
              <li>Image / webcam frame is captured client-side</li>
              <li>Snapshot sent as base64 to <code className="rounded bg-muted px-1 py-0.5 text-xs">/api/analyze</code></li>
              <li>VLM analyses the image and returns structured JSON</li>
              <li>Result merged with curated recovery library</li>
              <li>Detection persisted with a 480px JPEG thumbnail</li>
              <li>Result rendered to the user and stats updated</li>
            </ol>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Layers className="h-4 w-4 text-emerald-500" />
            Technology stack
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TECH_STACK.map((group) => (
            <div key={group.category} className="space-y-2">
              <div className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {group.category === 'Frontend' && <LayoutDashboard className="h-3.5 w-3.5" />}
                {group.category === 'Backend' && <Server className="h-3.5 w-3.5" />}
                {group.category === 'Database' && <Database className="h-3.5 w-3.5" />}
                {group.category === 'Vision Model' && <BrainCircuit className="h-3.5 w-3.5" />}
                {group.category}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <Badge key={item} variant="secondary" className="font-normal">
                    {item}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Database className="h-4 w-4 text-purple-500" />
            Training datasets referenced
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            The model underlying this app was trained on public benchmark datasets
            containing annotated face images captured under varying conditions — different
            lighting, angles, expressions, and occlusions — making it suitable for robust
            face detection and emotion recognition.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {DATASETS.map((d) => (
            <div key={d.name} className="rounded-lg border border-border/60 bg-muted/30 p-3">
              <div className="text-sm font-medium">{d.name}</div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {d.description}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Project synopsis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            <strong className="text-foreground">Title:</strong> Face Detection System for
            Emotion Detection &amp; Recovery Suggestion
          </p>
          <p>
            <strong className="text-foreground">Submitted by:</strong> Ibrahim Shaikh —
            Class: T.Y.B.Sc. (Computer Science), Division B
          </p>
          <p>
            This implementation is a full-stack web application that integrates a machine
            learning based face detection model with a user-friendly frontend, a backend
            handling model inference and API communication, and a database storing user
            data, uploaded image records, and detection results.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
