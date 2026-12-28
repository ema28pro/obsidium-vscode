// Obsidium: conecta el editor con TypeScript 7, que es un ejecutable y habla LSP.
import * as fs from 'fs';
import * as vscode from 'vscode';
import { LanguageClient } from 'vscode-languageclient/node';
import { Command, CommandManager } from '../commands/commandManager';
import { DisableTsgoCommand } from '../commands/useTsgo';
import { jsTsLanguageModes } from '../configuration/languageIds';
import { standardLanguageDescriptions } from '../configuration/languageDescription';
import { register as registerTagClosing } from '../languageFeatures/tagClosing';
import { register as registerTasks } from '../task/taskProvider';
import { DisposableStore } from '../utils/dispose';

const showLocationsCommand = '_typescript.native.showLocations';

type LspPosition = { readonly line: number; readonly character: number };
type LspLocation = { readonly uri: string; readonly range: { readonly start: LspPosition; readonly end: LspPosition } };

function toLocation({ uri, range }: LspLocation): vscode.Location {
	return new vscode.Location(vscode.Uri.parse(uri), new vscode.Range(range.start.line, range.start.character, range.end.line, range.end.character));
}

export function nativeServerPath(context: vscode.ExtensionContext): string {
	return context.asAbsolutePath('node_modules/@typescript/typescript-win32-x64/lib/tsc.exe');
}

export function hasNativeServer(context: vscode.ExtensionContext): boolean {
	return process.platform === 'win32' && fs.existsSync(nativeServerPath(context));
}

export function registerNativeClient(context: vscode.ExtensionContext): vscode.Disposable {
	const disposables = new DisposableStore();
	const selector = jsTsLanguageModes.flatMap(language => ['file', 'untitled'].map(scheme => ({ language, scheme })));
	const client = new LanguageClient('typescript', 'TypeScript 7', { command: nativeServerPath(context), args: ['--lsp', '--stdio'] }, {
		documentSelector: selector,
		initializationOptions: { codeLensShowLocationsCommandName: showLocationsCommand },
	});
	// El servidor solo arranca al abrir un archivo suyo: la extension tambien se activa con un JSON o al pedir las tareas.
	const start = () => {
		if (client.needsStart() && vscode.workspace.textDocuments.some(document => vscode.languages.match(selector, document))) {
			client.start().catch(error => console.error('TypeScript 7:', error));
		}
	};
	const request = async <T>(method: string, params: object, token: vscode.CancellationToken): Promise<T | undefined> =>
		client.isRunning() ? await client.sendRequest<T | null>(method, params, token) ?? undefined : undefined;
	const identifier = (uri: vscode.Uri) => ({ uri: client.code2ProtocolConverter.asUri(uri) });

	const setContext = (value: boolean) => {
		for (const key of ['typescript.isNative', 'tsSupportsSourceDefinition']) {
			vscode.commands.executeCommand('setContext', key, value);
		}
	};
	setContext(true);
	disposables.add(new vscode.Disposable(() => {
		setContext(false);
		client.dispose().catch(error => console.error('TypeScript 7:', error));
	}));

	const commands = disposables.add(new CommandManager());
	const command = (id: string, execute: Command['execute']) => commands.register({ id, execute });
	commands.register(new DisableTsgoCommand());
	command('typescript.restartTsServer', () => client.restart());
	// Los argumentos llegan como JSON del servidor; el editor pide sus propios tipos.
	commands.register({
		id: showLocationsCommand,
		execute: (uri: string, position: LspPosition, locations: LspLocation[]) => vscode.commands.executeCommand('editor.action.showReferences',
			vscode.Uri.parse(uri), new vscode.Position(position.line, position.character), locations.map(toLocation)),
	});
	command('typescript.goToSourceDefinition', async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			return;
		}
		const { document: { uri }, selection: { active } } = editor;
		const found = await request<LspLocation | LspLocation[]>('custom/textDocument/sourceDefinition',
			{ textDocument: identifier(uri), position: active }, new vscode.CancellationTokenSource().token);
		await vscode.commands.executeCommand('editor.action.goToLocations', uri, active, [found ?? []].flat().map(toLocation), 'goto', vscode.l10n.t("No source definitions found."));
	});

	for (const language of standardLanguageDescriptions) {
		const syntax = selector.filter(filter => language.languageIds.includes(filter.language));
		disposables.add(registerTagClosing({ syntax, semantic: syntax }, language, async (document, position, token) => {
			const result = await request<{ _vs_textEdit: { newText: string } }>('textDocument/_vs_onAutoInsert', {
				_vs_textDocument: identifier(document.uri), _vs_position: position, _vs_ch: '>', _vs_options: { tabSize: 4, insertSpaces: true },
			}, token);
			return result?._vs_textEdit.newText.replace('$0', '');
		}));
	}
	disposables.add(registerTasks(async (document, token) =>
		(await request<{ configFilePath: string }>('custom/projectInfo', { textDocument: identifier(document.uri) }, token))?.configFilePath));

	disposables.add(vscode.workspace.onDidOpenTextDocument(start));
	start();
	return disposables;
}
