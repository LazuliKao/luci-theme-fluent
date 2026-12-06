<div align="center">
<img src="./package/luci-theme-fluent/htdocs/luci-static/fluent/img/fluent.svg" alt="luci-theme-fluent" width="96" />

# luci-theme-fluent

A FluentUI-inspired OpenWrt LuCI theme built with Rsbuild using pure TypeScript/TSX, SCSS, CSS custom properties, and ucode templates.

[![license](https://img.shields.io/badge/license-Apache_2.0-blue.svg?style=flat-square)](./LICENSE)
[![Forum](https://img.shields.io/badge/Forum-OpenWrt-00a2e8.svg?style=flat-square)](https://forum.openwrt.org/t/luci-theme-fluent-fluent-theme-for-openwrt/251341)
[![pnpm](https://img.shields.io/badge/pnpm-10.12.4-f69220.svg?style=flat-square)](./package.json)
[![OpenWrt](https://img.shields.io/badge/OpenWrt-%3E23.05-00a2e8.svg?style=flat-square)](https://openwrt.org/)
[![Chrome](https://img.shields.io/badge/Chrome-%3E%3D125-4285f4.svg?style=flat-square)](https://www.google.com/chrome/)
[![Safari](https://img.shields.io/badge/Safari-%3E%3D26-999999.svg?style=flat-square)](https://www.apple.com/safari/)
[![Firefox](https://img.shields.io/badge/Firefox-%3E%3D147-e66000.svg?style=flat-square)](https://www.mozilla.org/firefox/)
[![release](https://img.shields.io/github/v/release/LazuliKao/luci-theme-fluent?style=flat-square)](https://github.com/LazuliKao/luci-theme-fluent/releases)
[![downloads](https://img.shields.io/github/downloads/LazuliKao/luci-theme-fluent/total?style=flat-square)](https://github.com/LazuliKao/luci-theme-fluent/releases)

**English** | [简体中文](./README.zh-Hans.md)

[Features](#key-features) • [Showcase](#showcase) • [Getting Started](#getting-started) • [Configuration](#configuration) • [Development](#development) • [Credits](#credits)
</div>

## Showcase

<p align="center">
  <img src="./screenshots/showcase_banner.png" alt="Showcase banner" width="100%" />
</p>

<p align="center">
  <img src="./screenshots/showcase_mobile_promo.png" alt="Showcase banner" width="100%" />
</p>

<p align="center">
  <img src="./screenshots/overview_theme_comparison.png" alt="Theme comparison overview" width="100%" />
</p>

<p align="center">
  <img src="./screenshots/login_theme_comparison.png" alt="Login theme comparison" width="100%" />
</p>

## Key Features

- FluentUI-inspired visual style for LuCI.
- SCSS-based architecture with reusable partials.
- Theme tokens driven by CSS custom properties.
- ucode templates for LuCI header, footer, and login pages.
- Theme settings UI for colors, animation, and login appearance.
- Structured overrides for plugin-specific OpenWrt pages.
- Optional, theme-independent `luci-mod-fluentdashboard` status dashboard.

## Getting Started

### Quick Install

Auto-detects `opkg` / `apk` and installs the latest release by default:

```bash
wget -qO- https://raw.githubusercontent.com/LazuliKao/luci-theme-fluent/main/install.sh | sh
```

Install the nightly build instead:

```bash
wget -qO- https://raw.githubusercontent.com/LazuliKao/luci-theme-fluent/main/install.sh | sh -s nightly
```

To install the `dev` branch preview, use the separate `dev-nightly` release:

```bash
wget -qO- https://raw.githubusercontent.com/LazuliKao/luci-theme-fluent/main/install.sh | sh -s dev-nightly
```

After installation, navigate to `System -> Fluent Theme` in the LuCI web interface.

### Manual Installation

1. Open the release page and download the package file matching your system:
   - Stable releases: <https://github.com/LazuliKao/luci-theme-fluent/releases>
   - Nightly release: <https://github.com/LazuliKao/luci-theme-fluent/releases/tag/nightly>
   - Dev preview: <https://github.com/LazuliKao/luci-theme-fluent/releases/tag/dev-nightly>
2. Upload the downloaded file to your router, for example into `/tmp/`.
3. Install it with the matching package manager:

```bash
# OpenWrt 24.10.x
opkg install /tmp/luci-theme-fluent_*.ipk

# OpenWrt 25.12.x
apk add --allow-untrusted /tmp/luci-theme-fluent-*.apk
```

### Install from an OpenWrt source tree

You can add this package to your OpenWrt build system in one of two ways:

#### Option 1: Copy the generated package sources

```bash
cd openwrt
git clone --depth=1 --branch package https://github.com/LazuliKao/luci-theme-fluent.git /tmp/luci-theme-fluent
# Keep both theme directories together: lite uses shared full-theme resources.
cp -a /tmp/luci-theme-fluent/luci-theme-fluent package/
cp -a /tmp/luci-theme-fluent/luci-theme-fluent-lite package/
cp -a /tmp/luci-theme-fluent/luci-mod-fluentdashboard package/
```

#### Option 2: Add to feeds

Add the following line to your `feeds.conf.default`:

```text
src-git fluent https://github.com/LazuliKao/luci-theme-fluent.git;package
```

Then update and install the feed:

```bash
./scripts/feeds update fluent
./scripts/feeds install -a -p fluent
```

The generated `package` branch replaces its history. To refresh an existing checkout after it changes, remove only the fluent feed checkout first, then update and install it again:

```bash
rm -rf feeds/fluent
./scripts/feeds update fluent
./scripts/feeds install -a -p fluent
```

After adding the package, configure and select it in `menuconfig`:

```bash
make menuconfig
```

Choose either `LuCI -> Themes -> luci-theme-fluent` or `luci-theme-fluent-lite`, then build your firmware or package as usual. The optional dashboard can be selected separately.

### Package branch and releases

- [`main`](https://github.com/LazuliKao/luci-theme-fluent/tree/main) keeps the existing package layout and build workflow for compatibility.
- [`dev`](https://github.com/LazuliKao/luci-theme-fluent/tree/dev) contains development sources and OpenWrt package templates. Build the assets before using these templates directly.
- [`package`](https://github.com/LazuliKao/luci-theme-fluent/tree/package) contains the three complete OpenWrt source packages as sibling directories, including built assets and translations.

CI updates the `package` branch from the current `dev` commit after tests and all four SDK builds pass. It is a single-commit snapshot whose history is replaced on updates; `manifest.json` records the source commit and version. Compiled packages are available in stable, `nightly` and `dev-nightly` [GitHub Releases](https://github.com/LazuliKao/luci-theme-fluent/releases); tagged releases built from `dev` also include a complete source-package archive. The `dev-nightly` preview does not replace the existing `nightly` release.

Use an explicit branch in automated clones and feeds. If the repository's default branch is changed to `dev`, URLs without a branch will use its source templates rather than the existing `main` package layout.

### Fluent Dashboard

`luci-mod-fluentdashboard` is an optional fixed-card status dashboard for OpenWrt 24.10 and 25.12. It uses its own `admin/fluentdashboard` route and works with any LuCI theme.

```bash
# OpenWrt 24.10.x
opkg install /tmp/luci-mod-fluentdashboard_*.ipk

# OpenWrt 25.12.x
apk add --allow-untrusted /tmp/luci-mod-fluentdashboard-*.apk
```

The dashboard provides system, memory/storage, WAN, interface traffic, wireless, DHCP lease, and wireless client cards. Its assets and Simplified Chinese translation package are built separately from the theme.

## Configuration

The theme exposes a LuCI settings page for:

- color mode
- primary colors
- animation behavior
- login page appearance

The settings view is implemented in `src/web/resources/view/fluent-config.tsx`.

## Development

### Install dependencies

Run this once from the repository root.

```bash
pnpm install
```

### Common commands

Run these commands from the repository root:

```bash
# Build the CSS and LuCI JavaScript/TSX assets.
pnpm run build
# Build the lite theme and generate all three complete package sources.
pnpm run build:lite
pnpm run package:generate
# Run tests, including package generation checks.
pnpm run test
# Watch source files and rebuild assets on changes.
pnpm run watch
# Run Biome lint on the package web assets and LuCI resources.
pnpm run lint
# Type-check the TypeScript project in `src`.
pnpm run typecheck
# Extract and build translations; requires `OPENAI_API_KEY` in `.env`.
pnpm run i18n:build
# Extract the standalone dashboard translation catalog.
pnpm run i18n:dashboard
```

### Output paths

- CSS: `package/luci-theme-fluent/htdocs/luci-static/fluent/css/fluent.css`
- JS: `package/luci-theme-fluent/htdocs/luci-static/resources/`
- Dashboard: `package/luci-mod-fluentdashboard/htdocs/luci-static/resources/view/fluentdashboard/`
- Complete source packages: `dist/package/`

The assets and `ucode/template/themes/fluent/defaults.ut` are generated and not tracked. The generator uses the commit timestamp and the `PKG_VERSION` base in the full-theme Makefile for a snapshot version; pass a dotted numeric version such as `pnpm run package:generate 1.2.3` to override it. The manifest records `HEAD`, so commit local changes before generating a snapshot intended for publication. Update the three template `PKG_VERSION` bases when advancing the development version.

### Project structure

```text
luci-theme-fluent/
├── package/luci-theme-fluent/htdocs/luci-static/fluent/
├── package/luci-theme-fluent/ucode/template/themes/fluent/
├── package/luci-theme-fluent/root/etc/uci-defaults/
├── package/luci-theme-fluent/Makefile
├── src/scss/
├── src/web/resources/
└── package.json
```

### Source layout

- `src/scss/fluent.scss` is the main Sass entry point.
- `src/scss/components/` contains reusable component styles.
- `src/scss/layouts/` contains page-level layout styles.
- `src/scss/overrides/` contains plugin-specific overrides.
- `src/web/resources/` contains the LuCI-side TypeScript/TSX code.

## Credits

- [Microsoft Fluent Design](https://developer.microsoft.com/en-us/fluentui)
- [LuCI documentation](https://openwrt.org/docs/techref/luci)
- [ucode template language](https://openwrt.org/docs/techref/utpl)
- [Apache License 2.0](./LICENSE)
