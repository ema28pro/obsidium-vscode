/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import * as vscode from 'vscode';
import { PluginManager } from '../tsServer/plugins';
import { readUnifiedConfig, unifiedConfigSection } from '../utils/configuration';
import { Command } from './commandManager';

/** La extension oficial de TypeScript 7: si el usuario la instala, manda ella. */
export const tsNativeExtensionIds = [
	'typescriptteam.vscode-typescript',
	'typescriptteam.vscode-typescript-nightly',
	'typescriptteam.native-preview',
] as const;

export class EnableTsgoCommand implements Command {
	public static readonly id = 'typescript.experimental.enableTsgo';
	public readonly id = EnableTsgoCommand.id;

	public constructor(private readonly pluginManager: PluginManager) { }

	public async execute(): Promise<void> {
		await updateTsgoSetting(true);

		const names = this.pluginManager.pluginsNeedingTsServer.map(({ extension }) => extension.packageJSON.displayName ?? extension.id);
		if (names.length) {
			vscode.window.showInformationMessage(vscode.l10n.t("TypeScript 6 is still in use because these extensions need it: {0}", [...new Set(names)].join(', ')));
		}
	}
}

export class DisableTsgoCommand implements Command {
	public readonly id = 'typescript.experimental.disableTsgo';

	public async execute(): Promise<void> {
		await updateTsgoSetting(false);
	}
}

async function updateTsgoSetting(enable: boolean): Promise<void> {
	if (readUnifiedConfig<boolean>('experimental.useTsgo', true, { fallbackSection: 'typescript' }) === enable) {
		return;
	}

	// Determine the target scope for the configuration update
	let target = vscode.ConfigurationTarget.Global;
	const unifiedConfig = vscode.workspace.getConfiguration(unifiedConfigSection);
	const inspect = unifiedConfig.inspect<boolean>('experimental.useTsgo');
	const legacyInspect = vscode.workspace.getConfiguration('typescript').inspect<boolean>('experimental.useTsgo');
	if (inspect?.workspaceValue !== undefined || legacyInspect?.workspaceValue !== undefined) {
		target = vscode.ConfigurationTarget.Workspace;
	} else if (inspect?.workspaceFolderValue !== undefined || legacyInspect?.workspaceFolderValue !== undefined) {
		target = vscode.ConfigurationTarget.WorkspaceFolder;
	}

	await unifiedConfig.update('experimental.useTsgo', enable, target);
}
