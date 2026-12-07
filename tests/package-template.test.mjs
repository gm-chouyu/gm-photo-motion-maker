import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {appendFile, mkdir, mkdtemp, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {packageTemplate} from '../scripts/package-template.mjs';

test('source ZIP keeps production, cover and runtime assets while excluding working files', async () => {
  const parent = resolve(tmpdir());
  const directory = await mkdtemp(join(parent, 'pmm-pack-test-'));
  try {
    const manifest = join(directory, 'variants.json');
    await writeFile(manifest, JSON.stringify({variants: [{
      id: 'demo', family: 'grid-to-fullscreen', bestPhotoCount: 5, durationSeconds: 10,
    }]}));
    const generator = fileURLToPath(new URL('../scripts/create-templates.mjs', import.meta.url));
    execFileSync(process.execPath, [generator, manifest, directory]);
    const project = join(directory, 'demo');
    const fixture = {
      'public/intro/opening.mp4': 'formal opening clip',
      'public/fonts/title.woff2': 'runtime font from a dynamic path',
      'public/cover.jpg': 'graphic actually used by the video',
      'public/photos/spare.png': 'unreferenced photo',
      'public/uploads/test.jpg': 'user upload',
      'public/preview.mp4': 'review sample',
      'out/rendered.mp4': Buffer.alloc(1024 * 1024),
      'finished.mp4': 'rendered sample at the root',
      'cover/unused.mjs': 'unreferenced file',
      'cover.jpg': 'generated cover',
      'cover-preview.jpg': 'separate JPG',
      '.cache/terminal.log': 'temporary output',
      'node_modules/local-package/index.js': 'installed dependency',
    };
    for (const [path, data] of Object.entries(fixture)) {
      const target = join(project, path);
      await mkdir(dirname(target), {recursive: true});
      await writeFile(target, data);
    }
    await appendFile(join(project, 'src', 'composition.ts'),
      "\nimport {staticFile as media} from 'remotion';\nexport const clip = media('intro/opening.mp4');\nexport const graphic = media('cover.jpg');\n");

    const zip = join(directory, 'demo.zip');
    const report = await packageTemplate(project, zip, ['public/fonts/title.woff2']);
    const actual = report.files.map(({path}) => path);
    assert.ok(actual.includes('demo/public/intro/opening.mp4'));
    assert.ok(actual.includes('demo/public/fonts/title.woff2'));
    assert.ok(actual.includes('demo/public/cover.jpg'));
    assert.ok(actual.includes('demo/scripts/photo-input.mjs'));
    assert.ok(actual.includes('demo/scripts/produce.mjs'));
    assert.ok(actual.includes('demo/cover/cover.mjs'));
    assert.ok(actual.includes('demo/cover/cover-resolver.mjs'));
    assert.ok(actual.includes('demo/package-lock.json'));
    assert.ok(actual.includes('demo/src/grid-timing.ts'));
    for (const path of Object.keys(fixture).slice(3)) assert.ok(!actual.includes(`demo/${path}`), path);
    assert.equal(report.archiveBytes, (await stat(zip)).size);
    assert.equal(report.largestExcluded[0].path, 'out/rendered.mp4');
    assert.ok(report.skipped.includes('node_modules/'));
    assert.equal(report.checks.fileIntegrity, 'passed');

    const fixedAsset = join(project, 'cover', 'cover.jpg');
    await writeFile(fixedAsset, 'formal fixed cover');
    await writeFile(join(project, 'cover', 'cover.mjs'),
      "export const cover = {coverMode: 'fixed', coverAsset: new URL('./cover.jpg', import.meta.url)};\n");
    const fixed = await packageTemplate(project, join(directory, 'fixed.zip'));
    assert.ok(fixed.files.some(({path}) => path === 'demo/cover/cover.jpg'));
    assert.ok(!fixed.files.some(({path}) => path === 'demo/cover/cover-resolver.mjs'));

    await appendFile(join(project, 'src', 'composition.ts'), "export const missing = media('intro/missing.mp4');\n");
    const invalid = join(directory, 'invalid.zip');
    await assert.rejects(packageTemplate(project, invalid), /requires public\/intro\/missing\.mp4/);
    await assert.rejects(stat(invalid), {code: 'ENOENT'});
  } finally {
    if (dirname(resolve(directory)) === parent && directory !== parent) {
      await rm(directory, {recursive: true, force: true});
    }
  }
});
