# Face Mood Reader

Point a webcam at a face or upload a photo and get a reading of the dominant emotion, per-face confidence, approximate regions, and a short list of suggested actions. Every result is saved so you can look at history and aggregate stats.

Built as a Next.js App Router project with a live webcam tab, an upload tab, a result panel, history, and an about tab. The vision call goes through `src/lib/face-analysis.ts` using the Z.ai SDK.

## How it works

```
live webcam (live-webcam-tab.tsx)  \
                                    -> POST /api/analyze -> face-analysis.ts
image upload (upload-image-tab.tsx) /
                                          |
                                          v
                              /api/detections + Prisma DB
                                          |
                                          v
                        result-panel.tsx, history-tab.tsx, /api/stats
```

`face-analysis.ts` constrains the model to a fixed set of emotions (`happy`, `sad`, `angry`, `surprised`, and the rest of `ALLOWED_EMOTIONS`) and returns a typed `FaceAnalysisResult` with face count, confidence band, scores per face, and action items. That shape is what the database stores and what the UI renders, so a bad model response never breaks the page.

## Run it

```bash
npm install
npx prisma db push
npm run dev                 # http://localhost:3000
```

The vision provider needs `.z-ai-config` locally or `ZAI` credentials in the environment. Browser webcam access requires `localhost` or HTTPS; opening the dev server over a LAN IP will not grant camera permission.

## Honest limits

Emotion recognition from faces is weak science. Lighting, angle, glasses, skin tone, and cultural display rules move the scores more than the person's actual state, and a confident label is still a guess. Treat the output as a demo of a vision pipeline, not a psychological assessment, and do not use it for hiring, grading, or anything that affects a person.

There is no authentication or retention policy. `db/custom.db` stores history locally and is gitignored along with `.env`, so do not deploy it with real photos of people without consent and a deletion path.
