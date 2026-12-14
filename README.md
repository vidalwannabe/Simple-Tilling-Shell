# Simple Tilling Shell

Extensão independente de vidalwannabe baseada no [Tiling Shell](https://github.com/domferr/tilingshell) de Domenico Ferraro, branch v18.1. A licença original está em [LICENSE](LICENSE).

## Instalação local

Com Node.js 22, npm, gettext e as ferramentas de desenvolvimento da GLib instalados, execute na raiz do projeto

```sh
npm install
npm run build:translations
npm run build
npm run install:extension
```

Saia da sessão do GNOME e entre novamente. Mantenha a extensão original desativada para evitar conflitos de atalhos e gerenciamento de janelas.

```sh
gnome-extensions enable simple-tilling-shell@vidalwannabe.github.io
gnome-extensions prefs simple-tilling-shell@vidalwannabe.github.io
```

## Migração do Tiling Shell 18.0

Importe os layouts JSON e as configurações TXT separadamente nas preferências. A importação das configurações redefine as preferências desta cópia antes de carregar o arquivo. Os dados ficam em `/org/gnome/shell/extensions/simple-tilling-shell/`.

O [README original](README-upstream.md) documenta os recursos do projeto de origem. Use as instruções acima para instalar esta versão.
