import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateMetadata } from "./generate-package.ts";

export interface ValidateSdkArtifactsOptions {
  inputDir: string;
  version: string;
  sourceCommit: string;
}

const targets: Record<string, string> = { "24.10.7": "ipk", "25.12.4": "apk" };
const required: Record<string, RegExp[]> = {
  full: [/^luci-theme-fluent(?:_|-(?=\d))/, /^luci-mod-fluentdashboard(?:_|-(?=\d))/, /^luci-i18n-fluent-zh-cn(?:_|-(?=\d))/, /^luci-i18n-fluentdashboard-zh-cn(?:_|-(?=\d))/],
  lite: [/^luci-theme-fluent-lite(?:_|-(?=\d))/],
};

export function validateSdkArtifacts({ inputDir, version, sourceCommit }: ValidateSdkArtifactsOptions): string[] {
  validateMetadata(version, sourceCommit);
  const escapedVersion = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const files: string[] = [];
  const seen = new Set<string>();
  for (const [target, extension] of Object.entries(targets)) {
    for (const [variant, patterns] of Object.entries(required)) {
      const directory = path.join(inputDir, `packages-openwrt-${target}-${variant}`);
      if (!fs.existsSync(directory)) throw new Error(`Missing SDK artifact: ${directory}`);
      const names = fs.readdirSync(directory).sort();
      const versionSuffix = extension === "ipk" ? `_${escapedVersion}(?:-r\\d+)?_all\\.ipk$` : `-${escapedVersion}(?:-r\\d+)?\\.apk$`;
      const versionPattern = new RegExp(versionSuffix);
      if (!names.length || names.some((name) => !name.endsWith(`.${extension}`) || !fs.lstatSync(path.join(directory, name)).isFile() || fs.statSync(path.join(directory, name)).size === 0)) {
        throw new Error(`Invalid SDK artifact files: ${directory}`);
      }
      if (names.some((name) => !versionPattern.test(name))) throw new Error(`Unexpected package version or architecture in ${directory}`);
      for (const pattern of patterns) {
        if (!names.some((name) => pattern.test(name))) throw new Error(`Missing required package ${pattern} in ${directory}`);
      }
      for (const name of names) {
        if (seen.has(name)) throw new Error(`Duplicate release asset name: ${name}`);
        seen.add(name);
        files.push(path.join(directory, name));
      }
    }
  }
  console.log(`Validated ${files.length} SDK packages for ${version} from ${sourceCommit}`);
  return files;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 5) throw new Error("Usage: node src/script/validate-sdk-artifacts.ts INPUT_DIR VERSION SOURCE_COMMIT");
  validateSdkArtifacts({ inputDir: path.resolve(process.argv[2]), version: process.argv[3], sourceCommit: process.argv[4] });
}
