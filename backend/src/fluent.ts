import * as fs from "fs";
import { baseMethods } from "./fluent-common";
import type { RpcRequest } from "./types/fluent";

const UPDATE_WORK = "/tmp/fluent-updater";
const UPDATE_SCRIPT = "/usr/libexec/fluent/update";
const LOG_TAIL_MAX_BYTES = 65536;

const ALLOWED_URL_PREFIXES = ["https://github.com/LazuliKao/luci-theme-fluent/releases/download/", "https://ghfast.top/https://github.com/LazuliKao/luci-theme-fluent/releases/download/"];

interface PkgEntry {
  name: string | null;
  version: string;
  installed: boolean;
}

interface VersionInfo {
  version: string;
  pkg_type: "apk" | "ipk";
  installed_i18n: string[];
}

interface UpdateManifest {
  packages?: Array<{
    url?: unknown;
    sha256?: unknown;
  }>;
}

function validUpdateUrl(url: unknown): url is string {
  if (type(url) !== "string") {
    return false;
  }

  const value = url as string;
  if (match(value, /\s/) || (index(value, "..") ?? -1) >= 0) {
    return false;
  }

  for (const prefix of ALLOWED_URL_PREFIXES) {
    if (index(value, prefix) === 0 && (length(value) || 0) > (length(prefix) || 0)) {
      return true;
    }
  }

  return false;
}

function flushPkgEntry(entry: PkgEntry, installedI18n: string[], currentVersion: string): string {
  if (!entry.installed || !entry.name) {
    return currentVersion;
  }
  if (entry.name === "luci-theme-fluent") {
    return entry.version;
  }
  if (index(entry.name, "luci-i18n-fluent-") === 0) {
    push(installedI18n, substr(entry.name, 17));
  }
  return currentVersion;
}

function parsePkgDb(dbPath: string, pkgType: "apk" | "ipk", isApk: bool): VersionInfo | null {
  const fd = fs.open(dbPath, "r");
  if (!fd) {
    return null;
  }

  let version = "";
  const installedI18n: string[] = [];
  const entry: PkgEntry = { name: null, version: "", installed: isApk };

  for (let line = fd.read("line"); line != null && (length(line) || 0) > 0; line = fd.read("line")) {
    const trimmed = rtrim(line, "\r\n");
    if (trimmed === "") {
      version = flushPkgEntry(entry, installedI18n, version);
      entry.name = null;
      entry.version = "";
      entry.installed = isApk;
    } else if (isApk) {
      if (substr(trimmed, 0, 2) === "P:") {
        entry.name = substr(trimmed, 2);
      } else if (substr(trimmed, 0, 2) === "V:") {
        entry.version = substr(trimmed, 2);
      }
    } else if (index(trimmed, "Package: ") === 0) {
      entry.name = substr(trimmed, 9);
    } else if (index(trimmed, "Version: ") === 0) {
      entry.version = substr(trimmed, 9);
    } else if (index(trimmed, "Status: ") === 0) {
      // Avoid \b in POSIX ERE (musl regcomp).
      entry.installed = (index(" " + substr(trimmed, 8) + " ", " installed ") ?? -1) >= 0;
    }
  }

  version = flushPkgEntry(entry, installedI18n, version);
  fd.close();
  return { version, pkg_type: pkgType, installed_i18n: installedI18n };
}

function readProcLines(command: string): string[] {
  const result: string[] = [];
  const proc = fs.popen(command);
  if (!proc) {
    return result;
  }

  const output = trim(proc.read("all") || "");
  proc.close();

  for (const line of split(output, "\n")) {
    if ((length(line) || 0) > 0) {
      push(result, line);
    }
  }

  return result;
}

function getVersionInfo(): VersionInfo {
  if (fs.access("/lib/apk/db/installed")) {
    const info = parsePkgDb("/lib/apk/db/installed", "apk", true);
    if (info) {
      return info;
    }
  }

  if (fs.access("/usr/lib/opkg/status")) {
    const info = parsePkgDb("/usr/lib/opkg/status", "ipk", false);
    if (info) {
      return info;
    }
  }

  const hasApk = !!(fs.access("/usr/bin/apk") || fs.access("/sbin/apk"));
  const pkgType: "apk" | "ipk" = hasApk ? "apk" : "ipk";

  if (hasApk) {
    const versions = readProcLines("apk list -I luci-theme-fluent 2>/dev/null | awk '{print $1}' | sed 's/^luci-theme-fluent-//' | head -1");
    const installedI18n = readProcLines("apk info 2>/dev/null | sed -n 's/^luci-i18n-fluent-//p'");
    return { version: versions[0] || "", pkg_type: pkgType, installed_i18n: installedI18n };
  }

  const versions = readProcLines("opkg status luci-theme-fluent 2>/dev/null | sed -n 's/^Version: //p'");
  const installedI18n = readProcLines("opkg list-installed 2>/dev/null | awk '/^luci-i18n-fluent-/ { sub(/^luci-i18n-fluent-/, \"\", $1); print $1 }'");
  return { version: versions[0] || "", pkg_type: pkgType, installed_i18n: installedI18n };
}

function readTailLines(filePath: string, maxLines: int): string {
  const info = fs.stat(filePath);
  if (!info || info.size <= 0) {
    return "";
  }

  const fd = fs.open(filePath, "r");
  if (!fd) {
    return "";
  }

  const start = info.size > LOG_TAIL_MAX_BYTES ? info.size - LOG_TAIL_MAX_BYTES : 0;
  if (start > 0) {
    fd.seek(start, fs.Seek.set);
  }

  const content = fd.read("all");
  fd.close();
  if (!content) {
    return "";
  }

  const lines = split(content, "\n");
  const total = length(lines) || 0;
  if (total <= maxLines) {
    return content;
  }

  return join("\n", slice(lines, total - maxLines)) || "";
}

function handleUpdateStatus(jobArg: unknown): Record<string, unknown> {
  const id = type(jobArg) === "string" && (length(jobArg as string) || 0) > 0 ? (jobArg as string) : trim(fs.readfile(UPDATE_WORK + "/latest") || "");

  if ((length(id) || 0) === 0) {
    return { result: 0, stage: "idle" };
  }

  if (!match(id, /^job\.[A-Za-z0-9]+$/)) {
    return { result: 1, message: "Invalid job" };
  }

  const jobDir = UPDATE_WORK + "/" + id;
  const stateRaw = fs.readfile(jobDir + "/state");
  if (stateRaw == null) {
    return { result: 1, message: "Update job no longer available" };
  }

  let state = trim(stateRaw);
  if (state === "downloading" || state === "installing") {
    const pid = trim(fs.readfile(jobDir + "/pid") || "");
    if ((length(pid) || 0) > 0 && (!match(pid, /^[0-9]+$/) || !fs.stat("/proc/" + pid))) {
      state = "error";
    }
  }

  return {
    result: 0,
    job: id,
    stage: state,
    log: readTailLines(jobDir + "/log", 100),
  };
}

function handleStartUpdate(manifestStr: unknown): unknown {
  if (type(manifestStr) !== "string" || (length(manifestStr as string) || 0) === 0) {
    return { result: 1, message: "Invalid package manifest" };
  }

  let manifest: UpdateManifest;
  try {
    manifest = json(manifestStr as string) as UpdateManifest;
  } catch {
    return { result: 1, message: "Invalid package manifest" };
  }

  if (type(manifest) !== "object") {
    return { result: 1, message: "Invalid package manifest" };
  }

  const packages = manifest.packages;
  if (type(packages) !== "array" || !packages || !(length(packages) || 0)) {
    return { result: 1, message: "Missing packages" };
  }

  if ((length(packages) || 0) > 32) {
    return { result: 1, message: "Too many packages" };
  }

  for (const pkg of packages) {
    if (type(pkg) !== "object") {
      return { result: 1, message: "Invalid package" };
    }
    if (!validUpdateUrl(pkg.url)) {
      return { result: 1, message: "Package URL is not from an allowed Fluent release source" };
    }
    if (type(pkg.sha256) !== "string" || !match(pkg.sha256 as string, /^[a-fA-F0-9]{64}$/)) {
      return { result: 1, message: "Invalid SHA-256 digest" };
    }
  }

  fs.mkdir(UPDATE_WORK, 0o700);
  const reqDir = fs.mkdtemp(UPDATE_WORK + "/req.XXXXXX");
  if (!reqDir) {
    return { result: 1, message: "Unable to create request directory" };
  }

  const reqFile = reqDir + "/request.json";
  const payload = sprintf("%J\n", { manifest: manifestStr });
  const written = fs.writefile(reqFile, payload);
  if (written !== length(payload)) {
    fs.unlink(reqFile);
    fs.rmdir(reqDir);
    return { result: 1, message: "Unable to stage update request" };
  }

  const proc = fs.popen(["/bin/sh", UPDATE_SCRIPT, "start_update", reqFile], "r");
  const output = proc ? trim(proc.read("all") || "") : "";
  if (proc) {
    proc.close();
  }

  fs.unlink(reqFile);
  fs.rmdir(reqDir);

  if ((length(output) || 0) === 0) {
    return { result: 1, message: "Unable to start update" };
  }

  try {
    return json(output);
  } catch {
    return { result: 1, message: "Invalid updater response" };
  }
}

export const methods = {
  avail: baseMethods.avail,
  remove: baseMethods.remove,
  rename: baseMethods.rename,
  set_mode: baseMethods.set_mode,
  get_version: {
    call: () => getVersionInfo(),
  },
  start_update: {
    args: { manifest: "" },
    call: (request: RpcRequest<{ manifest?: string }>) => handleStartUpdate(request.args?.manifest),
  },
  update_status: {
    args: { job: "" },
    call: (request: RpcRequest<{ job?: string }>) => handleUpdateStatus(request.args?.job),
  },
};
