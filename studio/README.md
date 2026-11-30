# ContentMachine Studio

Turns a short script file into a finished vertical video and drops it into
ContentMachine's posting queues.

```
script.json -> ElevenLabs voiceover (word timestamps) -> Remotion render (1080x1920)
            -> output/studio/<id>.mp4 -> queue/<account>/<platform>/pending/<id>.mp4 + .txt
```

Each video gets an animated background (gradient theme, your images with a
Ken Burns pan, or a background clip), a pop-in hook card, word-by-word
TikTok-style captions synced to the voice, a handle watermark and a progress bar.

## Setup

1. Node 20+ and the main ContentMachine setup (see `../SETUP.md`).
2. `cd studio && npm install`
3. Add your ElevenLabs key to ContentMachine's `.env` (or `studio/.env`):

   ```
   ELEVENLABS_API_KEY=your-key
   ```

4. Optional: `REMOTION_BROWSER_EXECUTABLE=/path/to/chrome` to use an existing
   Chrome. Otherwise Remotion downloads its own headless Chrome on first render.

## Make videos

```bash
cd studio
npm run make -- ../content/scripts/example-octopus-facts.json   # one video
npm run make -- ../content/scripts                               # every script in the folder
```

Flags:

- `--dry-run` checks the script files without spending credits.
- `--no-queue` renders to `output/studio/` without queueing.
- `--force` re-renders videos that already exist. Voiceovers are cached in
  `studio/public/jobs/<id>/`, so re-rendering does not use ElevenLabs credits
  unless the text or voice changed.

Already-rendered videos are skipped, so you can keep adding scripts to a folder
and rerun the same command.

Preview and tweak the design live with `npm run studio`.

## Script file

```json
{
  "id": "octopus-facts",
  "hook": "Octopuses are basically aliens",
  "voiceover": "Octopuses have three hearts, blue blood, and nine brains...",
  "voice": "TX3LPaxmHKxFdv7VOQHJ",
  "theme": "ocean",
  "images": ["images/octopus-1.jpg", "images/octopus-2.jpg"],
  "backgroundVideo": null,
  "handle": "@yourhandle",
  "caption": "Octopuses are wild. Which fact surprised you most?",
  "hashtags": ["facts", "octopus"],
  "affiliateLink": "",
  "account": "default",
  "platforms": ["tiktok", "instagram", "youtube"]
}
```

| Field | Notes |
| --- | --- |
| `id` | File name for the video. Defaults to the script's file name. |
| `voiceover` | Required. What the voice says; captions come from it. |
| `hook` | Text card shown for the first ~3 seconds. |
| `voice` | ElevenLabs voice id. Default is "Liam" (energetic creator voice). |
| `theme` | `sunset`, `ocean`, `neon`, `forest` or `mono`. Used when there are no images or background video. |
| `images` | Paths relative to the script file, or URLs. Spread evenly across the video. |
| `backgroundVideo` | One clip (muted) used as the background instead. |
| `caption`, `hashtags` | Written to the `.txt` caption ContentMachine posts with. |
| `affiliateLink` | Optional. Added to the caption with an "(affiliate link)" label and `#ad`, which FTC rules and the platforms require. |
| `account`, `platforms` | Which ContentMachine account queues get the video. |

## Tests

```bash
npm test          # library tests (captions, script validation, queueing)
npm run typecheck # Remotion components
```
