// Quita de VS Code lo que Obsidium no usa. No hay lista de archivos: sigue los `import` desde `entradas.json`, asi que
// sirve igual para la version siguiente. Uso: node obsidium/podar.mjs [--ver]   (--ver solo cuenta, no borra)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const { entradas, extra, descartados } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'entradas.json'), 'utf8'));
const onlyCount = process.argv.includes('--ver');

const files = [];
(function walk(dir) {
	for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
		// En una carpeta de trabajo de Git, `.git` es un archivo.
		if (/^(\.git|node_modules)$/.test(entry.name)) {
			continue;
		}
		const file = dir ? `${dir}/${entry.name}` : entry.name;
		if (entry.isDirectory()) {
			if (file !== 'obsidium') {
				walk(file);
			}
		} else {
			files.push(file);
		}
	}
})('');
const all = new Set(files);

const CODE = /\.(ts|tsx|mts|cts|js|mjs|cjs|jsx)$/;
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|\bnew URL\(\s*|\burl\(\s*)['"]?([^'"()\s]+)['"]?/g;
const resolveFrom = (file, address) => {
	const spec = address.replace(/[?#].*$/, '');
	const base = spec.startsWith('.') ? path.posix.join(path.posix.dirname(file), spec) : spec.startsWith('vs/') ? `src/${spec}` : undefined;
	if (!base) {
		return [];
	}
	const stem = base.replace(/\.(m|c)?jsx?$/, '');
	return [base, `${stem}.ts`, `${stem}.tsx`, `${stem}.mts`, `${stem}.d.ts`, `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.json`, `${base}/index.ts`, `${base}/index.js`].filter(name => all.has(name));
};
const reach = start => {
	const seen = new Set(), queue = [...start];
	while (queue.length) {
		const file = queue.pop();
		if (seen.has(file)) {
			continue;
		}
		seen.add(file);
		if (CODE.test(file) || file.endsWith('.css')) {
			for (const [, spec] of fs.readFileSync(path.join(root, file), 'utf8').matchAll(IMPORT)) {
				queue.push(...resolveFrom(file, spec));
			}
		}
	}
	return seen;
};

const TEST = /(^|\/)(tests?|test-workspace|test-workspaces|testWorkspace|testdata|fixtures|__fixtures__|__tests__)\/|\.(test|spec|fixture)\.\w+$/;
// Las que Obsidium no incluye (EXCLUDED en build-extensions.mjs).
const NO_EXTENSION = /^extensions\/(extension-editing|microsoft-authentication|tunnel-forwarding|vscode-[^/]+)\//;
// Lo que solo sirve para desarrollar VS Code o Copilot: documentacion interna, sus scripts y sus herramientas.
const DEV = new RegExp([
	/^src\/.*\.(md|dio\.svg)$/,
	/^remote\//,
	/^extensions\/copilot\/(docs|build|\.agents|\.devcontainer|\.eslintplugin|\.github|\.vscode)\//,
	/^extensions\/copilot\/chat-lib\/(?!package\.json$)/,
	/^extensions\/copilot\/((CONTRIBUTING|SECURITY|CODE_OF_CONDUCT)\.md|\.mocha[^/]*|\.vscode-test\.mjs|\.prettierignore)$/,
	// `.esbuild.mts` ejecuta `postinstall.ts`; lo que este importa se queda solo.
	/^extensions\/copilot\/script\/(?!postinstall\.ts$)/,
	/^extensions\/[^/]+\/(build\/update-[^/]+|esbuild\.browser\.mts)$/,
	/^extensions\/terminal-suggest\/scripts\//,
	// El servidor de JSON esta en Rust, en el otro repositorio.
	/^extensions\/json-language-features\/(server|client\/src\/browser)\//,
	/\/vite(st)?\.([\w-]+\.)?config\.\w+$/,
	// De `build`, pnpm solo usa esto.
	/^build\/(?!npm\/(pnpm|headers|patches)\/)/,
].map(({ source }) => source).join('|'));
// pnpm necesita el `package.json` de cada paquete aunque este vacio de codigo.
const PACKAGE = /(^|\/)(package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|\.pnpmfile\.\w+|\.npmrc)$|\/packageMocks\/|^build\/npm\//;
const TOP = new Set(['.gitattributes', '.gitignore', '.nvmrc', '.npmrc', 'LICENSE.txt', 'README.md', 'ThirdPartyNotices.txt', 'cglicenses.json', 'cgmanifest.json', 'product.json', 'tsfmt.json']);

for (const file of [...entradas, ...extra]) {
	if (!all.has(file)) {
		throw new Error(`Ya no existe ${file}: cambia su ruta en entradas.json`);
	}
}
const extensions = files.filter(file => file.startsWith('extensions/') && !NO_EXTENSION.test(file) && !TEST.test(file) && !DEV.test(file));
const used = reach([...entradas, ...extra, ...extensions]);
// Imagenes, estilos, sonidos y paginas se cargan por su direccion: se quedan los de las carpetas en uso.
const folders = new Set();
for (const file of used) {
	for (let dir = path.posix.dirname(file); dir.startsWith('src/vs/'); dir = path.posix.dirname(dir)) {
		folders.add(dir);
	}
}
const isUsed = file => {
	if (!used.has(file) && DEV.test(file)) {
		return false;
	}
	if (used.has(file) || PACKAGE.test(file) || TOP.has(file)) {
		return true;
	}
	if (!file.startsWith('src/') || TEST.test(file) || /\/electron-[^/]+\//.test(file)) {
		return false;
	}
	if (!file.startsWith('src/vs/')) {
		return /^src\/(typings|vscode-dts)\/|\.json$/.test(file);
	}
	if (file.endsWith('.d.ts')) {
		return true;
	}
	let dir = path.posix.dirname(file);
	while (/\/(media|pre|images?|icons?|highlights|injections)(\/|$)/.test(dir) && !folders.has(dir)) {
		dir = path.posix.dirname(dir);
	}
	return folders.has(dir) && (!CODE.test(file) || /\/webview\/browser\/pre\//.test(file));
};

const size = list => (list.reduce((sum, file) => sum + fs.statSync(path.join(root, file)).size, 0) / 1048576).toFixed(0);
const removed = files.filter(file => !isUsed(file)), kept = files.length - removed.length;
console.log(`Se quedan ${kept} archivos (${size(files.filter(isUsed))} MB); sobran ${removed.length} (${size(removed)} MB)`);
// Lo que el codigo pide por su direccion no sale en los `import`: si se fuera a borrar, se perderia sin aviso.
const ADDRESS = /(?:\bAppResourcePath = |\bFileAccess\.as(?:Browser|File)Uri\(\s*)['"`](vs\/[^'"`]+)/g;
const lost = new Set();
for (const file of used) {
	if (file.startsWith('src/') && CODE.test(file)) {
		for (const [, address] of fs.readFileSync(path.join(root, file), 'utf8').matchAll(ADDRESS)) {
			const start = `src/${address.replace(/\$\{.*$/, '').replace(/\.js$/, '.')}`;
			const isTemplate = address.includes('${');
			removed.filter(name => name.startsWith(start) && !(isTemplate && CODE.test(name)) && !TEST.test(name) && !DEV.test(name) && !descartados.some(known => name.startsWith(known))).forEach(name => lost.add(`${name} (lo pide ${file})`));
		}
	}
}
if (lost.size) {
	throw new Error(`Se iban a borrar archivos que el codigo pide por su direccion. Anadelos en entradas.json a "extra", o a "descartados" si Obsidium no los usa:\n${[...lost].join('\n')}`);
}
if (!onlyCount) {
	for (const file of removed) {
		fs.rmSync(path.join(root, file));
	}
	(function clean(dir) {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			if (entry.isDirectory() && entry.name !== '.git' && entry.name !== 'node_modules') {
				clean(path.join(dir, entry.name));
			}
		}
		if (dir !== root && !fs.readdirSync(dir).length) {
			fs.rmdirSync(dir);
		}
	})(root);
}
