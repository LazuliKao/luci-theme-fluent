#!/usr/bin/env bash
# Publish the package snapshot only while the checked-out commit is current dev.
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
PACKAGE_DIR="$(cd "${1:?Usage: publish-package.sh PACKAGE_DIR VERSION}" && pwd)"
VERSION="${2:?Usage: publish-package.sh PACKAGE_DIR VERSION}"
SOURCE_SHA="$(git -C "$ROOT" rev-parse HEAD)"

python3 - "$PACKAGE_DIR/manifest.json" "$SOURCE_SHA" "$VERSION" <<'PY'
import json
import sys

with open(sys.argv[1], encoding='utf-8') as f:
    source = json.load(f)
if source.get('sourceCommit') != sys.argv[2] or source.get('version') != sys.argv[3]:
    raise SystemExit('Package snapshot must match the checked-out commit and expected version')
PY

skip_if_stale() {
  local current
  current="$(git -C "$ROOT" ls-remote --exit-code origin refs/heads/dev | cut -f1)"
  if [[ "$current" != "$SOURCE_SHA" ]]; then
    echo 'Source is no longer current dev; skipping publication.'
    exit 0
  fi
}
skip_if_stale

WORK="$(mktemp -d)"
tree="$WORK/package"
orphan="fluent-publish-package-$$"
cleanup() {
  git -C "$ROOT" worktree remove --force "$tree" 2>/dev/null || true
  git -C "$ROOT" branch -D "$orphan" >/dev/null 2>&1 || true
  rm -rf "$WORK"
}
trap cleanup EXIT

old_sha=""
if git -C "$ROOT" ls-remote --exit-code origin refs/heads/package > "$WORK/package.ref"; then
  git -C "$ROOT" fetch --no-tags origin refs/heads/package
  old_sha="$(git -C "$ROOT" rev-parse FETCH_HEAD)"
else
  status=$?
  [[ "$status" == 2 ]] || exit "$status"
fi

git -C "$ROOT" worktree add --detach "$tree" "$SOURCE_SHA"
git -C "$tree" checkout --orphan "$orphan"
git -C "$tree" rm -rf --quiet .
cp -a "$PACKAGE_DIR/." "$tree/"
git -C "$tree" add --all
new_tree="$(git -C "$tree" write-tree)"
if [[ -n "$old_sha" ]] && [[ "$(git -C "$ROOT" rev-list --parents -n 1 "$old_sha")" == "$old_sha" ]] && \
   [[ "$new_tree" == "$(git -C "$ROOT" rev-parse "$old_sha^{tree}")" ]]; then
  echo 'Package snapshot is unchanged.'
  exit 0
fi

git -C "$tree" -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
  commit -m "build: publish package from $SOURCE_SHA"
new_sha="$(git -C "$tree" rev-parse HEAD)"
skip_if_stale
git -C "$ROOT" push "--force-with-lease=refs/heads/package:$old_sha" origin "$new_sha:refs/heads/package"
