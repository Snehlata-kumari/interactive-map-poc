/**
 * The video track of an MP4 (H.264), read without ffmpeg: its avcC (decoder
 * config), size, frame rate, and every sample in decode order with its
 * presentation time (ctts applied) and whether it is a key frame.
 *
 *   demux(buffer) → { codec, avcC, width, height, timescale, samples: [{ data, pts, key }] }
 */
export function demux(b) {
  const boxes = (from, to) => {
    const out = [];
    for (let o = from; o + 8 <= to; ) {
      let size = b.readUInt32BE(o), head = 8;
      const type = b.toString("latin1", o + 4, o + 8);
      if (size === 1) { size = Number(b.readBigUInt64BE(o + 8)); head = 16; }
      if (size === 0) size = to - o;
      if (size < head) break;
      out.push({ type, start: o + head, end: o + size });
      o += size;
    }
    return out;
  };
  const find = (list, type) => list.find((x) => x.type === type);
  const kids = (box) => boxes(box.start, box.end);
  const moov = find(boxes(0, b.length), "moov");
  if (!moov) throw new Error("no moov box");
  const trak = kids(moov).filter((x) => x.type === "trak").find((t) => {
    const hdlr = find(kids(find(kids(t), "mdia")), "hdlr");
    return b.toString("latin1", hdlr.start + 8, hdlr.start + 12) === "vide";
  });
  if (!trak) throw new Error("no video track");
  const mdia = find(kids(trak), "mdia"), mdhd = find(kids(mdia), "mdhd");
  const timescale = b[mdhd.start] === 1 ? b.readUInt32BE(mdhd.start + 20) : b.readUInt32BE(mdhd.start + 12);
  const stbl = find(kids(find(kids(mdia), "minf")), "stbl"), s = kids(stbl);
  const full = (t) => { const x = find(s, t); return x && { at: x.start + 4, end: x.end }; };

  // stsd → avc1 → avcC
  const stsd = full("stsd"), avc1 = { start: stsd.at + 4 };
  const entry = boxes(avc1.start, stsd.end)[0];
  if (entry.type !== "avc1" && entry.type !== "avc3") throw new Error(`not H.264: ${entry.type}`);
  const width = b.readUInt16BE(entry.start + 24), height = b.readUInt16BE(entry.start + 26);
  const avcC = find(boxes(entry.start + 78, entry.end), "avcC");
  const config = b.subarray(avcC.start, avcC.end);
  const hex = (n) => n.toString(16).padStart(2, "0");
  const codec = `avc1.${hex(config[1])}${hex(config[2])}${hex(config[3])}`;

  const table = (t, cols) => {
    const x = full(t);
    if (!x) return null;
    const n = b.readUInt32BE(x.at);
    return Array.from({ length: n }, (_, i) => cols.map((c, k) => (c === 8 ? Number(b.readBigUInt64BE(x.at + 4 + i * 8)) : b.readUInt32BE(x.at + 4 + i * cols.length * 4 + k * 4))));
  };
  const stsz = full("stsz");
  const fixed = b.readUInt32BE(stsz.at), count = b.readUInt32BE(stsz.at + 4);
  const sizes = Array.from({ length: count }, (_, i) => fixed || b.readUInt32BE(stsz.at + 8 + i * 4));
  const offsets = (table("stco", [4]) ?? table("co64", [8])).map(([o]) => o);
  const stsc = table("stsc", [4, 4, 4]);
  const stts = table("stts", [4, 4]);
  const ctts = table("ctts", [4, 4]);
  const stss = table("stss", [4]);
  const keys = stss ? new Set(stss.map(([n]) => n - 1)) : null;

  // Sample offsets from the chunk map.
  const at = [];
  for (let c = 0, i = 0; c < offsets.length; c++) {
    const run = stsc.filter(([first]) => first - 1 <= c).at(-1);
    let o = offsets[c];
    for (let k = 0; k < run[1] && i < count; k++, i++) { at.push(o); o += sizes[i]; }
  }
  const expand = (t) => t ? t.flatMap(([n, v]) => Array(n).fill(v)) : [];
  const deltas = expand(stts), shifts = expand(ctts);
  let dts = 0;
  const samples = sizes.map((size, i) => {
    const pts = dts + (shifts[i] ?? 0);
    dts += deltas[i] ?? deltas.at(-1);
    // ctts version 1 may be negative (stored unsigned).
    return { data: b.subarray(at[i], at[i] + size), pts: pts | 0, key: keys ? keys.has(i) : true };
  });
  return { codec, avcC: config, width, height, timescale, samples };
}
