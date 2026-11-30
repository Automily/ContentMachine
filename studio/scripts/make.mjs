#!/usr/bin/env node
// Render short-form videos from script files and drop them into ContentMachine queues.
//
//   npm run make -- content/scripts/my-video.json
//   npm run make -- content/scripts/            (every *.json in the folder)
//   flags: --force (re-render existing)  --no-queue (render only)  --dry-run (validate only)

import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { alignmentToCaptions, speechDurationSeconds } from "./lib/alignment.mjs";
import { synthesize } from "./lib/elevenlabs.mjs";
import { enqueue } from "./lib/queue.mjs";
import { buildPostCaption, normalizeScript } from "./lib/script-file.mjs";

const studioRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const projectRoot = path.resolve(studioRoot, "..");
const publicDir = path.join(studioRoot, "public");
const outputDir = path.join(projectRoot, "output", "studio");

for (const envFile of [path.join(projectRoot, ".env"), path.join(studioRoot, ".env")]) {
  if (existsSync(envFile)) process.loadEnvFile(envFile);
}

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const targets = args.filter((a) => !a.startsWith("--"));

if (targets.length === 0) {
  console.error("Usage: npm run make -- <script.json | folder> [--force] [--no-queue] [--dry-run]");
  process.exit(1);
}

async function collectScripts(target) {
  const abs = path.resolve(process.cwd(), target);
  const stat = await fs.stat(abs);
  if (stat.isDirectory()) {
    const names = (await fs.readdir(abs)).filter((n) => n.endsWith(".json")).sort();
    return names.map((n) => path.join(abs, n));
  }
  return [abs];
}

// Copies a local asset into the bundle's public dir and returns its staticFile path.
async function stageAsset(src, jobDir, jobRel, index) {
  if (/^https?:\/\//.test(src)) return src;
  const name = `asset-${index}${path.extname(src).toLowerCase()}`;
  await fs.copyFile(src, path.join(jobDir, name));
  return `${jobRel}/${name}`;
}

async function main() {
  const files = (await Promise.all(targets.map(collectScripts))).flat();
  const scripts = [];
  for (const file of files) {
    const raw = JSON.parse(await fs.readFile(file, "utf8"));
    scripts.push(normalizeScript(raw, file));
  }
  console.log(`Loaded ${scripts.length} script(s).`);
  if (flags.has("--dry-run")) {
    for (const s of scripts) console.log(`  ok  ${s.id}  -> ${s.account}: ${s.platforms.join(", ")}`);
    return;
  }

  await fs.mkdir(outputDir, { recursive: true });
  const todo = scripts.filter((s) => flags.has("--force") || !existsSync(path.join(outputDir, `${s.id}.mp4`)));
  for (const s of scripts) {
    if (!todo.includes(s)) console.log(`  skip ${s.id} (already rendered, use --force to redo)`);
  }
  if (todo.length === 0) return;

  // Phase 1: voiceovers + assets (assets must be in public/ before bundling).
  let failures = 0;
  const jobs = [];
  for (const s of todo) {
    try {
      console.log(`== ${s.id}: preparing`);
      const jobRel = `jobs/${s.id}`;
      const jobDir = path.join(publicDir, jobRel);
      await fs.mkdir(jobDir, { recursive: true });

      const tts = await synthesize({
        text: s.voiceover,
        voice: s.voice,
        jobDir,
        apiKey: process.env.ELEVENLABS_API_KEY,
      });
      console.log(`  voice ${tts.cached ? "(cached)" : "generated"}`);
      const captions = alignmentToCaptions(tts.alignment);

      const images = [];
      for (const [i, img] of s.images.entries()) images.push(await stageAsset(img, jobDir, jobRel, i));
      const backgroundVideo = s.backgroundVideo ? await stageAsset(s.backgroundVideo, jobDir, jobRel, "bg") : null;

      jobs.push({
        s,
        inputProps: {
          hook: s.hook,
          audioSrc: `${jobRel}/voice.mp3`,
          captions,
          images,
          backgroundVideo,
          theme: s.theme,
          durationInSeconds: Math.max(3, speechDurationSeconds(captions) + 0.8),
          handle: s.handle,
        },
      });
    } catch (err) {
      failures++;
      console.error(`  FAILED ${s.id}: ${err.message}`);
    }
  }

  // Phase 2: bundle once, render each video, then queue it.
  if (jobs.length) {
    console.log("\nBundling Remotion project...");
    const serveUrl = await bundle({ entryPoint: path.join(studioRoot, "src", "index.ts"), publicDir });
    const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null;

    for (const { s, inputProps } of jobs) {
      try {
        console.log(`== ${s.id}: rendering`);
        const composition = await selectComposition({ serveUrl, id: "Short", inputProps, browserExecutable });
        const outPath = path.join(outputDir, `${s.id}.mp4`);
        let lastPct = -1;
        await renderMedia({
          composition,
          serveUrl,
          codec: "h264",
          outputLocation: outPath,
          inputProps,
          browserExecutable,
          crf: 20,
          onProgress: ({ progress }) => {
            const pct = Math.floor(progress * 10) * 10;
            if (pct !== lastPct) {
              lastPct = pct;
              process.stdout.write(`  render ${pct}%\r`);
            }
          },
        });
        console.log(`  rendered ${path.relative(projectRoot, outPath)} (${inputProps.durationInSeconds.toFixed(1)}s)`);

        if (!flags.has("--no-queue")) {
          const queued = await enqueue({
            projectRoot,
            videoPath: outPath,
            id: s.id,
            account: s.account,
            platforms: s.platforms,
            caption: buildPostCaption(s),
          });
          for (const q of queued) console.log(`  queued ${path.relative(projectRoot, q)}`);
        }
      } catch (err) {
        failures++;
        console.error(`  FAILED ${s.id}: ${err.message}`);
      }
    }
  }

  if (failures) {
    console.error(`\n${failures} video(s) failed.`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
