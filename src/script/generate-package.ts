import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

export interface GeneratePackageOptions {
  sourceDir: string;
  outputDir: string;
  licenseFile: string;
  version: string;
  sourceCommit: string;
}

const root = fileURLToPath(new URL("../../", import.meta.url));
const packages: Record<string, string[]> = {
  "luci-theme-fluent": ["htdocs", "root", "po", "ucode"],
  "luci-theme-fluent-lite": ["htdocs", "root"],
  "luci-mod-fluentdashboard": ["htdocs", "root", "po"],
};

const liteCss = "luci-theme-fluent-lite/htdocs/luci-static/fluent/css/fluent.css.gz";
const requiredFiles: string[] = [
  "luci-theme-fluent/htdocs/luci-static/fluent/css/fluent.css",
  "luci-theme-fluent/htdocs/luci-static/resources/menu-fluent.js",
  "luci-theme-fluent/htdocs/luci-static/resources/view/fluent-config.js",
  "luci-theme-fluent/ucode/template/themes/fluent/defaults.ut",
  "luci-theme-fluent/ucode/template/themes/fluent/header.ut",
  "luci-theme-fluent/po/zh_Hans/fluent.po",
  "luci-theme-fluent/root/etc/config/fluent",
  "luci-theme-fluent/root/usr/share/rpcd/ucode/luci.fluent",
  "luci-theme-fluent/root/usr/share/ucode/luci/theme/fluent-common.uc",
  "luci-theme-fluent/root/usr/share/ucode/luci/theme/fluent.uc",
  liteCss,
  "luci-theme-fluent-lite/htdocs/luci-static/resources/menu-fluent.js",
  "luci-theme-fluent-lite/htdocs/luci-static/resources/view/fluent-config.js",
  "luci-theme-fluent-lite/root/usr/share/rpcd/ucode/luci.fluent",
  "luci-theme-fluent-lite/root/usr/share/ucode/luci/theme/fluent.uc",
  "luci-mod-fluentdashboard/htdocs/luci-static/resources/view/fluentdashboard/index.js",
  "luci-mod-fluentdashboard/htdocs/luci-static/resources/view/fluentdashboard/index.css",
  "luci-mod-fluentdashboard/po/zh_Hans/fluentdashboard.po",
  "luci-mod-fluentdashboard/root/usr/share/rpcd/ucode/luci.fluentdashboard",
];

export function validateMetadata(version: string, sourceCommit: string): void {
  if (!/^\d+(?:\.\d+)*(?:_p\d+)?$/.test(version)) throw new Error(`Invalid package version: ${version}`);
  if (!/^[a-f0-9]{40}$/.test(sourceCommit)) throw new Error("Invalid source commit");
}

export function validateOutputDirectory(inputDir: string, outputDir: string): void {
  const normalized = (value: string): string => (process.platform === "win32" ? path.resolve(value).toLowerCase() : path.resolve(value));
  const contains = (parent: string, child: string): boolean => {
    const relative = path.relative(parent, child);
    return relative === "" || (relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
  };
  const input = normalized(inputDir);
  const output = normalized(outputDir);
  if (contains(input, output) || contains(output, input) || contains(output, normalized(root))) {
    throw new Error("Output directory must not contain or overlap the input or repository root");
  }
}

function requireFile(directory: string, file: string): void {
  const location = path.join(directory, file);
  if (!fs.existsSync(location) || !fs.statSync(location).isFile() || fs.statSync(location).size === 0) {
    throw new Error(`Missing or empty package file: ${location}`);
  }
}

export function generatePackage({ sourceDir, outputDir, licenseFile, version, sourceCommit }: GeneratePackageOptions): void {
  validateMetadata(version, sourceCommit);
  validateOutputDirectory(sourceDir, outputDir);
  for (const file of requiredFiles) requireFile(sourceDir, file);
  requireFile(path.dirname(licenseFile), path.basename(licenseFile));
  if (!gunzipSync(fs.readFileSync(path.join(sourceDir, liteCss))).length) throw new Error("Empty lite CSS");

  // Validate every Makefile before replacing the previous generated snapshot.
  const makefiles: Record<string, string> = {};
  for (const name of Object.keys(packages)) {
    const template = fs.readFileSync(path.join(sourceDir, name, "Makefile"), "utf8");
    if ((template.match(/^PKG_VERSION:=.*$/gm) || []).length !== 1 || /^PKG_PO_VERSION[:?+]?=/m.test(template)) {
      throw new Error(`Expected one PKG_VERSION and no PKG_PO_VERSION in ${name}/Makefile`);
    }
    makefiles[name] = template.replace(/^PKG_VERSION:=.*$/m, `PKG_VERSION:=${version}\nPKG_PO_VERSION:=${version}`);
  }

  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(outputDir, { recursive: true });
  for (const [name, directories] of Object.entries(packages)) {
    const destination = path.join(outputDir, name);
    fs.mkdirSync(destination, { recursive: true });
    fs.writeFileSync(path.join(destination, "Makefile"), makefiles[name]);
    for (const directory of directories) {
      fs.cpSync(path.join(sourceDir, name, directory), path.join(destination, directory), { recursive: true });
    }
  }
  // Materialize the shared templates: this also works on Windows checkouts without symlink support.
  fs.cpSync(path.join(sourceDir, "luci-theme-fluent", "ucode"), path.join(outputDir, "luci-theme-fluent-lite", "ucode"), { recursive: true });
  fs.copyFileSync(licenseFile, path.join(outputDir, "LICENSE"));
  fs.writeFileSync(path.join(outputDir, "manifest.json"), `${JSON.stringify({ sourceCommit, version, packages: Object.keys(packages) }, null, 2)}\n`);
  fs.writeFileSync(
    path.join(outputDir, "README.md"),
    `# Fluent OpenWrt package sources\n\nGenerated from [${sourceCommit}](https://github.com/LazuliKao/luci-theme-fluent/commit/${sourceCommit}).\nPackage and translation version: \`${version}\`.\n\nCopy all three package directories into the OpenWrt tree's \`package/\` directory, or use this branch as an OpenWrt feed. The lite package requires its sibling \`luci-theme-fluent\` directory at build time. The full and lite themes are alternatives; the dashboard is optional.\n\nThis branch is a single-commit generated snapshot and its history is replaced on updates. To refresh an existing OpenWrt feed checkout, remove its \`feeds/fluent\` directory before running \`./scripts/feeds update fluent\` and \`./scripts/feeds install -a -p fluent\` again. Develop on the source repository's \`dev\` branch instead.\n`,
  );
  console.log(`Generated package sources ${version} from ${sourceCommit}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length > 3) throw new Error("Usage: pnpm package:generate [VERSION]");
  const git = (...args: string[]): string => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const sourceCommit = process.env.SOURCE_COMMIT || git("rev-parse", "HEAD");
  let version = process.argv[2]?.replace(/^v/, "");
  if (!version) {
    const base = fs.readFileSync(path.join(root, "package/luci-theme-fluent/Makefile"), "utf8").match(/^PKG_VERSION:=(.+)$/m)?.[1];
    const time = new Date(Number(git("show", "-s", "--format=%ct", sourceCommit)) * 1000);
    version = `${base}_p${time
      .toISOString()
      .replace(/[-:TZ.]/g, "")
      .slice(0, 14)}`;
  }
  generatePackage({ sourceDir: path.join(root, "package"), outputDir: path.join(root, "dist/package"), licenseFile: path.join(root, "LICENSE"), version, sourceCommit });
}
