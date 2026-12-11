/**
 * Re-encode a video for scrubbing (dragging seeks it frame by frame), without
 * ffmpeg: demux.mjs reads its H.264 samples, headless Chrome decodes them with
 * WebCodecs, scales each frame, encodes it again with a key frame every `gop`
 * frames, and mp4.mjs boxes the result. Every `stillEvery`-th frame comes back
 * as a PNG (for the poster and for tracing).
 *
 *   await makeScrubbable({ input, out, size: [w, h], gop, bitrate, stillEvery }) → { frames, fps, stills: Map<frame, png> }
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { demux } from "./demux.mjs";
import { writeMp4 } from "./mp4.mjs";

const PAGE = `<!doctype html><script type="module">
const post = (p, body) => fetch(p, { method: "POST", body });
try {
  const cfg = await (await fetch("/config")).json();
  const { width: W, height: H, fps, gop, bitrate, stillEvery, count, timescale } = cfg;
  const avcC = new Uint8Array(await (await fetch("/avcC")).arrayBuffer());
  const canvas = new OffscreenCanvas(W, H), g = canvas.getContext("2d");
  g.imageSmoothingQuality = "high";

  let config;
  for (const codec of ["avc1.640028", "avc1.4d0028", "avc1.420028"]) {
    const c = { codec, width: W, height: H, bitrate, framerate: fps, avc: { format: "avc" } };
    if ((await VideoEncoder.isConfigSupported(c)).supported) { config = c; break; }
  }
  if (!config) throw new Error("no H.264 encoder");
  let description, sent = Promise.resolve(), n = 0, stills = Promise.resolve();
  const enc = new VideoEncoder({
    output: (chunk, meta) => {
      if (meta?.decoderConfig?.description) description = new Uint8Array(meta.decoderConfig.description);
      const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b);
      sent = sent.then(() => post("/chunk?key=" + (chunk.type === "key" ? 1 : 0), b));
    },
    error: (e) => post("/fail", "encoder: " + e),
  });
  enc.configure(config);

  // Decoded frames come out in presentation order.
  const dec = new VideoDecoder({
    output: (frame) => {
      g.drawImage(frame, 0, 0, W, H);
      frame.close();
      const i = n++;
      const out = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
      enc.encode(out, { keyFrame: i % gop === 0 });
      out.close();
      if (i % stillEvery === 0) {
        const shot = canvas.convertToBlob({ type: "image/png" });
        stills = stills.then(async () => post("/still?frame=" + i, await shot));
      }
    },
    error: (e) => post("/fail", "decoder: " + e),
  });
  dec.configure({ codec: cfg.codec, codedWidth: cfg.srcWidth, codedHeight: cfg.srcHeight, description: avcC });
  const meta = await (await fetch("/samples")).json();
  for (let i = 0; i < count; i++) {
    const data = new Uint8Array(await (await fetch("/sample/" + i)).arrayBuffer());
    dec.decode(new EncodedVideoChunk({ type: meta[i].key ? "key" : "delta", timestamp: Math.round((meta[i].pts * 1e6) / timescale), data }));
    while (dec.decodeQueueSize > 8 || enc.encodeQueueSize > 8) await new Promise((ok) => setTimeout(ok, 5));
  }
  await dec.flush();
  await enc.flush();
  await sent;
  await stills;
  await post("/done?codec=" + config.codec, description);
} catch (e) { await post("/fail", String(e?.stack ?? e)); }
</script>`;

export async function makeScrubbable({ input, out, size: [width, height], gop = 3, bitrate = 4_000_000, stillEvery = 15, chrome = "google-chrome" }) {
  const src = demux(fs.readFileSync(input));
  // Frame rate from the typical gap between presentation times.
  const pts = src.samples.map((x) => x.pts).sort((p, q) => p - q);
  const gaps = pts.slice(1).map((p, i) => p - pts[i]).sort((p, q) => p - q);
  const fps = Math.round((src.timescale / gaps[gaps.length >> 1]) * 100) / 100;
  const samples = [], stills = new Map();
  let finish, avcC, codec, failure;
  const finished = new Promise((ok) => (finish = ok));
  const body = (req) => new Promise((ok) => { const b = []; req.on("data", (d) => b.push(d)); req.on("end", () => ok(Buffer.concat(b))); });
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://x"), p = url.pathname;
    if (p === "/") { res.writeHead(200, { "Content-Type": "text/html" }); return res.end(PAGE); }
    if (p === "/config") return res.end(JSON.stringify({ width, height, fps, gop, bitrate, stillEvery, count: src.samples.length, timescale: src.timescale, codec: src.codec, srcWidth: src.width, srcHeight: src.height }));
    if (p === "/avcC") return res.end(src.avcC);
    if (p === "/samples") return res.end(JSON.stringify(src.samples.map((s) => ({ pts: s.pts, key: s.key }))));
    if (p.startsWith("/sample/")) return res.end(src.samples[+p.slice(8)].data);
    if (p === "/still") { stills.set(+url.searchParams.get("frame"), await body(req)); return res.end(); }
    if (p === "/chunk") { samples.push({ data: await body(req), key: url.searchParams.get("key") === "1" }); return res.end(); }
    if (p === "/done") { avcC = await body(req); codec = url.searchParams.get("codec"); res.end(); return finish(); }
    if (p === "/fail") { failure = String(await body(req)); res.end(); return finish(); }
    res.writeHead(404); res.end();
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "scrub-chrome-"));
  const proc = spawn(chrome, ["--headless=new", "--mute-audio", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
  const timeout = setTimeout(() => { failure = "timed out"; finish(); }, 900_000);
  await finished;
  clearTimeout(timeout);
  proc.kill();
  server.close();
  await new Promise((ok) => setTimeout(ok, 500));
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  if (failure) throw new Error(`Re-encoding failed: ${failure}`);
  if (!avcC?.length || !samples[0]?.key) throw new Error("Re-encoding: no decoder config or first frame isn't a key frame");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, writeMp4({ width, height, fps, avcC, samples }));
  return { frames: samples.length, fps, codec, stills };
}
