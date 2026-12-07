import {writeFile} from 'node:fs/promises';
import {basename, dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {json, readJson, runCli} from './io.mjs';

await runCli(import.meta.url, 'node scripts/run-job.mjs <job.json> <new-output-directory>', 2, 2,
  async (jobPath, outputPath) => {
    const jobDirectory = dirname(resolve(jobPath));
    const job = await readJson(jobPath);
    if (typeof job.templateId !== 'string' || !job.templateId.trim()) {
      throw new Error('Supply the templateId of the deployed project.');
    }
    if (job.project === undefined && !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(job.templateId)) {
      throw new Error('Supply an explicit project path for this templateId.');
    }
    if (job.generateWorkMetadata !== undefined && typeof job.generateWorkMetadata !== 'boolean') {
      throw new Error('generateWorkMetadata must be a boolean.');
    }
    const project = resolve(jobDirectory, job.project ?? join('templates', job.templateId));
    const entry = pathToFileURL(join(project, 'scripts', 'produce.mjs'));
    const {prepareProduction, produceTemplate} = await import(entry.href);
    const prepared = await prepareProduction(job, jobDirectory);
    let work;
    if (job.generateWorkMetadata) {
      const {loadTemplate} = await import('../modules/work-metadata-cover/scripts/registry.mjs');
      const {generateMetadata} = await import('../modules/work-metadata-cover/scripts/generate-metadata.mjs');
      const template = await loadTemplate(job.templateId, job.registryPath && resolve(jobDirectory, job.registryPath));
      const input = {collectionName: job.collectionName, selectedPhotos: prepared.selectedPhotos};
      // Validate the actual selection's metadata before starting the render.
      work = {template, input, metadata: generateMetadata(input, template)};
    }
    const result = await produceTemplate(prepared, outputPath);
    if (work) {
      const {assembleOutput} = await import('../modules/work-metadata-cover/scripts/assemble-output.mjs');
      const {delivery} = await assembleOutput(work.input, work.template, work.metadata, result.video, result.cover);
      const workPath = join(resolve(outputPath), 'work.json');
      await writeFile(workPath, json({
        ...delivery, video: basename(delivery.video), cover: basename(delivery.cover),
      }), {flag: 'wx'});
      result.work = workPath;
    }
    process.stdout.write(json(result));
  });
