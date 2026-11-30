import { z } from "zod";

export const captionSchema = z.object({
  text: z.string(),
  startMs: z.number(),
  endMs: z.number(),
  timestampMs: z.number().nullable(),
  confidence: z.number().nullable(),
});

export const themes = ["sunset", "ocean", "neon", "forest", "mono"] as const;

export const shortSchema = z.object({
  hook: z.string(),
  audioSrc: z.string().nullable(),
  captions: z.array(captionSchema),
  images: z.array(z.string()),
  backgroundVideo: z.string().nullable(),
  theme: z.enum(themes),
  durationInSeconds: z.number().positive(),
  handle: z.string(),
});

export type ShortProps = z.infer<typeof shortSchema>;
