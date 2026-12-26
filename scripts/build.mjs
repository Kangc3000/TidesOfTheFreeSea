import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const publicDir = path.join(root, 'public');
fs.mkdirSync(publicDir, { recursive: true });

await Promise.all([
  build({
    entryPoints: [path.join(root, 'src/client/main.ts')],
    outfile: path.join(publicDir, 'app.js'),
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    minify: true,
    sourcemap: false,
    logLevel: 'info',
  }),
  build({
    entryPoints: [path.join(root, 'src/server/index.ts')],
    outfile: path.join(root, 'server.js'),
    bundle: true,
    format: 'cjs',
    platform: 'node',
    target: ['node22'],
    packages: 'external',
    minify: false,
    sourcemap: false,
    logLevel: 'info',
  }),
]);
