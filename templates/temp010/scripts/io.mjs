import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export function json(value) {
  return JSON.stringify(value, null, 2) + '\n';
}

export async function readJson(path) {
  return JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
}

export async function runCli(moduleUrl, usage, minArgs, maxArgs, action) {
  if (!process.argv[1] || resolve(process.argv[1]) !== fileURLToPath(moduleUrl)) {
    return;
  }
  try {
    const args = process.argv.slice(2);
    if (args.length < minArgs || args.length > maxArgs) {
      throw new Error(`Usage: ${usage}`);
    }
    await action(...args);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
