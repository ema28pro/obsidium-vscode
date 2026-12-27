/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { CancellationToken } from '../../../base/common/cancellation.js';
import { URI } from '../../../base/common/uri.js';
import { ExtHostSearch } from '../common/extHostSearch.js';
import { IFileQuery, ISearchCompleteStats, ITextQuery } from '../../services/search/common/search.js';
import { TextSearchManager } from '../../services/search/common/textSearchManager.js';
import { NativeTextSearchManager } from '../../services/search/node/textSearchManager.js';
import type * as vscode from 'vscode';

// Obsidium searches from its server (search.rs): the host only runs the providers that extensions register.
export class NativeExtHostSearch extends ExtHostSearch {

	/** Closed notebooks: the window lists the files (`$fileSearch`, added by build-workbench.mjs). */
	override async doInternalFileSearchWithCustomCallback(query: IFileQuery, token: CancellationToken, handleFileMatch: (data: URI[]) => void): Promise<ISearchCompleteStats> {
		const proxy = this._proxy as typeof this._proxy & { $fileSearch(query: IFileQuery, token: CancellationToken): Promise<URI[]> };
		const folderQueries = query.folderQueries.map(folderQuery => ({ ...folderQuery, folder: URI.revive(folderQuery.folder) }));
		handleFileMatch((await proxy.$fileSearch({ ...query, folderQueries }, token)).map(uri => URI.revive(uri)));
		return { messages: [] };
	}

	protected override createTextSearchManager(query: ITextQuery, provider: vscode.TextSearchProvider2): TextSearchManager {
		return new NativeTextSearchManager(query, provider, undefined, 'textSearchProvider');
	}
}
