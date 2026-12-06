<div align="center">
<img src="./package/luci-theme-fluent/htdocs/luci-static/fluent/img/fluent.svg" alt="luci-theme-fluent" width="96" />

# luci-theme-fluent

一款受 FluentUI 启发的 OpenWrt LuCI 主题,基于 Rsbuild,使用纯 TypeScript/TSX、SCSS、CSS 自定义属性与 ucode 模板构建。

[![license](https://img.shields.io/badge/license-Apache_2.0-blue.svg?style=flat-square)](./LICENSE)
[![Forum](https://img.shields.io/badge/Forum-OpenWrt-00a2e8.svg?style=flat-square)](https://forum.openwrt.org/t/luci-theme-fluent-fluent-theme-for-openwrt/251341)
[![pnpm](https://img.shields.io/badge/pnpm-10.12.4-f69220.svg?style=flat-square)](./package.json)
[![OpenWrt](https://img.shields.io/badge/OpenWrt-%3E23.05-00a2e8.svg?style=flat-square)](https://openwrt.org/)
[![Chrome](https://img.shields.io/badge/Chrome-%3E%3D125-4285f4.svg?style=flat-square)](https://www.google.com/chrome/)
[![Safari](https://img.shields.io/badge/Safari-%3E%3D26-999999.svg?style=flat-square)](https://www.apple.com/safari/)
[![Firefox](https://img.shields.io/badge/Firefox-%3E%3D147-e66000.svg?style=flat-square)](https://www.mozilla.org/firefox/)
[![release](https://img.shields.io/github/v/release/LazuliKao/luci-theme-fluent?style=flat-square)](https://github.com/LazuliKao/luci-theme-fluent/releases)
[![downloads](https://img.shields.io/github/downloads/LazuliKao/luci-theme-fluent/total?style=flat-square)](https://github.com/LazuliKao/luci-theme-fluent/releases)

**简体中文** | [English](./README.md)

[功能特性](#功能特性) • [界面预览](#界面预览) • [快速上手](#快速上手) • [配置](#配置) • [开发指南](#开发指南) • [致谢](#致谢)
</div>

> [!IMPORTANT]
> **软件包源迁移：**`main` 暂时保留旧目录结构，以兼容现有编译脚本，但不再自动构建软件包。新的开发工作位于 [`dev`](https://github.com/LazuliKao/luci-theme-fluent/tree/dev) 分支；使用源码编译固件的用户请切换至生成的 [`package`](https://github.com/LazuliKao/luci-theme-fluent/tree/package) 分支以获取更新。
>
> `package` 分支的目录结构不同：如果脚本从 `main` 检出目录复制 `package/*`，除了切换分支，还需要调整复制路径。详见[迁移说明](#从-openwrt-源码树安装)。

## 界面预览

<p align="center">
  <img src="./screenshots/zh-Hans/showcase_banner.png" alt="展示横幅" width="100%" />
</p>

<p align="center">
  <img src="./screenshots/zh-Hans/showcase_mobile_promo.png" alt="移动端展示" width="100%" />
</p>

<p align="center">
  <img src="./screenshots/zh-Hans/overview_theme_comparison.png" alt="主题对比总览" width="100%" />
</p>

<p align="center">
  <img src="./screenshots/zh-Hans/login_theme_comparison.png" alt="登录页主题对比" width="100%" />
</p>

## 功能特性

- 为 LuCI 打造的 FluentUI 风格视觉体验。
- 基于 SCSS 的架构,组件样式模块化、可复用。
- 主题令牌由 CSS 自定义属性驱动,支持浅色/深色/自动模式。
- 使用 ucode 模板渲染 LuCI 页头、页脚与登录页。
- 提供主题设置界面,可配置颜色、动画与登录页外观。
- 针对特定插件页面提供结构化的样式覆盖。
- 提供可选且不依赖主题的 `luci-mod-fluentdashboard` 状态概览。

## 快速上手

### 一键安装

脚本会自动检测 `opkg` / `apk`,默认安装最新正式版:

```bash
wget -qO- https://raw.githubusercontent.com/LazuliKao/luci-theme-fluent/main/install.sh | sh
```

安装 `dev` 分支的预览版：

```bash
wget -qO- https://raw.githubusercontent.com/LazuliKao/luci-theme-fluent/main/install.sh | sh -s dev-nightly
```

旧的 `nightly` 版本仍可使用，但不再从 `main` 自动更新：

```bash
wget -qO- https://raw.githubusercontent.com/LazuliKao/luci-theme-fluent/main/install.sh | sh -s nightly
```

安装完成后,在 LuCI 界面中进入 `系统 -> Fluent 主题` 即可配置。

### 手动安装

1. 打开发布页面,下载与你的系统匹配的软件包:
   - 正式版:<https://github.com/LazuliKao/luci-theme-fluent/releases>
   - 开发预览版:<https://github.com/LazuliKao/luci-theme-fluent/releases/tag/dev-nightly>
   - 旧每日构建版:<https://github.com/LazuliKao/luci-theme-fluent/releases/tag/nightly>
2. 将下载的文件上传到路由器,例如 `/tmp/` 目录。
3. 使用对应的包管理器进行安装:

```bash
# OpenWrt 24.10.x
opkg install /tmp/luci-theme-fluent_*.ipk

# OpenWrt 25.12.x
apk add --allow-untrusted /tmp/luci-theme-fluent-*.apk
```

### 从 OpenWrt 源码树安装

过渡期间，`main` 仍保留旧的软件包结构，现有脚本可以继续使用。要获取更新，请通过以下方式之一将编译系统切换至 `package` 分支。切换前请移除编译树中旧版 Fluent 软件包副本或 feed 链接，避免出现重复的软件包，并保留需要的本地修改。

#### 方法一：复制生成的软件包源码

```bash
cd openwrt
git clone --depth=1 --branch package https://github.com/LazuliKao/luci-theme-fluent.git /tmp/luci-theme-fluent
# 两个主题目录须保持同级：Lite 构建时需要完整版的共享资源。
cp -a /tmp/luci-theme-fluent/luci-theme-fluent package/
cp -a /tmp/luci-theme-fluent/luci-theme-fluent-lite package/
cp -a /tmp/luci-theme-fluent/luci-mod-fluentdashboard package/
```

与 `main` 不同，`package` 分支的三个软件包目录位于仓库根目录。如果原脚本复制的是 `/tmp/luci-theme-fluent/package/*`，切换分支时也要按上面的示例修改复制路径。由于该分支更新时会替换历史，后续编译请重新克隆，而不是在已有检出中执行拉取。

#### 方法二：添加到 feeds

在实际使用的 `feeds.conf`（如果不存在则为 `feeds.conf.default`）中新增或替换 Fluent 源：

```text
src-git fluent https://github.com/LazuliKao/luci-theme-fluent.git;package
```

如果已有 Fluent feed，请修改原有配置行，避免添加重名源。以下示例使用的 feed 名称为 `fluent`，如果原有名称不同，请相应替换。

如果是将已有 feed 从其他分支切换过来，请先删除旧的本地检出再更新。生成的 `package` 分支也会替换历史，因此后续快照更新时，同样需要按以下步骤刷新 feed：

```bash
rm -rf feeds/fluent
./scripts/feeds update fluent
./scripts/feeds install -a -p fluent
```

添加软件包后，在 `menuconfig` 中进行配置和选择：

```bash
make menuconfig
```

选择 `LuCI -> Themes -> luci-theme-fluent` 或 `luci-theme-fluent-lite`，然后像往常一样构建固件或软件包。可选状态概览可以单独选择。

### 软件包分支与发布版本

- [`main`](https://github.com/LazuliKao/luci-theme-fluent/tree/main)：暂时保留旧的软件包结构以兼容已有用法，不再运行自动构建。
- [`dev`](https://github.com/LazuliKao/luci-theme-fluent/tree/dev)：开发源码和 OpenWrt 软件包模板；直接使用模板前需要先构建资源。
- [`package`](https://github.com/LazuliKao/luci-theme-fluent/tree/package)：三个同级的完整 OpenWrt 软件包源码，包含已构建资源和翻译。

CI 在测试及四组 SDK 构建全部通过后，从 `dev` 更新 `package` 分支。该分支是单提交快照，更新时会替换历史；`manifest.json` 记录源码提交和版本。编译好的软件包在正式版和 `dev-nightly` [GitHub Releases](https://github.com/LazuliKao/luci-theme-fluent/releases) 中提供；从 `dev` 标签构建的正式版还包含完整软件包源码归档。旧的 `nightly` 版本仍单独保留。

自动化克隆和 feed 请显式指定分支。如果仓库默认分支改为 `dev`，未指定分支的地址将获取其源码模板，而不是现有的 `main` 软件包结构。

### Fluent 状态概览

`luci-mod-fluentdashboard` 是适用于 OpenWrt 24.10 和 25.12 的可选固定卡片式状态概览。它使用独立的 `admin/fluentdashboard` 路由，可配合任意 LuCI 主题使用，也可以与官方 `luci-mod-dashboard` 同时安装。

```bash
# OpenWrt 24.10.x
opkg install /tmp/luci-mod-fluentdashboard_*.ipk

# OpenWrt 25.12.x
apk add --allow-untrusted /tmp/luci-mod-fluentdashboard-*.apk
```

该模块显示系统、内存与存储、WAN、接口流量、无线、DHCP 租约及无线客户端信息。其资源和简体中文翻译软件包均与主题独立构建。

## 配置

主题提供了 LuCI 设置页面,支持配置以下内容:

- 颜色模式(浅色/深色/自动)
- 主题色
- 动画行为
- 登录页外观

设置界面实现位于 `src/web/resources/view/fluent-config.tsx`。

## 开发指南

开发工作在 `dev` 分支进行。本节命令适用于该分支，不适用于保留兼容用途的 `main` 快照。

### 安装依赖

克隆开发分支并安装依赖：

```bash
git clone --branch dev --single-branch https://github.com/LazuliKao/luci-theme-fluent.git
cd luci-theme-fluent
pnpm install
```

### 常用命令

以下命令均应在仓库根目录执行：

```bash
# 构建 CSS 和 LuCI JavaScript/TSX 资源。
pnpm run build
# 构建 Lite 主题并生成三个完整软件包源码。
pnpm run build:lite
pnpm run package:generate
# 运行前端测试。
pnpm run test
# 监听源码变化并自动重新构建资源。
pnpm run watch
# 使用 Biome 检查软件包网页资源和 LuCI 资源。
pnpm run lint
# 对 `src` 中的 TypeScript 项目执行类型检查。
pnpm run typecheck
# 提取并构建翻译；需要在 `.env` 中设置 `OPENAI_API_KEY`。
pnpm run i18n:build
# 提取独立状态概览的翻译目录。
pnpm run i18n:dashboard
```

### 输出路径

- CSS:`package/luci-theme-fluent/htdocs/luci-static/fluent/css/fluent.css`
- JS:`package/luci-theme-fluent/htdocs/luci-static/resources/`
- 状态概览：`package/luci-mod-fluentdashboard/htdocs/luci-static/resources/view/fluentdashboard/`
- 完整软件包源码：`dist/package/`

这些资源和 `ucode/template/themes/fluent/defaults.ut` 均由构建生成，不纳入版本控制。快照版本由完整版 Makefile 中的 `PKG_VERSION` 基础版本和提交时间生成；也可以用 `pnpm run package:generate 1.2.3` 指定数字版本。来源清单记录的是 `HEAD`，因此生成拟发布的快照前请先提交本地更改。推进开发版本时，请同步更新三个模板中的 `PKG_VERSION` 基础版本。

### 项目结构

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

### 源码布局

- `src/scss/fluent.scss` 是 Sass 的主入口文件。
- `src/scss/components/` 存放可复用的组件样式。
- `src/scss/layouts/` 存放页面级布局样式。
- `src/scss/overrides/` 存放针对特定插件的样式覆盖。
- `src/web/resources/` 存放 LuCI 侧的 TypeScript/TSX 代码。

## 致谢

- [Microsoft Fluent Design](https://developer.microsoft.com/en-us/fluentui)
- [LuCI 文档](https://openwrt.org/docs/techref/luci)
- [ucode 模板语言](https://openwrt.org/docs/techref/utpl)
- [Apache License 2.0](./LICENSE)
