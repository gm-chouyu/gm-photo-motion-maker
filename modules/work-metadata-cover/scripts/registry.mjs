import {basename, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readJson} from '../../../scripts/io.mjs';

export const defaultRegistry = fileURLToPath(new URL('../template-registry.json', import.meta.url));

export function isText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validSelector(selector) {
  if (!selector || Object.keys(selector).length !== 1) {
    return false;
  }
  return (Number.isSafeInteger(selector.frame) && selector.frame >= 0) || isText(selector.keyframe);
}

export async function loadTemplate(templateId, registryPath = defaultRegistry) {
  const {templates} = await readJson(registryPath);
  if (!Array.isArray(templates)) {
    throw new Error('The registry must contain a templates array.');
  }
  const directory = dirname(resolve(registryPath));
  const byId = new Map();
  for (const template of templates) {
    if (!template || !isText(template.templateId) || !isText(template.templateName) || byId.has(template.templateId)) {
      throw new Error('Each registry entry needs a unique templateId and a templateName.');
    }
    const dynamic = template.titleMode === 'dynamic' && template.titleSource === 'collectionName';
    const staticTitle = template.titleMode === 'static' && !Object.hasOwn(template, 'titleSource');
    const hasResolver = Object.hasOwn(template, 'coverResolver');
    const resolver = isText(template.coverResolver) && basename(template.coverResolver) === 'cover-resolver.mjs';
    const hasSelector = Object.hasOwn(template, 'coverSelector');
    const selector = validSelector(template.coverSelector);
    const fixed = template.coverMode === 'fixed' && isText(template.coverAsset) &&
      !Object.hasOwn(template, 'coverRule') && !hasSelector && !hasResolver;
    const videoFrame = template.coverMode === 'video_frame' && isText(template.coverRule) &&
      (hasResolver ? resolver && (!hasSelector || selector) : selector) && !Object.hasOwn(template, 'coverAsset');
    if ((!dynamic && !staticTitle) || (!fixed && !videoFrame)) {
      throw new Error(`Invalid title or cover configuration for ${template.templateId}.`);
    }
    byId.set(template.templateId, {
      ...template,
      ...(fixed && {coverAsset: resolve(directory, template.coverAsset)}),
      ...(hasResolver && {coverResolver: resolve(directory, template.coverResolver)}),
    });
  }
  if (!byId.has(templateId)) {
    throw new Error(`Template ${templateId} is not in the registry.`);
  }
  return byId.get(templateId);
}
