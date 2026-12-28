# obsidium-vscode

Versión reducida de [Visual Studio Code](https://github.com/microsoft/vscode) para
[Obsidium](https://github.com/ema28pro/obsidium-IDE), un editor que usa la interfaz y las extensiones de VS Code sin
Electron. Contiene solo las partes que Obsidium necesita, con sus modificaciones aplicadas sobre el código.

> [!NOTE]
> Repositorio en preparación: la versión publicada de Obsidium todavía no se compila a partir de este código.

## Ramas

| Rama | Contenido |
|---|---|
| `main` | VS Code reducido con las modificaciones de Obsidium |
| `vscode` | VS Code reducido, sin modificar |

Para ver todas las modificaciones:

```sh
git diff origin/vscode origin/main
```

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/vs/` | Interfaz, editor y motor de extensiones de VS Code |
| `src/vs/obsidium/` | Código propio de Obsidium |
| `extensions/` | Extensiones incluidas |
| `obsidium/` | Herramientas para reducir y actualizar el código |

## Actualizar VS Code

Requiere Git y Node.js 24 o posterior, las ramas `main` y `vscode` en local y ningún cambio sin guardar.

```sh
node obsidium/actualizar.mjs 1.152.0
```

El comando descarga la versión indicada, la reduce, la guarda en `vscode` y la fusiona en `main`. Si hay conflictos,
muestra los archivos que se deben resolver. Si falla antes de la fusión, las dos ramas quedan como estaban.

La selección de archivos parte de los puntos de entrada definidos en `obsidium/entradas.json`. Ese archivo tiene además
dos listas:

- `extra`: archivos que se conservan aunque ninguna entrada los importe.
- `descartados`: recursos que el código menciona y Obsidium no incluye. Si aparece otro que no esté en ninguna de las dos
  listas, el comando se detiene y lo indica.

## Licencia

VS Code es un proyecto de Microsoft, distribuido con licencia [MIT](LICENSE.txt). Las licencias de terceros están en
[ThirdPartyNotices.txt](ThirdPartyNotices.txt). Obsidium no está afiliado a Microsoft.
