import fs from "node:fs/promises";
import path from "node:path";

// Copies a rendered video plus its caption into ContentMachine's per-account
// pending queues: queue/<account>/<platform>/pending/<id>.mp4 + <id>.txt
export async function enqueue({ projectRoot, videoPath, id, account, platforms, caption }) {
  const written = [];
  for (const platform of platforms) {
    const dir = path.join(projectRoot, "queue", account, platform, "pending");
    await fs.mkdir(dir, { recursive: true });
    const dest = path.join(dir, `${id}.mp4`);
    await fs.copyFile(videoPath, dest);
    await fs.writeFile(path.join(dir, `${id}.txt`), caption + "\n", "utf8");
    written.push(dest);
  }
  return written;
}
