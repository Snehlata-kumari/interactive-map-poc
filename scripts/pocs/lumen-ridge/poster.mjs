/**
 * A video's first frame as a PNG, at full size, without ffmpeg: headless
 * Chrome seeks the clip, draws the frame on a canvas and sends it back.
 * Used for each façade video's poster (the scene image) and for tracing.
 *
 *   await grabFrames([{ video, out }], { chrome })
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const PAGE = `<!doctype html><script>
(async () => {
  const jobs = await (await fetch("/jobs")).json();
  for (const j of jobs) {
    try {
      const v = document.createElement("video");
      v.muted = true; v.preload = "auto"; v.src = "/video/" + j.i;
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error("cannot load")); });
      await new Promise((ok) => { v.onseeked = ok; v.currentTime = 0.05; });
      const c = Object.assign(document.createElement("canvas"), { width: v.videoWidth, height: v.videoHeight });
      c.getContext("2d").drawImage(v, 0, 0);
      const png = await new Promise((ok) => c.toBlob(ok, "image/png"));
      await fetch("/done/" + j.i, { method: "POST", body: png });
    } catch (e) { await fetch("/fail/" + j.i, { method: "POST", body: String(e) }); }
  }
  await fetch("/all-done", { method: "POST" });
})();
</script>`;

function sendFile(req, res, file) {
  const size = fs.statSync(file).size;
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? "");
  const start = m ? +m[1] : 0, end = m && m[2] ? +m[2] : size - 1;
  res.writeHead(m ? 206 : 200, { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Content-Length": end - start + 1, ...(m && { "Content-Range": `bytes ${start}-${end}/${size}` }) });
  fs.createReadStream(file, { start, end }).pipe(res);
}

export async function grabFrames(jobs, { chrome = "google-chrome" } = {}) {
  let finish;
  const finished = new Promise((ok) => (finish = ok));
  const failed = [];
  const server = http.createServer((req, res) => {
    const p = new URL(req.url, "http://x").pathname;
    const body = () => new Promise((ok) => { const b = []; req.on("data", (d) => b.push(d)); req.on("end", () => ok(Buffer.concat(b))); });
    if (p === "/") { res.writeHead(200, { "Content-Type": "text/html" }); return res.end(PAGE); }
    if (p === "/jobs") return res.end(JSON.stringify(jobs.map((_, i) => ({ i }))));
    if (p.startsWith("/video/")) return sendFile(req, res, jobs[+p.slice(7)].video);
    if (p.startsWith("/done/")) return body().then((b) => { fs.writeFileSync(jobs[+p.slice(6)].out, b); res.end(); });
    if (p.startsWith("/fail/")) return body().then((b) => { failed.push(`${jobs[+p.slice(6)].video}: ${b}`); res.end(); });
    if (p === "/all-done") { res.end(); return finish(); }
    res.writeHead(404); res.end();
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "lr-chrome-"));
  const proc = spawn(chrome, ["--headless=new", "--mute-audio", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
  const timeout = setTimeout(() => { failed.push("timed out"); finish(); }, 60_000 + 20_000 * jobs.length);
  await finished;
  clearTimeout(timeout);
  proc.kill();
  server.close();
  await new Promise((ok) => setTimeout(ok, 500));
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  if (failed.length) throw new Error(`Frame grab failed:\n${failed.join("\n")}`);
}
