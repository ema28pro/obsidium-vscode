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
muestra los archivos que se deben resolver.

La selección de archivos parte de los puntos de entrada definidos en `obsidium/entradas.json`. Los archivos que se deban
conservar aunque ninguna entrada los importe se indican en `extra`, en ese mismo archivo.

## Licencia

VS Code es un proyecto de Microsoft, distribuido con licencia [MIT](LICENSE.txt). Las licencias de terceros están en
[ThirdPartyNotices.txt](ThirdPartyNotices.txt). Obsidium no está afiliado a Microsoft.
