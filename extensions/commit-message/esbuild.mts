import * as path from 'node:path';
import { run } from '../esbuild-extension-common.mts';

run({
	platform: 'node',
	entryPoints: { extension: path.join(import.meta.dirname, 'extension.ts') },
	srcDir: import.meta.dirname,
	outdir: path.join(import.meta.dirname, 'dist'),
}, process.argv);
