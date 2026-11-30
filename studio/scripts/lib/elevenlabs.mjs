import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const API = "https://api.elevenlabs.io/v1";

export function ttsCacheKey({ text, voice, model }) {
  return crypto.createHash("sha256").update(JSON.stringify({ text, voice, model })).digest("hex").slice(0, 16);
}

// Generates speech with per-character timestamps. Results are cached in jobDir
// so re-rendering a video never spends ElevenLabs credits twice.
export async function synthesize({ text, voice, model = "eleven_multilingual_v2", jobDir, apiKey }) {
  const key = ttsCacheKey({ text, voice, model });
  const audioPath = path.join(jobDir, "voice.mp3");
  const metaPath = path.join(jobDir, "voice.json");
  try {
    const meta = JSON.parse(await fs.readFile(metaPath, "utf8"));
    if (meta.key === key) {
      await fs.access(audioPath);
      return { audioPath, alignment: meta.alignment, cached: true };
    }
  } catch {
    // no cache yet
  }

  if (!apiKey) {
    throw new Error("ELEVENLABS_API_KEY is not set. Add it to ContentMachine's .env file.");
  }
  const res = await fetch(`${API}/text-to-speech/${encodeURIComponent(voice)}/with-timestamps`, {
    method: "POST",
    headers: { "xi-api-key": apiKey, "content-type": "application/json" },
    body: JSON.stringify({
      text,
      model_id: model,
      voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    }),
  });
  if (!res.ok) {
    throw new Error(`ElevenLabs TTS failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
  }
  const data = await res.json();
  const alignment = data.alignment || data.normalized_alignment;
  await fs.mkdir(jobDir, { recursive: true });
  await fs.writeFile(audioPath, Buffer.from(data.audio_base64, "base64"));
  await fs.writeFile(metaPath, JSON.stringify({ key, alignment }), "utf8");
  return { audioPath, alignment, cached: false };
}
