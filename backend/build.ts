import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const backendDir = fileURLToPath(new URL(".", import.meta.url));
const repoRoot = path.resolve(backendDir, "..");
const outDir = path.join(backendDir, "out");
const ts2ucodeCli = path.join(backendDir, "node_modules", "ucode-types", "src", "cli.ts");
const tsxCli = path.join(repoRoot, "node_modules", "tsx", "dist", "cli.mjs");

const fullThemeDir = path.join(repoRoot, "package", "luci-theme-fluent", "root", "usr", "share", "ucode", "luci", "theme");
const liteThemeDir = path.join(repoRoot, "package", "luci-theme-fluent-lite", "root", "usr", "share", "ucode", "luci", "theme");

fs.rmSync(outDir, { recursive: true, force: true });

try {
  const result = spawnSync(process.execPath, [tsxCli, ts2ucodeCli, "src", "out"], {
    cwd: backendDir,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);

  fs.mkdirSync(fullThemeDir, { recursive: true });
  fs.mkdirSync(liteThemeDir, { recursive: true });
  fs.copyFileSync(path.join(outDir, "fluent-common.uc"), path.join(fullThemeDir, "fluent-common.uc"));
  fs.copyFileSync(path.join(outDir, "fluent.uc"), path.join(fullThemeDir, "fluent.uc"));
  fs.copyFileSync(path.join(outDir, "fluent-lite.uc"), path.join(liteThemeDir, "fluent.uc"));
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}
