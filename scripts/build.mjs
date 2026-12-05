import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const isCloudflareBuild =
  process.env.WORKERS_CI === '1' ||
  process.env.CF_PAGES === '1' ||
  process.env.CLOUDFLARE_BUILD === '1';

const isInnerNextBuild = process.env.VZ_OPENNEXT_INNER_BUILD === '1';

function resolveLocalBin(name) {
  const binName = process.platform === 'win32' ? `${name}.cmd` : name;
  const localPath = resolve(process.cwd(), 'node_modules', '.bin', binName);
  return existsSync(localPath) ? localPath : binName;
}

if (isCloudflareBuild && !isInnerNextBuild) {
  console.log('[vzfithealth] Cloudflare Workers CI detected -> running opennextjs-cloudflare build');
  const openNextBin = resolveLocalBin('opennextjs-cloudflare');
  const result = spawnSync(openNextBin, ['build'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      VZ_OPENNEXT_INNER_BUILD: '1',
    },
  });
  process.exit(result.status ?? 1);
} else {
  const nextBin = resolveLocalBin('next');
  const result = spawnSync(nextBin, ['build'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
    },
  });
  process.exit(result.status ?? 1);
}
