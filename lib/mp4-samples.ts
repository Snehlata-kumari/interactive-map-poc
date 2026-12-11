/**
 * The video track of an MP4 (H.264) in the browser: what a WebCodecs
 * VideoDecoder needs to decode any frame (codec string, avcC description,
 * size) and where each sample is, in decode order. The browser twin of
 * scripts/pocs/maserati-island/demux.mjs, for the scrubbable videos that
 * script's build writes (no B-frames, so decode order = frame order).
 */
export interface Mp4Track {
  codec: string;
  description: Uint8Array;
  width: number;
  height: number;
  /** Per frame: its bytes in the file and whether it is a key frame. */
  samples: { offset: number; size: number; key: boolean }[];
}

export function readMp4(buffer: ArrayBuffer): Mp4Track {
  const b = new Uint8Array(buffer), dv = new DataView(buffer);
  const type = (o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  type Box = { type: string; start: number; end: number };
  const boxes = (from: number, to: number) => {
    const out: Box[] = [];
    for (let o = from; o + 8 <= to; ) {
      let size = dv.getUint32(o), head = 8;
      if (size === 1) { size = Number(dv.getBigUint64(o + 8)); head = 16; }
      if (size === 0) size = to - o;
      if (size < head) break;
      out.push({ type: type(o + 4), start: o + head, end: o + size });
      o += size;
    }
    return out;
  };
  const find = (list: Box[], t: string) => {
    const box = list.find((x) => x.type === t);
    if (!box) throw new Error(`MP4: no ${t} box`);
    return box;
  };
  const kids = (box: Box) => boxes(box.start, box.end);

  const trak = kids(find(boxes(0, b.length), "moov")).filter((x) => x.type === "trak")
    .find((t) => type(find(kids(find(kids(t), "mdia")), "hdlr").start + 8) === "vide");
  if (!trak) throw new Error("MP4: no video track");
  const stbl = kids(find(kids(find(kids(find(kids(trak), "mdia")), "minf")), "stbl"));
  const at = (t: string) => find(stbl, t).start + 4; // past a full box's version and flags
  const maybe = (t: string) => (stbl.some((x) => x.type === t) ? at(t) : null);

  const stsd = find(stbl, "stsd"), entry = boxes(at("stsd") + 4, stsd.end)[0];
  if (entry.type !== "avc1" && entry.type !== "avc3") throw new Error(`MP4: not H.264 (${entry.type})`);
  const avcC = find(boxes(entry.start + 78, entry.end), "avcC");
  const description = b.slice(avcC.start, avcC.end);
  const hex = (n: number) => n.toString(16).padStart(2, "0");

  const rows = (o: number, cols: number) => Array.from({ length: dv.getUint32(o) }, (_, i) => Array.from({ length: cols }, (_, k) => dv.getUint32(o + 4 + (i * cols + k) * 4)));
  const sz = at("stsz"), fixed = dv.getUint32(sz), count = dv.getUint32(sz + 4);
  const sizes = Array.from({ length: count }, (_, i) => fixed || dv.getUint32(sz + 8 + i * 4));
  const co64 = maybe("co64");
  const chunks = co64 !== null
    ? Array.from({ length: dv.getUint32(co64) }, (_, i) => Number(dv.getBigUint64(co64 + 4 + i * 8)))
    : rows(at("stco"), 1).map(([o]) => o);
  const stsc = rows(at("stsc"), 3);
  const stss = maybe("stss");
  const keys = stss === null ? null : new Set(rows(stss, 1).map(([n]) => n - 1));

  const samples: Mp4Track["samples"] = [];
  for (let c = 0, i = 0, r = 0; c < chunks.length; c++) {
    while (r + 1 < stsc.length && stsc[r + 1][0] - 1 <= c) r++;
    for (let k = 0, o = chunks[c]; k < stsc[r][1] && i < count; k++, i++) {
      samples.push({ offset: o, size: sizes[i], key: keys ? keys.has(i) : true });
      o += sizes[i];
    }
  }
  return {
    codec: `avc1.${hex(description[1])}${hex(description[2])}${hex(description[3])}`,
    description,
    width: dv.getUint16(entry.start + 24),
    height: dv.getUint16(entry.start + 26),
    samples,
  };
}
