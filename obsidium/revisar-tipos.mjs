// Revisa los tipos de los archivos que Obsidium anade o cambia: esbuild los quita sin mirarlos.
// Uso: node obsidium/revisar-tipos.mjs   (necesita las dependencias instaladas y la rama `vscode`)
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const ts = createRequire(path.join(root, 'package.json'))('typescript');
const explain = message => ts.flattenDiagnosticMessageText(message, '\n');
const config = ts.getParsedCommandLineOfConfigFile(path.join(root, 'src/tsconfig.json'), { noEmit: true }, {
	...ts.sys, onUnRecoverableConfigFileDiagnostic: ({ messageText }) => { throw new Error(explain(messageText)); },
});
const changed = execFileSync('git', ['diff', '--name-only', '--diff-filter=AMR', 'origin/vscode', '--', 'src/*.ts'], { cwd: root, encoding: 'utf8' }).trim().split('\n');
const errors = [];

function check(files, types) {
	const program = ts.createProgram(
		[...files.map(file => path.join(root, file)), ...config.fileNames.filter(file => file.endsWith('.d.ts'))],
		{ ...config.options, skipLibCheck: true, types: [...config.options.types ?? [], ...types] });
	for (const file of files) {
		const source = program.getSourceFile(path.join(root, file));
		for (const { start, code, messageText } of [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)]) {
			errors.push({ file, line: source.getLineAndCharacterOfPosition(start).line + 1, text: `TS${code}: ${explain(messageText)}` });
		}
	}
}
// Los tipos de Node cambian los del navegador (`setTimeout`, por ejemplo): cada parte se revisa con los suyos.
const usesNode = file => /\/node\/|\/bootstrap-[^/]+$|\/extensionHostMain\.ts$/.test(file);
check(changed.filter(file => !usesNode(file)), []);
check(changed.filter(usesNode), ['node']);

for (const { file, line, text } of errors) {
	console.log(process.env.GITHUB_ACTIONS ? `::error file=${file},line=${line}::${text.replaceAll('%', '%25').replaceAll('\n', '%0A')}` : `${file}:${line} ${text}`);
}
console.log(`${changed.length} archivos revisados, ${errors.length} errores`);
process.exitCode = errors.length ? 1 : 0;
