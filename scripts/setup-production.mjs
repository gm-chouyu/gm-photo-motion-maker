import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {json, readJson, runCli} from './io.mjs';
import {validateVideoConfig} from './validate-output.mjs';

const seed = fileURLToPath(new URL('../assets/remotion/', import.meta.url));
const runtimeFiles = ['io.mjs', 'media.mjs', 'validate-video.mjs', 'generate-cover.mjs', 'produce.mjs', 'preview-cover.mjs'];
const commands = {'produce': 'node scripts/produce.mjs', 'cover:preview': 'node scripts/preview-cover.mjs'};

async function existingFile(path) {
  try {
    return await readFile(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

export async function setupProduction(project, suppliedConfig) {
  const packagePath = join(project, 'package.json');
  const pkg = await readJson(packagePath);
  const configPath = join(project, 'video-config.json');
  const existingConfig = await existingFile(configPath);
  if (existingConfig && suppliedConfig) throw new Error('The project already has video-config.json.');
  const config = await readJson(suppliedConfig ?? configPath);
  validateVideoConfig(config);
  if (typeof config.templateId !== 'string' || !config.templateId.trim()) {
    throw new Error('Supply templateId in the video configuration.');
  }
  const scripts = {...pkg.scripts};
  for (const [name, command] of Object.entries(commands)) {
    if (scripts[name] !== undefined && scripts[name] !== command) {
      throw new Error(`package.json already defines "${name}". Keep or adapt your existing command before setup.`);
    }
    scripts[name] = command;
  }
  const additions = new Map();
  if (!existingConfig) additions.set(configPath, json(config));
  for (const name of runtimeFiles) {
    const relative = 'scripts/' + name;
    const destination = join(project, relative);
    const bytes = await readFile(join(seed, relative));
    const existing = await existingFile(destination);
    if (existing && !existing.equals(bytes)) throw new Error(`Existing production file has changes: ${relative}`);
    if (!existing) additions.set(destination, bytes);
  }
  const coverPath = join(project, 'cover', 'cover.mjs');
  const resolverPath = join(project, 'cover', 'cover-resolver.mjs');
  if (!(await existingFile(coverPath))) {
    const previousResolver = await existingFile(resolverPath);
    if (previousResolver || (config.family === 'grid-to-fullscreen' &&
        await existingFile(join(project, 'src', 'grid-timing.ts')))) {
      additions.set(coverPath, await readFile(join(seed, 'cover', 'cover.mjs')));
      if (!previousResolver) additions.set(resolverPath, await readFile(join(seed, 'cover', 'cover-resolver.mjs')));
    } else {
      additions.set(coverPath, "export const cover = {coverMode: 'video_frame', coverSelector: {frame: 0}};\n");
    }
  }
  for (const [destination, content] of additions) {
    await mkdir(dirname(destination), {recursive: true});
    await writeFile(destination, content, {flag: 'wx'});
  }
  if (Object.keys(commands).some((name) => pkg.scripts?.[name] !== scripts[name])) {
    await writeFile(packagePath, json({...pkg, scripts}));
  }
}

await runCli(import.meta.url, 'node scripts/setup-production.mjs <project-directory> [video-config.json]', 1, 2, async (path, config) => {
  const project = resolve(path);
  await setupProduction(project, config && resolve(config));
  process.stdout.write(json({project, command: 'npm run produce'}));
});
