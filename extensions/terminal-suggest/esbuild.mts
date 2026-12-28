/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
import { createRequire } from 'node:module';
import * as path from 'node:path';
import type { Plugin } from 'esbuild';
import { run } from '../esbuild-extension-common.mts';

const srcDir = path.join(import.meta.dirname, 'src');
const outDir = path.join(import.meta.dirname, 'dist');

// Obsidium: cada lista de sugerencias se carga la primera vez que se escribe su comando. Hasta entonces solo
// existen su nombre y su descripcion, que se sacan aqui de la propia lista.
const lazySpecs: Plugin = {
	name: 'lazy-specs',
	setup(build) {
		const names = new Set(['name', 'description']);
		const nodeRequire = createRequire(import.meta.url);
		const vscodeStub = Object.create(new Proxy({}, { get: () => ({}) }));

		build.onResolve({ filter: /^\.\/completions\// }, args => {
			const importer = path.relative(srcDir, args.importer);
			if (importer === 'terminalSuggestMain.ts' || importer === 'upstreamSpecs.ts') {
				return { path: path.join(srcDir, `${args.path}.ts`), namespace: 'lazy-spec' };
			}
			return undefined;
		});
		build.onLoad({ filter: /.*/, namespace: 'lazy-spec' }, async args => {
			const { outputFiles } = await build.esbuild.build({
				entryPoints: [args.path], bundle: true, write: false, platform: 'node', format: 'cjs', external: ['vscode'],
			});
			const module = { exports: {} as { default?: object } };
			new Function('module', 'exports', 'require', outputFiles[0].text)(
				module, module.exports, (id: string) => id === 'vscode' ? vscodeStub : nodeRequire(id));
			const spec = module.exports.default;
			if (!spec || !('name' in spec)) {
				throw new Error(`No es una lista de sugerencias: ${args.path}`);
			}
			const fields = Object.entries(spec).map(([key, value]) => names.has(key)
				? `${key}: ${JSON.stringify(value)}`
				: `get ${JSON.stringify(key)}() { return load()[${JSON.stringify(key)}]; }`);
			return {
				contents: `const load = () => require(${JSON.stringify(args.path)}).default;\nexport default { ${fields.join(', ')} };`,
				resolveDir: srcDir,
			};
		});
	},
};

run({
	platform: 'node',
	entryPoints: {
		'terminalSuggestMain': path.join(srcDir, 'terminalSuggestMain.ts'),
	},
	srcDir,
	outdir: outDir,
	additionalOptions: { plugins: [lazySpecs] },
}, process.argv);
