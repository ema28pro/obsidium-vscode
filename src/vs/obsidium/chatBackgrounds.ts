import { FileAccess } from '../base/common/network.js';

/** Los fondos animados del chat son opcionales al instalar: sin sus archivos no se ofrecen. */
export async function hasAnimatedChatBackgrounds(): Promise<boolean> {
	const image = FileAccess.asBrowserUri('vs/sessions/services/chatBackground/browser/media/koi-dark-static.webp');
	return fetch(image.toString(true)).then(response => response.ok, () => false);
}
