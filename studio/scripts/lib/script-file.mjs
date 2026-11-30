import path from "node:path";

export const PLATFORMS = ["tiktok", "instagram", "youtube"];
export const THEMES = ["sunset", "ocean", "neon", "forest", "mono"];
export const DEFAULT_VOICE = "TX3LPaxmHKxFdv7VOQHJ"; // ElevenLabs premade "Liam"

const ID_PATTERN = /^[a-z0-9][a-z0-9-_]{0,79}$/i;

// Validates a script file and fills in defaults. Throws with a readable message.
export function normalizeScript(raw, sourcePath = "") {
  const errors = [];
  const s = { ...raw };
  const baseDir = sourcePath ? path.dirname(sourcePath) : process.cwd();

  if (!s.id) s.id = sourcePath ? path.basename(sourcePath).replace(/\.json$/i, "") : "";
  if (!ID_PATTERN.test(s.id || "")) errors.push(`id "${s.id}" must be letters, numbers, - or _`);
  if (typeof s.voiceover !== "string" || !s.voiceover.trim()) errors.push("voiceover text is required");

  s.hook = typeof s.hook === "string" ? s.hook : "";
  s.voice = s.voice || DEFAULT_VOICE;
  s.theme = s.theme || "sunset";
  if (!THEMES.includes(s.theme)) errors.push(`theme must be one of ${THEMES.join(", ")}`);

  s.account = s.account || "default";
  if (!ID_PATTERN.test(s.account)) errors.push(`account "${s.account}" is not a valid account id`);
  s.platforms = Array.isArray(s.platforms) && s.platforms.length ? s.platforms : ["tiktok"];
  for (const p of s.platforms) {
    if (!PLATFORMS.includes(p)) errors.push(`unknown platform "${p}"`);
  }

  s.images = (Array.isArray(s.images) ? s.images : []).map((p) =>
    /^https?:\/\//.test(p) ? p : path.resolve(baseDir, p),
  );
  s.backgroundVideo = s.backgroundVideo
    ? /^https?:\/\//.test(s.backgroundVideo)
      ? s.backgroundVideo
      : path.resolve(baseDir, s.backgroundVideo)
    : null;
  s.handle = s.handle || "";
  s.caption = s.caption || s.hook || "";
  s.hashtags = Array.isArray(s.hashtags) ? s.hashtags : [];
  s.affiliateLink = s.affiliateLink || "";

  if (errors.length) {
    throw new Error(`${sourcePath || "script"}: ${errors.join("; ")}`);
  }
  return s;
}

// Builds the post caption ContentMachine reads from <video>.txt.
// Affiliate posts get a disclosure so they stay within FTC/platform rules.
export function buildPostCaption(s) {
  const tags = s.hashtags
    .map((t) => String(t).trim())
    .filter(Boolean)
    .map((t) => (t.startsWith("#") ? t : `#${t}`));
  const parts = [s.caption.trim()];
  if (s.affiliateLink) {
    parts.push(`${s.affiliateLink} (affiliate link)`);
    if (!tags.some((t) => /^#ad$/i.test(t))) tags.unshift("#ad");
  }
  if (tags.length) parts.push(tags.join(" "));
  return parts.filter(Boolean).join("\n\n");
}
