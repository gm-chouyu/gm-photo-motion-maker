import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {test} from 'node:test';
import {resolveCoverFrame} from '../assets/remotion/cover/cover-resolver.mjs';
import {selectImages} from '../assets/remotion/src/select-images.ts';
import {assembleOutput} from '../modules/work-metadata-cover/scripts/assemble-output.mjs';
import {generateCover} from '../modules/work-metadata-cover/scripts/generate-cover.mjs';
import {generateMetadata} from '../modules/work-metadata-cover/scripts/generate-metadata.mjs';
import {defaultRegistry, loadTemplate} from '../modules/work-metadata-cover/scripts/registry.mjs';
import {readJson} from '../scripts/io.mjs';
import {inspectVideo, extractJpeg} from '../scripts/media.mjs';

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

test('all ten business registrations are valid and selectors use the expected shapes', async () => {
  const {templates} = await readJson(defaultRegistry);
  assert.deepEqual(templates.map((template) => template.templateId),
    Array.from({length: 10}, (_, index) => `temp${String(index + 1).padStart(3, '0')}`));
  assert.deepEqual((await loadTemplate('temp002')).coverSelector, {frame: 0});
  assert.deepEqual((await loadTemplate('temp004')).coverSelector, {keyframe: 'grid-stable'});
});

test('grid cover resolver follows the actual render duration and supports archived cues', () => {
  for (const [frameCount, expected] of [[480, 90], [300, 56]]) {
    const video = {frameCount, fps: 30};
    const videoConfig = {family: 'grid-to-fullscreen', durationInFrames: frameCount, fps: 30, bestPhotoCount: 12};
    assert.deepEqual(resolveCoverFrame({video, videoConfig}), {frame: expected});
    assert.deepEqual(resolveCoverFrame({video, videoConfig, keyframes: {'grid-stable': expected + 1}}), {frame: expected + 1});
  }
  assert.deepEqual(resolveCoverFrame({keyframes: {'grid-stable': 90}}), {frame: 90});
});

test('JPG fixed asset, absolute frame and named cue pass delivery checks', async () => {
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
    const copied = join(dir, 'fixed.jpg');
    const t1 = await loadTemplate('temp002');
    const t2 = await loadTemplate('temp004');
    const input = {keyframes: {'grid-stable': 6}, collectionName: '厦门之行',
      selectedPhotos: [{capturedAt: '2026-12-01'}]};
    await generateCover(t1, {}, video, first);
    await generateCover(t2, input.keyframes, video, cue);
    assert.notDeepEqual(await readFile(first), await readFile(cue));
    assert.deepEqual(await readFile(cue), await extractJpeg(video, 6));
    await assert.rejects(generateCover(t2, {}, video, join(dir, 'missing.jpg')), /grid-stable/);
    const registry = join(dir, 'registry.json');
    await writeFile(registry, JSON.stringify({templates: [{
      templateId: 'fixed', templateName: '固定封面测试', titleMode: 'static', coverMode: 'fixed', coverAsset: 'first.jpg',
    }]}));
    const t3 = await loadTemplate('fixed', registry);
    await generateCover(t3, {}, video, copied);
    assert.deepEqual(await readFile(copied), await readFile(first));
    const metadata = generateMetadata(input, t2);
    const {delivery, coverFrame} = await assembleOutput(input, t2, metadata, video, cue);
    assert.deepEqual(delivery, {...metadata, video, cover: cue});
    assert.equal(coverFrame, 6);
    await assert.rejects(assembleOutput(input, t2, {...metadata, subtitle: '错误'}, video, cue), /subtitle/);
    await assert.rejects(assembleOutput(input, t2, metadata, video, first), /frame 6/);

    const registered = 'resolver';
    await writeFile(join(dir, 'cover-resolver.mjs'), `
      export function resolveCoverFrame({video, selectedPhotos, videoConfig, keyframes}) {
        if (video.frameCount !== videoConfig.durationInFrames) throw new Error('Mismatched video');
        return {frame: keyframes.start + selectedPhotos.length};
      }
    `);
    await writeFile(registry, JSON.stringify({templates: [{
      templateId: registered, templateName: '定位程序测试', titleMode: 'static', coverMode: 'video_frame',
      coverRule: '等所有照片出现', coverResolver: 'cover-resolver.mjs',
    }]}));
    const withResolver = await loadTemplate(registered, registry);
    const resolverInput = {...input, keyframes: {start: 5}, videoConfig: {durationInFrames: 12}};
    const resolved = join(dir, 'resolved.jpg');
    assert.equal((await generateCover(withResolver, resolverInput.keyframes, video, resolved, resolverInput)).coverFrame, 6);
    const verified = await assembleOutput(resolverInput, withResolver, generateMetadata(resolverInput, withResolver), video, resolved);
    assert.equal(verified.coverFrame, 6);
    assert.deepEqual(await readFile(resolved), await readFile(cue));
    await assert.rejects(
      generateCover(withResolver, {start: 12}, video, join(dir, 'outside.jpg'), resolverInput),
      /zero-based frame/,
    );
  } finally {
    if (dirname(resolve(dir)) === parent) {
      await rm(dir, {recursive: true, force: true});
    }
  }
});
