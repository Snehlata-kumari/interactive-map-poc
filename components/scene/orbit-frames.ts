import { readMp4, type Mp4Track } from "@/lib/mp4-samples";

/** Decoded frames kept for going back and forth (each a full-size bitmap). */
const KEEP = 9;
/** Further ahead than this, start again from the frame's key frame instead of decoding on. */
const RUN_AHEAD = 8;

/**
 * Any frame of an orbit video, drawn on a canvas by WebCodecs: much faster
 * than seeking a <video> (which goes through the whole media pipeline per
 * seek), so dragging and autoplay stay smooth. Going forward it keeps
 * decoding where it left off; otherwise it starts at the frame's key frame
 * (one every 3 frames in the scrubbable videos) and keeps the frames it
 * decodes on the way, so turning back is cheap too. `show(f)` asks for a
 * frame; `onShown(f)` fires once it is on the canvas (only the latest asked
 * for is drawn). `open` rejects where WebCodecs or the codec is missing;
 * `onFailed` fires if the decoder breaks later.
 */
export class OrbitFrames {
  onShown: (frame: number) => void = () => {};
  /** The decoder broke for good (the caller falls back to seeking the video). */
  onFailed: () => void = () => {};
  private cache = new Map<number, ImageBitmap>();
  private want = -1;
  private target = -1;
  private sent = -1;
  private timer = 0;
  private closed = false;

  private constructor(private track: Mp4Track, private data: Uint8Array, private decoder: VideoDecoder, private ctx: CanvasRenderingContext2D) {}

  get frames() { return this.track.samples.length; }

  static async open(url: string, canvas: HTMLCanvasElement): Promise<OrbitFrames> {
    if (typeof VideoDecoder === "undefined") throw new Error("no WebCodecs");
    const buffer = await (await fetch(url)).arrayBuffer();
    const track = readMp4(buffer);
    const config: VideoDecoderConfig = { codec: track.codec, codedWidth: track.width, codedHeight: track.height, description: track.description, optimizeForLatency: true };
    if (!(await VideoDecoder.isConfigSupported(config)).supported) throw new Error(`codec ${track.codec} not supported`);
    canvas.width = track.width;
    canvas.height = track.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2D canvas");
    let self: OrbitFrames | null = null;
    const decoder = new VideoDecoder({ output: (f) => self?.decoded(f) ?? f.close(), error: () => self?.reset() });
    decoder.configure(config);
    self = new OrbitFrames(track, new Uint8Array(buffer), decoder, ctx);
    return self;
  }

  show(frame: number) {
    this.want = Math.min(this.frames - 1, Math.max(0, Math.round(frame)));
    this.pump();
  }

  close() {
    this.closed = true;
    clearTimeout(this.timer);
    if (this.decoder.state !== "closed") this.decoder.close();
    for (const b of this.cache.values()) b.close();
    this.cache.clear();
  }

  private pump() {
    if (this.closed || this.target >= 0 || this.want < 0) return;
    const f = this.want, cached = this.cache.get(f);
    if (cached) return this.draw(f, cached);
    this.target = f;
    let from = f;
    if (this.sent >= 0 && f > this.sent && f - this.sent <= RUN_AHEAD) from = this.sent + 1;
    else while (from > 0 && !this.track.samples[from].key) from--;
    for (let i = from; i <= f; i++) {
      const s = this.track.samples[i];
      this.decoder.decode(new EncodedVideoChunk({ type: s.key ? "key" : "delta", timestamp: i, data: this.data.subarray(s.offset, s.offset + s.size) }));
    }
    this.sent = f;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.reset(), 1500); // a frame that never came out
  }

  private decoded(frame: VideoFrame) {
    const i = frame.timestamp;
    if (this.closed) return frame.close();
    if (i === this.target) {
      this.ctx.drawImage(frame, 0, 0);
      frame.close();
      clearTimeout(this.timer);
      this.target = -1;
      this.onShown(i);
      return this.pump();
    }
    // Frames decoded on the way to the one asked for: kept, for turning back.
    createImageBitmap(frame).then((bitmap) => {
      frame.close();
      if (this.closed) return bitmap.close();
      this.cache.get(i)?.close();
      this.cache.set(i, bitmap);
      for (const k of this.cache.keys()) {
        if (this.cache.size <= KEEP) break;
        if (k !== i) { this.cache.get(k)!.close(); this.cache.delete(k); }
      }
    }, () => frame.close());
  }

  private draw(f: number, bitmap: ImageBitmap) {
    this.ctx.drawImage(bitmap, 0, 0);
    // Most recently used last, so the oldest go first.
    this.cache.delete(f);
    this.cache.set(f, bitmap);
    this.onShown(f);
  }

  /** Start over from a key frame next time (after a decoder error or a lost frame). */
  private reset() {
    clearTimeout(this.timer);
    this.target = -1;
    this.sent = -1;
    if (this.closed) return;
    if (this.decoder.state === "closed") return this.onFailed(); // a decode error closes it
    this.decoder.reset();
    this.decoder.configure({ codec: this.track.codec, codedWidth: this.track.width, codedHeight: this.track.height, description: this.track.description, optimizeForLatency: true });
    this.pump();
  }
}
