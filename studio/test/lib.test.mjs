import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { alignmentToCaptions, speechDurationSeconds } from "../scripts/lib/alignment.mjs";
import { enqueue } from "../scripts/lib/queue.mjs";
import { buildPostCaption, normalizeScript } from "../scripts/lib/script-file.mjs";

test("alignmentToCaptions groups characters into spaced word tokens", () => {
  const text = "Hi there  you";
  const chars = [...text];
  const caps = alignmentToCaptions({
    characters: chars,
    character_start_times_seconds: chars.map((_, i) => i * 0.1),
    character_end_times_seconds: chars.map((_, i) => i * 0.1 + 0.1),
  });
  assert.deepEqual(caps.map((c) => c.text), ["Hi", " there", " you"]);
  assert.equal(caps[0].startMs, 0);
  assert.equal(caps[0].endMs, 200);
  assert.equal(caps[2].startMs, 1000);
  assert.equal(speechDurationSeconds(caps), 1.3);
  assert.deepEqual(alignmentToCaptions(null), []);
});

test("normalizeScript fills defaults and rejects bad input", () => {
  const s = normalizeScript({ voiceover: "hello" }, "/x/my-video.json");
  assert.equal(s.id, "my-video");
  assert.deepEqual(s.platforms, ["tiktok"]);
  assert.equal(s.account, "default");
  assert.throws(() => normalizeScript({ id: "a", voiceover: "" }), /voiceover/);
  assert.throws(() => normalizeScript({ id: "a", voiceover: "x", platforms: ["myspace"] }), /myspace/);
  assert.throws(() => normalizeScript({ id: "../evil", voiceover: "x" }), /id/);
  assert.throws(() => normalizeScript({ id: "a", voiceover: "x", account: "../../etc" }), /account/);
});

test("buildPostCaption adds hashtags and affiliate disclosure", () => {
  const plain = buildPostCaption(normalizeScript({ id: "a", voiceover: "x", caption: "Hi", hashtags: ["fyp", "#facts"] }));
  assert.equal(plain, "Hi\n\n#fyp #facts");
  const aff = buildPostCaption(
    normalizeScript({ id: "a", voiceover: "x", caption: "Hi", hashtags: ["fyp"], affiliateLink: "https://ex.com/r" }),
  );
  assert.match(aff, /https:\/\/ex\.com\/r \(affiliate link\)/);
  assert.match(aff, /#ad #fyp/);
});

test("enqueue writes video and caption into each platform's pending folder", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "studio-q-"));
  const video = path.join(root, "v.mp4");
  await fs.writeFile(video, "fake");
  const out = await enqueue({ projectRoot: root, videoPath: video, id: "clip", account: "acc1", platforms: ["tiktok", "youtube"], caption: "cap" });
  assert.equal(out.length, 2);
  assert.equal(await fs.readFile(path.join(root, "queue/acc1/youtube/pending/clip.txt"), "utf8"), "cap\n");
  await fs.access(path.join(root, "queue/acc1/tiktok/pending/clip.mp4"));
});
