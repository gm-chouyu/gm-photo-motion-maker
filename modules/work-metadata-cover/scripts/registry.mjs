import {fileURLToPath} from 'node:url';
import {readJson} from '../../../scripts/io.mjs';

export const defaultRegistry = fileURLToPath(new URL('../template-registry.json', import.meta.url));

export function isText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export async function loadTemplate(templateId, registryPath = defaultRegistry) {
  const {templates} = await readJson(registryPath);
  if (!Array.isArray(templates)) {
    throw new Error('The registry must contain a templates array.');
  }
  const byId = new Map();
  for (const template of templates) {
    if (!template || !isText(template.templateId) || !isText(template.templateName) || byId.has(template.templateId)) {
      throw new Error('Each registry entry needs a unique templateId and a templateName.');
    }
    const dynamic = template.titleMode === 'dynamic' && template.titleSource === 'collectionName';
    const staticTitle = template.titleMode === 'static' && !Object.hasOwn(template, 'titleSource');
    if (!dynamic && !staticTitle) {
      throw new Error(`Invalid title configuration for ${template.templateId}.`);
    }
    byId.set(template.templateId, template);
  }
  if (!byId.has(templateId)) {
    throw new Error(`Template ${templateId} is not in the registry.`);
  }
  return byId.get(templateId);
}
