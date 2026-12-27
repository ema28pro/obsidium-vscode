// Trae otra version de VS Code. Uso: node obsidium/actualizar.mjs 1.152.0
// Deja la version nueva, ya podada, en la rama `vscode` y la une a `main`: si algo choca con lo nuestro, Git lo marca.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const version = process.argv[2];
// VS Code guarda pruebas enormes en LFS; se podan, asi que no se descargan.
process.env.GIT_LFS_SKIP_SMUDGE = '1';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const show = (...args) => execFileSync('git', args, { cwd: root, stdio: 'inherit' });
if (!/^[\w./-]+$/.test(version ?? '') || version.startsWith('-')) {
	throw new Error('Falta la version, por ejemplo: node obsidium/actualizar.mjs 1.152.0');
}
if (git('status', '--porcelain')) {
	throw new Error('Hay cambios sin guardar: haz commit antes de actualizar.');
}

show('fetch', '--depth', '1', '--no-tags', 'https://github.com/microsoft/vscode', version);
const commit = git('rev-parse', 'FETCH_HEAD');
show('switch', 'vscode');
// Lo de VS Code se cambia entero; la carpeta `obsidium` y el README son propios y se quedan.
show('rm', '-rq', '--', '.', ':!obsidium', ':!README.md');
show('checkout', commit, '--', '.', ':!README.md');
const file = path.join(root, 'obsidium/entradas.json');
const settings = JSON.parse(fs.readFileSync(file, 'utf8'));
fs.writeFileSync(file, `${JSON.stringify({ ...settings, version: commit }, null, '\t')}\n`);
execFileSync(process.execPath, [path.join(root, 'obsidium/podar.mjs')], { cwd: root, stdio: 'inherit' });
show('add', '-Af');
show('commit', '-qm', `VS Code ${version} (${commit})`);

show('switch', 'main');
try {
	show('merge', '--no-edit', 'vscode');
	console.log(`VS Code ${version} unido a main sin choques. Falta revisar tipos y construir.`);
} catch {
	console.log('Estos archivos chocan con nuestros cambios. Arreglalos, haz `git add` y `git commit`:');
	console.log(git('diff', '--name-only', '--diff-filter=U'));
	process.exitCode = 1;
}
