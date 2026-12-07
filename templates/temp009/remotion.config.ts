import {Config} from '@remotion/cli/config';

Config.overrideFfmpegCommand(({args}) => {
  const filtered: string[] = [];

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-metadata' && /^comment=/i.test(args[i + 1] ?? '')) {
      i++;
      continue;
    }

    filtered.push(args[i]);
  }

  return filtered;
});
