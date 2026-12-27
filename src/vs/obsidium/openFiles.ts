// "Abrir con Obsidium" sobre un archivo: la app nativa los deja apuntados y esta ventana los recoge.

import { mainWindow } from '../base/browser/window.js';
import { Disposable } from '../base/common/lifecycle.js';
import { addDisposableListener } from '../base/browser/dom.js';
import { Schemas } from '../base/common/network.js';
import { URI } from '../base/common/uri.js';
import { ILogService } from '../platform/log/common/log.js';
import { registerWorkbenchContribution2, WorkbenchPhase } from '../workbench/common/contributions.js';
import { IEditorService } from '../workbench/services/editor/common/editorService.js';
import { IWorkbenchEnvironmentService } from '../workbench/services/environment/common/environmentService.js';
import { type TauriInternals, tauriInternals } from './tauri.js';

class OpenFiles extends Disposable {
	constructor(
		@IEditorService private readonly editorService: IEditorService,
		@IWorkbenchEnvironmentService private readonly environmentService: IWorkbenchEnvironmentService,
		@ILogService logService: ILogService,
	) {
		super();
		const tauri = tauriInternals();
		if (tauri) {
			const open = () => this.open(tauri).catch(error => logService.error('[obsidium] no se pudo abrir el archivo:', error));
			this._register(addDisposableListener(mainWindow, 'obsidium-open-files', open));
			void open();
		}
	}

	private async open(tauri: TauriInternals): Promise<void> {
		const paths = await tauri.invoke<string[]>('plugin:workbench|take_files');
		if (paths.length) {
			const authority = this.environmentService.remoteAuthority;
			// Un archivo de fuera de la carpeta pregunta si es de fiar, como en el escritorio.
			await this.editorService.openEditors(paths.map(path => ({ resource: URI.from({ scheme: Schemas.vscodeRemote, authority, path }), options: { pinned: true } })), undefined, { validateTrust: true });
		}
	}
}

registerWorkbenchContribution2('obsidium.openFiles', OpenFiles, WorkbenchPhase.AfterRestored);
