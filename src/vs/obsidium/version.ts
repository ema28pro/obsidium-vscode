// La version de Obsidium, abajo a la derecha. Al pulsarla sale "Acerca de".

import { Disposable } from '../base/common/lifecycle.js';
import { localize } from '../nls.js';
import { IProductService } from '../platform/product/common/productService.js';
import { IWorkbenchContribution, WorkbenchPhase, registerWorkbenchContribution2 } from '../workbench/common/contributions.js';
import { IStatusbarService, StatusbarAlignment } from '../workbench/services/statusbar/browser/statusbar.js';
import { tauriInternals } from './tauri.js';

class VersionContribution extends Disposable implements IWorkbenchContribution {

	static readonly ID = 'workbench.contrib.obsidiumVersion';

	constructor(
		@IProductService productService: IProductService,
		@IStatusbarService statusbarService: IStatusbarService,
	) {
		super();
		// La dice el programa instalado: la interfaz empaquetada se reutiliza de una version a otra.
		tauriInternals()?.invoke<string>('plugin:app|version').then(version => {
			if (this._store.isDisposed) {
				return;
			}
			const label = `Obsidium ${version} (VS Code ${productService.version})`;
			this._register(statusbarService.addEntry({
				name: localize('obsidium.version', 'Obsidium Version'),
				text: `v${version}`,
				ariaLabel: label,
				tooltip: label,
				command: 'workbench.action.showAboutDialog',
			}, 'obsidium.version', StatusbarAlignment.RIGHT, -1000));
		}, error => console.warn('[obsidium] sin version:', error));
	}
}

registerWorkbenchContribution2(VersionContribution.ID, VersionContribution, WorkbenchPhase.AfterRestored);
