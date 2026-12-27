// Trae otra version de VS Code. Uso: node obsidium/actualizar.mjs 1.152.0
// Deja la version nueva, ya podada, en la rama `vscode` y la une a `main`: si algo choca con lo nuestro, Git lo marca.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const version = process.argv[2];
// VS Code guarda pruebas enormes en LFS; se podan, asi que no se descargan.
process.env.GIT_LFS_SKIP_SMUDGE = '1';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const show = (cwd, ...args) => execFileSync('git', ['-c', 'core.longpaths=true', ...args], { cwd, stdio: 'inherit' });
if (!/^[\w./-]+$/.test(version ?? '') || version.startsWith('-')) {
	throw new Error('Falta la version, por ejemplo: node obsidium/actualizar.mjs 1.152.0');
}
if (git('branch', '--show-current') !== 'main') {
	throw new Error('Cambia antes a la rama main: git switch main');
}
if (git('status', '--porcelain')) {
	throw new Error('Hay cambios sin guardar: haz commit antes de actualizar.');
}

show(root, 'fetch', '--depth', '1', '--no-tags', 'https://github.com/microsoft/vscode', version);
const commit = git('rev-parse', 'FETCH_HEAD');
// En una carpeta aparte: si algo falla, esta copia y las dos ramas se quedan como estaban.
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'vscode-'));
try {
	show(root, 'worktree', 'add', '-q', folder, 'vscode');
	// Lo de VS Code se cambia entero; la carpeta `obsidium` y el README son propios y se quedan.
	show(folder, 'rm', '-rq', '--', '.', ':!obsidium', ':!README.md');
	show(folder, 'checkout', commit, '--', '.', ':!obsidium', ':!README.md');
	const file = path.join(folder, 'obsidium/entradas.json');
	const settings = JSON.parse(fs.readFileSync(file, 'utf8'));
	fs.writeFileSync(file, `${JSON.stringify({ ...settings, version: commit }, null, '\t')}\n`);
	execFileSync(process.execPath, [path.join(folder, 'obsidium/podar.mjs')], { cwd: folder, stdio: 'inherit' });
	// -f: VS Code guarda archivos que su propio .gitignore excluye.
	show(folder, 'add', '-Af');
	show(folder, 'commit', '-qm', `VS Code ${version} (${commit})`);
} finally {
	show(root, 'worktree', 'remove', '--force', folder);
}

try {
	show(root, 'merge', '--no-edit', 'vscode');
	console.log(`VS Code ${version} unido a main sin choques. Falta revisar tipos y construir.`);
} catch (error) {
	const conflicts = git('diff', '--name-only', '--diff-filter=U');
	if (!conflicts) {
		throw error;
	}
	console.log(`Estos archivos chocan con nuestros cambios. Arreglalos, haz \`git add\` y \`git commit\`:\n${conflicts}`);
	process.exitCode = 1;
}
