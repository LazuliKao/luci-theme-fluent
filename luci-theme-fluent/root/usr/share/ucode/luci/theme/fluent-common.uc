import * as fs from 'fs';
import { cursor } from 'uci';
const BG_PATH = '/www/luci-static/fluent/background';
const TMP_PATH = '/tmp/fluent_background.tmp';
function validFilename(name) {
	if (type(name) !== 'string') {
		return false;
	}
	const value = name;
	const len = length(value) || 0;
	if (len === 0 || value === '.' || value === '..' || (index(value, '/') ?? -1) >= 0) {
		return false;
	}
	// Reject NUL, C0 control characters, and DEL without relying on regex hex escapes in POSIX ERE.
	for (let i = 0; i < len; i++) {
		const code = ord(value, i);
		if (code == null || code < 32 || code === 127) {
			return false;
		}
	}
	return true;
}
function getAvailKb() {
	if (type(fs.statvfs) === 'function') {
		const info = fs.statvfs('/');
		if (info && info.bavail != null && info.frsize) {
			return int((info.bavail * info.frsize) / 1024);
		}
	}
	const proc = fs.popen('df -Pk / 2>/dev/null');
	if (!proc) {
		return 0;
	}
	const output = proc.read('all') || '';
	proc.close();
	const lines = split(trim(output), '\n');
	const count = length(lines) || 0;
	if (count < 2) {
		return 0;
	}
	const last = lines[count - 1];
	if (!last) {
		return 0;
	}
	const cols = split(trim(last), /[ \t]+/);
	const colCount = length(cols) || 0;
	if (colCount < 4) {
		return 0;
	}
	const availCol = cols[colCount - 3];
	if (!availCol || !match(availCol, /^[0-9]+$/)) {
		return 0;
	}
	return int(availCol);
}
function moveFile(src, dst) {
	const srcInfo = fs.lstat(src);
	if (!srcInfo || srcInfo.type !== 'file' /* fs.StatType.file */) {
		return false;
	}
	if (fs.rename(src, dst)) {
		fs.chmod(dst, 0o644);
		return true;
	}
	const reader = fs.open(src, 'r');
	if (!reader) {
		return false;
	}
	const part = dst + '.fluent.tmp';
	const writer = fs.open(part, 'w', 0o644);
	if (!writer) {
		reader.close();
		return false;
	}
	let ok = true;
	while (true) {
		const chunk = reader.read(65536);
		if (chunk == null) {
			ok = false;
			break;
		}
		const chunkLen = length(chunk) || 0;
		if (chunkLen === 0) {
			break;
		}
		if (writer.write(chunk) !== chunkLen) {
			ok = false;
			break;
		}
	}
	const readerClosed = reader.close();
	const writerClosed = writer.close();
	if (!ok || !readerClosed || !writerClosed || !fs.chmod(part, 0o644) || !fs.rename(part, dst)) {
		fs.unlink(part);
		return false;
	}
	fs.unlink(src);
	return true;
}
const baseMethods = {
	avail: {
		call: () => ({ avail: getAvailKb() })
	},
	remove: {
		args: { filename: '' },
		call: (request) => {
			const name = request.args?.filename;
			if (!validFilename(name)) {
				return { result: 255 };
			}
			const target = BG_PATH + '/' + name;
			const info = fs.lstat(target);
			if (!info) {
				return { result: 0 };
			}
			if (info.type === 'directory' /* fs.StatType.directory */) {
				return { result: 255 };
			}
			return { result: fs.unlink(target) ? 0 : 1 };
		}
	},
	rename: {
		args: { newname: '' },
		call: (request) => {
			const name = request.args?.newname;
			if (!validFilename(name)) {
				return { result: 255 };
			}
			if (!fs.stat(BG_PATH)) {
				const parent = fs.dirname(BG_PATH);
				if (parent && !fs.stat(parent)) {
					fs.mkdir(parent, 0o755);
				}
				fs.mkdir(BG_PATH, 0o755);
			}
			const target = BG_PATH + '/' + name;
			return { result: moveFile(TMP_PATH, target) ? 0 : 1 };
		}
	},
	set_mode: {
		args: { mode: '' },
		call: (request) => {
			const mode = request.args?.mode;
			if (type(mode) !== 'string' || (index(['light', 'dark', 'auto'], mode) ?? -1) < 0) {
				return { result: 255 };
			}
			const cfg = cursor();
			if (!cfg || !cfg.load('fluent')) {
				return { result: 1 };
			}
			const section = cfg.get_first('fluent', 'global') || cfg.add('fluent', 'global');
			if (!section) {
				return { result: 1 };
			}
			const ok = cfg.set('fluent', section, 'mode', mode) && cfg.commit('fluent');
			return { result: ok ? 0 : 1 };
		}
	}
};
export { BG_PATH, TMP_PATH, validFilename, getAvailKb, moveFile, baseMethods };
