// Turn ElevenLabs character-level alignment into word-level Remotion captions.
// Output tokens follow @remotion/captions conventions: every word after the
// first starts with a space so createTikTokStyleCaptions can join them.

export function alignmentToCaptions(alignment) {
  if (!alignment) return [];
  const chars = alignment.characters || [];
  const starts = alignment.character_start_times_seconds || [];
  const ends = alignment.character_end_times_seconds || [];
  const words = [];
  let current = null;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (/\s/.test(ch)) {
      if (current) {
        words.push(current);
        current = null;
      }
      continue;
    }
    if (!current) {
      current = { text: "", startMs: Math.round(starts[i] * 1000), endMs: 0 };
    }
    current.text += ch;
    current.endMs = Math.round(ends[i] * 1000);
  }
  if (current) words.push(current);

  return words.map((w, i) => ({
    text: i === 0 ? w.text : ` ${w.text}`,
    startMs: w.startMs,
    endMs: Math.max(w.endMs, w.startMs + 1),
    timestampMs: Math.round((w.startMs + w.endMs) / 2),
    confidence: null,
  }));
}

export function speechDurationSeconds(captions) {
  if (captions.length === 0) return 0;
  return captions[captions.length - 1].endMs / 1000;
}
