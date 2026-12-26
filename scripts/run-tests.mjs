import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const outFile = path.join(os.tmpdir(), 'tides-sim-tests.cjs');
await build({
  entryPoints: [path.join(process.cwd(), 'tests/sim.test.ts')],
  outfile: outFile,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: ['node22'],
  logLevel: 'silent',
});

const res = spawnSync(process.execPath, [outFile], { stdio: 'inherit' });
fs.rmSync(outFile, { force: true });
process.exit(res.status ?? 1);
