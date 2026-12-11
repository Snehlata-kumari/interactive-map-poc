/**
 * A minimal MP4 writer for one H.264 video track (no ffmpeg here): WebCodecs
 * gives length-prefixed ("avc") samples and the avcC record; this boxes them
 * as ftyp + moov (index first, so a browser can seek right away) + mdat.
 *
 *   writeMp4({ width, height, fps, avcC, samples: [{ data, key }] }) → Buffer
 */

const u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
const zeros = (n) => Buffer.alloc(n);
const box = (type, ...parts) => {
  const body = Buffer.concat(parts);
  return Buffer.concat([u32(body.length + 8), Buffer.from(type, "ascii"), body]);
};
/** A "full box": version 0 + 24-bit flags. */
const full = (type, flags, ...parts) => box(type, u32(flags), ...parts);
const MATRIX = Buffer.concat([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));

export function writeMp4({ width, height, fps, avcC, samples }) {
  const scale = Math.round(fps * 100), delta = 100; // media timescale: 100 ticks a frame
  const duration = samples.length * delta;
  const movieDuration = Math.round((samples.length / fps) * 1000); // mvhd/tkhd in ms

  const moov = (dataOffset) => box("moov",
    full("mvhd", 0, u32(0), u32(0), u32(1000), u32(movieDuration), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(2)),
    box("trak",
      full("tkhd", 3, u32(0), u32(0), u32(1), u32(0), u32(movieDuration), zeros(8), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(width << 16), u32(height << 16)),
      box("mdia",
        full("mdhd", 0, u32(0), u32(0), u32(scale), u32(duration), u16(0x55c4), u16(0)),
        full("hdlr", 0, u32(0), Buffer.from("vide"), zeros(12), Buffer.from("VideoHandler\0")),
        box("minf",
          full("vmhd", 1, u16(0), zeros(6)),
          box("dinf", full("dref", 0, u32(1), full("url ", 1))),
          box("stbl",
            full("stsd", 0, u32(1), box("avc1",
              zeros(6), u16(1), zeros(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1),
              zeros(32), u16(0x18), u16(0xffff), box("avcC", avcC))),
            full("stts", 0, u32(1), u32(samples.length), u32(delta)),
            full("stss", 0, u32(samples.filter((s) => s.key).length), ...samples.flatMap((s, i) => (s.key ? [u32(i + 1)] : []))),
            full("stsc", 0, u32(1), u32(1), u32(samples.length), u32(1)),
            full("stsz", 0, u32(0), u32(samples.length), ...samples.map((s) => u32(s.data.length))),
            full("stco", 0, u32(1), u32(dataOffset)),
          ),
        ),
      ),
    ),
  );

  const ftyp = box("ftyp", Buffer.from("isom"), u32(0x200), Buffer.from("isomiso2avc1mp41"));
  const size = moov(0).length; // stco is fixed-width: the offset doesn't change the size
  const mdat = box("mdat", ...samples.map((s) => s.data));
  return Buffer.concat([ftyp, moov(ftyp.length + size + 8), mdat]);
}

