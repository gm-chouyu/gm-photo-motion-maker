import {readFile, readdir, stat} from 'node:fs/promises';
import {createRequire, isBuiltin} from 'node:module';
import {isAbsolute, join, posix} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {readJson} from './io.mjs';
import {validateVideoConfig} from './validate-output.mjs';

const omittedTrees = new Set(['.git', 'node_modules']);
const excludedDirectories = new Set([
  'out', 'dist', 'build', 'render-output', 'renders', 'preview', 'previews', 'props',
  'test', 'tests', '__tests__', 'fixtures', 'coverage', 'cache', '.cache', '.turbo', 'logs', 'tmp', 'temp',
]);
const code = /\.[cm]?[jt]sx?$/i;
const rootFiles = ['README.md', 'package.json', 'package-lock.json', 'remotion.config.ts', 'tsconfig.json',
  'video-config.json', 'src/index.tsx', 'scripts/produce.mjs', 'cover/cover.mjs'];

export async function scanFiles(directory, prefix = '', files = new Map(), skipped = []) {
  for (const entry of (await readdir(directory, {withFileTypes: true})).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = prefix + entry.name;
    if (entry.isDirectory() && omittedTrees.has(entry.name.toLowerCase())) {
      skipped.push(path + '/');
    } else if (entry.isDirectory()) {
      await scanFiles(join(directory, entry.name), path + '/', files, skipped);
    } else if (entry.isFile()) {
      files.set(path, (await stat(join(directory, entry.name))).size);
    } else {
      skipped.push(path);
    }
  }
  return {files, skipped};
}

function excludedReason(path) {
  const parts = path.toLowerCase().split('/');
  const name = parts.at(-1);
  if (/^cover[-_.]preview\.jpe?g$/.test(name) || (parts.length === 1 && /^cover\.jpe?g$/.test(name))) {
    return 'generated cover or preview';
  }
  if (parts.slice(0, -1).some((part) => excludedDirectories.has(part)) ||
      (parts[0] === 'public' && parts[1] === 'uploads') ||
      name === '.ds_store' || /\.(?:log|tmp|bak|tsbuildinfo)$|\.(?:test|spec)\.[cm]?[jt]sx?$/.test(name)) {
    return 'test input, output or temporary file';
  }
  return undefined;
}

function loadTypescript(project) {
  for (const from of [join(project, 'package.json'), new URL('../assets/remotion/package.json', import.meta.url)]) {
    const require = createRequire(from);
    let compiler;
    try {
      compiler = require.resolve('typescript');
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error;
    }
    if (compiler) return require(compiler);
  }
  throw new Error('Install the template dependencies with npm ci before packaging (TypeScript checks local references).');
}

function localPath(path) {
  const normalized = posix.normalize(path);
  if (isAbsolute(path) || /^[a-z]:/i.test(path) || path.includes('\\') ||
      normalized === '..' || normalized.startsWith('../')) {
    throw new Error(`Runtime reference must stay inside the project: ${path}`);
  }
  return normalized;
}

function assetReferences(ts, path, source) {
  const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const staticFileNames = new Set(['staticFile']);
  for (const statement of ast.statements) {
    if (ts.isImportDeclaration(statement) && statement.moduleSpecifier.text === 'remotion') {
      const imports = statement.importClause?.namedBindings;
      if (imports && ts.isNamedImports(imports)) {
        for (const item of imports.elements) {
          if ((item.propertyName ?? item.name).text === 'staticFile') staticFileNames.add(item.name.text);
        }
      }
    }
  }
  const assets = [];
  const dynamic = [];
  function visit(node) {
    if (ts.isCallExpression(node) && node.arguments.length && staticFileNames.has(
      ts.isPropertyAccessExpression(node.expression) ? node.expression.name.text : node.expression.getText(ast),
    )) {
      const arg = node.arguments[0];
      if (ts.isStringLiteralLike(arg)) {
        assets.push('public/' + arg.text.replace(/^\//, ''));
      } else {
        dynamic.push(`${path}:${ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1}`);
      }
    }
    if (ts.isNewExpression(node) && node.expression.getText(ast) === 'URL' &&
        node.arguments?.[1]?.getText(ast) === 'import.meta.url' && ts.isStringLiteralLike(node.arguments[0]) &&
        node.arguments[0].text.startsWith('.')) {
      assets.push(posix.join(posix.dirname(path), node.arguments[0].text));
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return {assets, dynamic};
}

export async function selectTemplateFiles(project, explicitAssets) {
  const inventory = await scanFiles(project);
  const included = new Set();
  const pending = [];
  function include(reference, from) {
    const path = localPath(reference);
    const reason = excludedReason(path);
    if (reason || !inventory.files.has(path)) {
      throw new Error(`${from} requires ${path}: ${reason ?? 'missing regular file'}.`);
    }
    if (!included.has(path)) {
      included.add(path);
      pending.push(path);
    }
  }
  for (const path of rootFiles) include(path, 'Template');
  if (inventory.files.has('.gitignore')) include('.gitignore', 'Template');

  const pkg = await readJson(join(project, 'package.json'));
  if (pkg.scripts?.produce !== 'node scripts/produce.mjs') {
    throw new Error('package.json must provide "npm run produce" via scripts/produce.mjs.');
  }
  const lock = await readJson(join(project, 'package-lock.json'));
  const config = await readJson(join(project, 'video-config.json'));
  validateVideoConfig(config);
  for (const key of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
    if (!lock.packages?.[''] || !isDeepStrictEqual(pkg[key] ?? {}, lock.packages[''][key] ?? {})) {
      throw new Error(`package-lock.json does not match package.json (${key}).`);
    }
  }
  for (const command of Object.values(pkg.scripts ?? {})) {
    for (const [, path] of command.matchAll(/(?:^|[\s"'])(\.?\/?(?:src|scripts)\/[^\s"']+\.[cm]?[jt]sx?)(?=$|[\s"'])/g)) {
      include(path, 'package.json scripts');
    }
  }
  if (config.soundtrack) include('public/' + config.soundtrack, 'video-config.json soundtrack');
  for (const path of explicitAssets) include(path, 'Confirmed runtime file');

  const ts = loadTypescript(project);
  const tsConfig = ts.readConfigFile(join(project, 'tsconfig.json'), ts.sys.readFile);
  if (tsConfig.error) throw new Error(ts.flattenDiagnosticMessageText(tsConfig.error.messageText, '\n'));
  const {options} = ts.convertCompilerOptionsFromJson(tsConfig.config.compilerOptions ?? {}, project);
  const dependencies = {...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies, ...pkg.peerDependencies};
  const dynamicAssetReferences = [];

  while (pending.length) {
    const path = pending.pop();
    if (!code.test(path) && !/\.css$/i.test(path)) continue;
    const source = await readFile(join(project, path), 'utf8');
    if (/\.css$/i.test(path)) {
      for (const [, url, imported] of source.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(
        /url\(\s*["']?([^"')]+?)["']?\s*\)|@import\s+["']([^"']+)["']/g,
      )) {
        const asset = (url ?? imported).trim();
        if (/^(?:[\w-]+:|\/\/|#)/.test(asset)) continue;
        const name = asset.split(/[?#]/, 1)[0];
        include(name.startsWith('/') ? 'public' + name : posix.join(posix.dirname(path), name), path);
      }
      continue;
    }
    const imports = ts.preProcessFile(source, true, true);
    for (const {fileName} of [...imports.importedFiles, ...imports.referencedFiles]) {
      if (fileName.startsWith('.')) {
        const candidate = localPath(posix.join(posix.dirname(path), fileName));
        const match = ts.resolveModuleName(fileName, join(project, path), options, ts.sys).resolvedModule?.resolvedFileName;
        const alternate = match && posix.relative(project.replaceAll('\\', '/'), match.replaceAll('\\', '/'));
        include(inventory.files.has(candidate) ? candidate : alternate ?? candidate, path);
      } else if (!isBuiltin(fileName)) {
        const dependency = fileName.split('/').slice(0, fileName.startsWith('@') ? 2 : 1).join('/');
        if (!Object.hasOwn(dependencies, dependency)) throw new Error(`${path} imports undeclared dependency ${fileName}.`);
      }
    }
    const {assets, dynamic} = assetReferences(ts, path, source);
    for (const asset of assets) include(asset, path);
    dynamicAssetReferences.push(...dynamic);
  }

  const selected = [];
  const excluded = [];
  for (const [path, bytes] of inventory.files) {
    if (included.has(path)) selected.push({path, bytes});
    else excluded.push({path, bytes, reason: excludedReason(path) ?? 'not a runtime dependency'});
  }
  return {selected, excluded, skipped: inventory.skipped, dynamicAssetReferences};
}
