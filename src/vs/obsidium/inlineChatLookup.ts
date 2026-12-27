// Sustituye a `inlineChatController.js` en notebooks, ventana interactiva y REPL, que solo usan `get()`. Importar el
// controlador real metia ~4 MB de chat en la carga inicial. Se busca por ID: con chat devuelve el controlador real y
// sin chat, `undefined`.

import type { ICodeEditor } from '../editor/browser/editorBrowser.js';
import type { InlineChatController as RealInlineChatController } from '../workbench/contrib/inlineChat/browser/inlineChatController.js';
import { INLINE_CHAT_ID } from '../workbench/contrib/inlineChat/common/inlineChat.js';

export const InlineChatController = {
	get(editor: ICodeEditor): RealInlineChatController | undefined {
		return editor.getContribution<RealInlineChatController>(INLINE_CHAT_ID) ?? undefined;
	},
};
