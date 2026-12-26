// Videoni telefonning o'zida yig'adi: kadrlar canvas'dan, ovoz tayyor AAC bo'laklardan. Rasm hech qayerga yuborilmaydi.
import { ArrayBufferTarget, Muxer } from "./mp4-muxer.mjs";
import { createScene, FPS, H, W } from "./scene.js?v=4";

const BITRATE = 2_200_000;
const RATE = 44100, STEP = (1024 / RATE) * 1e6;

async function pickCodec() {
  if (!("VideoEncoder" in window)) return null;
  for (const codec of ["avc1.4d401f", "avc1.42e01f", "avc1.42001f", "avc1.640028", "avc1.4d0028"]) {
    const config = { codec, width: W, height: H, bitrate: BITRATE, framerate: FPS, avc: { format: "avc" } };
    try {
      if ((await VideoEncoder.isConfigSupported(config)).supported) return config;
    } catch { /* keyingisini sinaymiz */ }
  }
  return null;
}
export const canMakeVideo = async () => Boolean(await pickCodec());

/** ADTS oqimini alohida AAC kadrlarga ajratadi. */
function aacFrames(buffer) {
  const b = new Uint8Array(buffer), frames = [];
  for (let i = 0; i + 7 <= b.length && b[i] === 0xff && (b[i + 1] & 0xf0) === 0xf0;) {
    const size = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5), head = b[i + 1] & 1 ? 7 : 9;
    if (size <= head) break;
    frames.push(b.subarray(i + head, i + size));
    i += size;
  }
  return frames;
}
async function load(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Ovoz yuklanmadi: ${res.status}`);
  return aacFrames(await res.arrayBuffer());
}

/** text: createScene yozuvlari. audio: ketma-ket ulanadigan ovoz fayllari. progress(0..1) har kadrda chaqiriladi. */
export async function makeVideo({ canvas, photo, text, audio, progress }) {
  const config = await pickCodec();
  if (!config) throw new Error("H.264 yo'q");
  const sound = (await Promise.all(audio.map((name) => load(`audio/${name}.aac?v=4`)))).flat();

  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d", { alpha: false });
  const { draw, duration } = createScene({ photo, ...text });

  const muxer = new Muxer({
    target: new ArrayBufferTarget(), fastStart: "in-memory",
    video: { codec: "avc", width: W, height: H, frameRate: FPS },
    audio: { codec: "aac", numberOfChannels: 2, sampleRate: RATE },
  });
  let failed;
  const encoder = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { failed = e; } });
  encoder.configure(config);

  const total = Math.round(duration * FPS);

  try {
    for (let i = 0; i < total; i++) {
      draw(ctx, i / FPS);
      const frame = new VideoFrame(canvas, { timestamp: (i * 1e6) / FPS, duration: 1e6 / FPS });
      encoder.encode(frame, { keyFrame: i % 60 === 0 });
      frame.close();
      // Telefon xotirasi to'lib ketmasligi uchun navbatni kutamiz
      do await new Promise((r) => setTimeout(r)); while (encoder.encodeQueueSize > 3 && !failed);
      if (failed) throw failed;
      progress((i + 1) / total);
    }
    await encoder.flush();
    if (failed) throw failed;
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }

  // AudioSpecificConfig: AAC-LC, 44100 Hz, 2 kanal
  const meta = { decoderConfig: { codec: "mp4a.40.2", numberOfChannels: 2, sampleRate: RATE, description: new Uint8Array([0x12, 0x10]) } };
  sound.forEach((data, i) => {
    if (i * STEP < duration * 1e6) muxer.addAudioChunkRaw(data, "key", Math.round(i * STEP), Math.round(STEP), meta);
  });
  muxer.finalize();

  const small = document.createElement("canvas");
  small.width = 180; small.height = 320;
  draw(ctx, duration - 1.5);
  small.getContext("2d").drawImage(canvas, 0, 0, 180, 320);
  const thumb = await new Promise((r) => small.toBlob(r, "image/jpeg", 0.85));
  return { video: new Blob([muxer.target.buffer], { type: "video/mp4" }), thumb, duration };
}
