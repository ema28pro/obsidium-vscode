# VS Code para Obsidium

El código de VS Code que usa [Obsidium](https://github.com/ema28pro/obsidium-IDE), sin lo que no usa y con nuestros
cambios escritos en el propio código. VS Code es de Microsoft, con licencia MIT (`LICENSE.txt`).

- **Rama `vscode`**: lo de Microsoft, solo podado. No se toca a mano.
- **Rama `main`**: lo anterior con lo nuestro. Aquí se trabaja.

`git diff vscode main` enseña todo lo que Obsidium cambia. Lo que es entero nuestro está en `src/vs/obsidium/`.

## Pasar a otra versión de VS Code

```
node obsidium/actualizar.mjs 1.152.0
```

Baja esa versión a `vscode`, la poda y la une a `main`. Si Microsoft cambió algo que también cambiamos nosotros, Git
marca el archivo.

## Pendiente

Obsidium todavía no se construye desde aquí: usa el VS Code de Microsoft y aplica los cambios al empaquetar. Al pasarlo a
este repositorio, el empaquetado seguirá poniendo el producto (`product.json`), los textos y el límite de memoria de
TypeScript, y tendrá que apartar de la ventana lo que solo existe en Node (`child_process`, `events`, `stream`,
`string_decoder` y `base/node/ripgrep`), que usa el buscador.

## Qué se poda

`obsidium/podar.mjs` sigue los `import` desde las entradas de `obsidium/entradas.json` y quita lo que no alcanza: pruebas,
la parte de Electron, la línea de comandos, el servidor remoto y las extensiones que no incluimos. Si un cambio nuestro
necesita un archivo que se había quitado, se añade a `extra`. Con `--ver` solo cuenta.
