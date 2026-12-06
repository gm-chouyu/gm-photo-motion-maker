import {execFile} from 'node:child_process';
import {constants, createReadStream} from 'node:fs';
import {copyFile, mkdir, mkdtemp, readdir, rm, stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {basename, dirname, extname, join, resolve} from 'node:path';
import {promisify} from 'node:util';
import {json, runCli} from './io.mjs';
import {scanFiles, selectTemplateFiles} from './template-files.mjs';

const execute = promisify(execFile);
const totalBytes = (files) => files.reduce((sum, file) => sum + file.bytes, 0);
const largest = (files) => [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 5);

async function archiveTools() {
  try {
    const {stdout} = await execute('tar', ['--version']);
    if (stdout.includes('bsdtar')) {
      return {
        pack: (archive, root, cwd) => execute('tar', ['-a', '-cf', archive, '--', root], {cwd}),
        unpack: (archive, cwd) => execute('tar', ['-xf', archive], {cwd}),
      };
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  for (const tool of ['zip', 'unzip']) {
    try {
      await execute(tool, ['-v']);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      throw new Error('Packaging requires bsdtar or both zip and unzip.');
    }
  }
  return {
    pack: (archive, root, cwd) => execute('zip', ['-qr', archive, root], {cwd}),
    unpack: (archive, cwd) => execute('unzip', ['-q', archive], {cwd}),
  };
}

async function hash(path) {
  const digest = createHash('sha256');
  for await (const chunk of createReadStream(path)) digest.update(chunk);
  return digest.digest('hex');
}

async function verifyArchive(unpacked, staged, root, expected) {
  const top = await readdir(unpacked, {withFileTypes: true});
  if (top.length !== 1 || top[0].name !== root || !top[0].isDirectory()) {
    throw new Error('ZIP must contain exactly one top-level project directory.');
  }
  const {files, skipped} = await scanFiles(join(unpacked, root));
  if (skipped.length || files.size !== expected.length) {
    throw new Error('ZIP inventory contains unexpected or missing entries.');
  }
  for (const {path, bytes} of expected) {
    if (files.get(path) !== bytes || await hash(join(unpacked, root, path)) !== await hash(join(staged, root, path))) {
      throw new Error(`ZIP entry is missing or changed: ${path}`);
    }
  }
  return [...files].map(([path, bytes]) => ({path: `${root}/${path}`, bytes}));
}

export async function packageTemplate(project, output, explicitAssets = []) {
  const source = resolve(project);
  const destination = resolve(output);
  const root = basename(source);
  if (!root || root.startsWith('-') || extname(destination).toLowerCase() !== '.zip') {
    throw new Error('Supply a template directory and a new .zip output.');
  }
  const {selected, excluded, skipped, dynamicAssetReferences} = await selectTemplateFiles(source, explicitAssets);
  const tools = await archiveTools();
  await mkdir(dirname(destination), {recursive: true});
  const stage = await mkdtemp(join(dirname(destination), '.pmm-source-'));
  try {
    const staged = join(stage, 'staged');
    const unpacked = join(stage, 'unpacked');
    for (const {path} of selected) {
      const target = join(staged, root, path);
      await mkdir(dirname(target), {recursive: true});
      await copyFile(join(source, path), target, constants.COPYFILE_EXCL);
    }
    const archive = join(stage, 'template.zip');
    await tools.pack(archive, root, staged);
    await mkdir(unpacked);
    await tools.unpack(archive, unpacked);
    const files = await verifyArchive(unpacked, staged, root, selected);
    const {size} = await stat(archive);
    await copyFile(archive, destination, constants.COPYFILE_EXCL);
    return {
      ok: true,
      archive: destination,
      archiveBytes: size,
      scannedProjectBytes: totalBytes(selected) + totalBytes(excluded),
      archivedFileBytes: totalBytes(files),
      files,
      excludedCount: excluded.length,
      skipped,
      largestIncluded: largest(files),
      largestExcluded: largest(excluded),
      dynamicAssetReferences,
      checks: {runtimeFiles: 'passed', archiveInventory: 'passed', fileIntegrity: 'passed'},
    };
  } finally {
    if (dirname(stage) === dirname(destination) && basename(stage).startsWith('.pmm-source-')) {
      await rm(stage, {recursive: true, force: true});
    }
  }
}

await runCli(import.meta.url, 'node scripts/package-template.mjs <project> <new.zip> [confirmed-runtime-file ...]',
  2, Infinity, async (project, output, ...assets) => {
    process.stdout.write(json(await packageTemplate(project, output, assets)));
  });
