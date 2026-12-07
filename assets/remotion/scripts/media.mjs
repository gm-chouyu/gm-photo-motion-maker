import {execFile} from 'node:child_process';
import {extname, resolve} from 'node:path';
import {promisify} from 'node:util';

const execute = promisify(execFile);

export async function probe(path) {
  const {stdout} = await execute('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_format', '-show_streams', '-of', 'json', resolve(path),
  ]);
  const {streams, format} = JSON.parse(stdout);
  if (!streams[0]) {
    throw new Error(`No visual stream in ${path}.`);
  }
  return {stream: streams[0], format};
}

function getRatio(width, height) {
  let a = width;
  let b = height;
  while (b) {
    [a, b] = [b, a % b];
  }
  return `${width / a}:${height / a}`;
}

export async function inspectVideo(path) {
  const {stream, format} = await probe(path);
  if (!format.format_name.split(',').includes('mp4') || extname(path).toLowerCase() !== '.mp4') {
    throw new Error(`Expected an MP4 file: ${path}.`);
  }
  const {width, height, codec_name: codec, avg_frame_rate: frameRate} = stream;
  const [numerator, denominator] = frameRate.split('/').map(Number);
  const frameCount = Number(stream.nb_frames);
  const durationSeconds = Number(stream.duration);
  if (![frameCount, durationSeconds, numerator / denominator, width, height].every((n) => Number.isFinite(n) && n > 0)) {
    throw new Error(`Incomplete video stream data: ${path}.`);
  }
  return {ratio: getRatio(width, height), width, height, fps: numerator / denominator, frameRate,
    frameCount, durationSeconds, containerDurationSeconds: Number(format.duration), codec};
}

export async function inspectJpeg(path, video) {
  const {stream, format} = await probe(path);
  if (stream.codec_name !== 'mjpeg' || !['jpeg_pipe', 'image2'].includes(format.format_name) ||
      !['.jpg', '.jpeg'].includes(extname(path).toLowerCase())) {
    throw new Error(`Expected a JPEG image: ${path}.`);
  }
  if (stream.width !== video.width || stream.height !== video.height) {
    throw new Error(`Cover must match the MP4 canvas (${video.width} × ${video.height}).`);
  }
}

export async function extractJpeg(path, frame) {
  const {stdout} = await execute('ffmpeg', [
    '-nostdin', '-v', 'error', '-i', resolve(path), '-map', '0:v:0',
    '-vf', `select=eq(n\\,${frame})`, '-frames:v', '1',
    '-c:v', 'mjpeg', '-q:v', '2', '-threads', '1', '-f', 'image2pipe', 'pipe:1',
  ], {encoding: 'buffer', maxBuffer: 16 * 1024 * 1024});
  if (!stdout.length) {
    throw new Error(`FFmpeg returned no picture at frame ${frame}.`);
  }
  return stdout;
}
