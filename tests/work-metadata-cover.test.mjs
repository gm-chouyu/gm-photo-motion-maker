import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {test} from 'node:test';
import {resolveCoverFrame} from '../assets/remotion/cover/cover-resolver.mjs';
import {selectImages} from '../assets/remotion/src/select-images.ts';
import {assembleOutput} from '../modules/work-metadata-cover/scripts/assemble-output.mjs';
import {generateCover} from '../assets/remotion/scripts/generate-cover.mjs';
import {generateMetadata} from '../modules/work-metadata-cover/scripts/generate-metadata.mjs';
import {defaultRegistry, loadTemplate} from '../modules/work-metadata-cover/scripts/registry.mjs';
import {readJson} from '../scripts/io.mjs';
import {inspectVideo, extractJpeg} from '../assets/remotion/scripts/media.mjs';

test('title modes and subtitle use the actual render selection', async () => {
  const dynamic = await loadTemplate('temp004');
  const staticTitle = await loadTemplate('temp002');
  const selected = selectImages(Array.from({length: 6}, (_, index) => index), 5);
  const photos = Array.from({length: 6}, (_, index) => ({
    capturedAt: selected.includes(index) ? '2026-12-01T00:30:00+08:00' : '2025-11-04',
  }));
  const input = {collectionName: '  厦门之行  ', selectedPhotos: selectImages(photos, 5)};
  assert.equal(generateMetadata(input, dynamic).mainTitle, input.collectionName);
  assert.equal(generateMetadata({...input, collectionName: ' '}, dynamic).mainTitle, '宫格照片');
  assert.equal(generateMetadata(input, staticTitle).mainTitle, '时光列车');
  assert.equal(generateMetadata(input, dynamic).subtitle, '2026年12月');
  assert.equal(generateMetadata({...input, selectedPhotos: [...input.selectedPhotos, {capturedAt: '2026-01-01'}]}, dynamic).subtitle, '2026年');
  assert.equal(generateMetadata({...input, selectedPhotos: photos}, dynamic).subtitle, '那些年');
  assert.throws(() => generateMetadata({...input, selectedPhotos: [{capturedAt: '2026-02-30'}]}, dynamic), /capturedAt/);
});

test('the business registry retains template identities and title rules', async () => {
  const {templates} = await readJson(defaultRegistry);
  assert.deepEqual(templates.map(({templateId}) => templateId),
    Array.from({length: 10}, (_, index) => 'temp' + String(index + 1).padStart(3, '0')));
  assert.deepEqual(await loadTemplate('temp004'), {
    templateId: 'temp004', templateName: '宫格照片', titleMode: 'dynamic', titleSource: 'collectionName',
  });
  assert.equal((await loadTemplate('temp002')).titleMode, 'static');
});

test('grid cover follows the template timing even with an old cached cue', () => {
  for (const [frameCount, expected] of [[480, 90], [300, 56]]) {
    const video = {frameCount, fps: 30};
    const videoConfig = {family: 'grid-to-fullscreen', durationInFrames: frameCount, fps: 30, bestPhotoCount: 12};
    for (const count of [5, 12]) {
      assert.deepEqual(resolveCoverFrame({
        video, videoConfig, selectedPhotos: Array(count).fill({}), keyframes: {'grid-stable': expected + 1},
      }), {frame: expected});
    }
  }
});

test('template creates fixed-frame, named, dynamic and fixed-asset covers for independent assembly', async () => {
  const parent = resolve(tmpdir());
  const dir = await mkdtemp(join(parent, 'photo-motion-test-'));
  try {
    const video = join(dir, 'fixture.mp4');
    execFileSync('ffmpeg', [
      '-v', 'error', '-f', 'lavfi', '-i', 'color=red:s=96x64:r=30:d=0.2',
      '-f', 'lavfi', '-i', 'color=blue:s=96x64:r=30:d=0.2',
      '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0', '-c:v', 'libx264', '-threads', '1', video,
    ]);
    assert.equal((await inspectVideo(video)).frameCount, 12);
    const first = join(dir, 'first.jpg');
    const cue = join(dir, 'cue.jpg');
    const resolved = join(dir, 'resolved.jpg');
    const fixed = join(dir, 'fixed.jpg');
    const input = {keyframes: {'grid-stable': 6}, collectionName: '厦门之行',
      selectedPhotos: [{capturedAt: '2026-12-01'}]};
    const absolute = {coverMode: 'video_frame', coverSelector: {frame: 0}};
    const named = {coverMode: 'video_frame', coverSelector: {keyframe: 'grid-stable'}};
    const dynamic = {
      coverMode: 'video_frame',
      resolveCoverFrame({videoConfig, keyframes, selectedPhotos}) {
        assert.equal(videoConfig.durationInFrames, 12);
        return {frame: keyframes['grid-stable'] + selectedPhotos.length - 1};
      },
    };
    assert.equal((await generateCover(absolute, input, video, first)).coverFrame, 0);
    assert.equal((await generateCover(named, input, video, cue)).coverFrame, 6);
    assert.notDeepEqual(await readFile(first), await readFile(cue));
    assert.deepEqual(await readFile(cue), await extractJpeg(video, 6));
    await assert.rejects(generateCover(named, {}, video, join(dir, 'missing.jpg')), /grid-stable/);
    assert.equal((await generateCover(dynamic, {...input, videoConfig: {durationInFrames: 12}}, video, resolved)).coverFrame, 6);
    assert.deepEqual(await readFile(cue), await readFile(resolved));
    assert.equal((await generateCover({coverMode: 'fixed', coverAsset: pathToFileURL(first)}, input, video, fixed)).coverFrame, null);
    assert.deepEqual(await readFile(fixed), await readFile(first));
    await assert.rejects(generateCover(
      {coverMode: 'video_frame', coverSelector: {frame: 12}}, input, video, join(dir, 'outside.jpg'),
    ), /zero-based frame/);
    const template = await loadTemplate('temp004');
    const metadata = generateMetadata(input, template);
    const {delivery} = await assembleOutput(input, template, metadata, video, cue);
    assert.deepEqual(delivery, {...metadata, video, cover: cue});
    await assert.rejects(assembleOutput(input, template, {...metadata, subtitle: '错误'}, video, cue), /subtitle/);
    await assert.rejects(assembleOutput(input, template, metadata, video, video), /JPEG/);
  } finally {
    if (dirname(resolve(dir)) === parent) {
      await rm(dir, {recursive: true, force: true});
    }
  }
});
