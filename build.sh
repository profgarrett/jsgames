#!/bin/bash
# Build for deploy.sh (see deploy_config.sh for where it goes)
# Must be done through bash/zsh to have access to scp

set -e  # Exit on any error

# Turn execution tracing ON
# set -x 

# ---------------------------------------------------------------------------------
# --pages-only
#
# Rebuilds ONLY the course pages under static/pages: the notebook -> markdown
# conversion, the permission fix, and the copy into build/public/static/pages.
# It skips webpack, babel, secret.js and meta.json.
#
# Why this is safe to skip the rest: nothing else in build/ depends on page content.
# The client bundle does not embed the markdown -- src/server/app_pages.ts reads each
# .md off disk on every request -- so the browser sees a fixed typo on the next page
# load with no restart and no cache bust. That is also why meta.json is deliberately
# NOT regenerated here: bumping it would force every student's browser to re-download
# the (unchanged) bundle for nothing.
#
# It requires a full ./build.sh to have run at least once, since the rest of build/
# must already exist. Pair with ./deploy.sh --pages-only, or just run
# ./build_and_deploy_pages.sh.
# ---------------------------------------------------------------------------------
PAGES_ONLY=false
for arg in "$@"; do
	case "$arg" in
		--pages-only) PAGES_ONLY=true ;;
		*)
			echo "ERROR: unknown option '$arg'"
			echo "Usage: $0 [--pages-only]"
			exit 1
			;;
	esac
done

if [ "$PAGES_ONLY" = true ] && [ ! -d build/public/static ]; then
	echo "ERROR: --pages-only needs an existing build, and build/public/static is missing."
	echo "Run a full ./build.sh first."
	exit 1
fi

# Stop before anything is built if a practice question is missing its study code.
# Every question's history in the study system (answer log, review schedule) is keyed
# by the {code} at the end of its line; see scripts/check-question-codes.cjs.
# Add missing codes with: node scripts/stamp-question-codes.cjs
node scripts/check-question-codes.cjs

if [ "$PAGES_ONLY" = false ]; then
	# Setup build folder structure
	rm -rf build
	mkdir build
	mkdir build/public

	# Build webpack client-side 
	npm run buildwebpackclientside

	# Build the server-side, stripping out typescript
	npx babel src --out-dir build --presets @babel/preset-typescript --extensions ".ts"
	npx babel src --out-dir build --presets @babel/preset-typescript --extensions ".js"
fi

# Convert ipython notebooks to markdown pages. This is a separate script because it has 
# its own dependencies and is a bit more complex than the rest of the build.
./scripts/build-notebook-pages.sh --clean --quiet

# Check again: the notebook conversion above regenerates index.md from index.ipynb,
# so a question added to a notebook without a code only shows up now.
node scripts/check-question-codes.cjs

# Check file permissions BEFORE the copy. In the past, some files were included w/o read
# permissions, which caused a 403 error. This has to run first: cp carries the source
# mode bits through to build/public/static, so fixing static/ afterwards left the current
# build broken and only corrected the *next* one.
./scripts/fix-static-permissions.sh


if [ "$PAGES_ONLY" = true ]; then
	# Mirror static/pages into the build, replacing rather than merging.
	#
	# The rm matters: cp -rp only ever adds or overwrites, so a page you renamed or
	# deleted would keep being served from its old slug. app_pages.ts builds the page
	# index by walking this directory at request time, so a leftover .md is a live,
	# linkable page -- not a harmless stale file.
	rm -rf build/public/static/pages
	mkdir -p build/public/static/pages
	cp -rp static/pages/. build/public/static/pages/

	echo ""
	echo "Pages built into build/public/static/pages."
	echo "Deploy them with: ./deploy.sh --pages-only"
	exit 0
fi

# Copy static files into build folder.
#
# -p preserves mtimes. 
mkdir build/public/static
cp -rp static/* build/public/static/
cp -p static/favicon.ico build/public/favicon.ico
cp -p secret.distribution.js build/server/secret.js
cp -p static/favicon.svg build/public/favicon.svg

# sql.js: copy the browser's two files into a folder named after the installed version,
# build/public/static/sqljs/<version>/. The bundle asks for exactly that folder: webpack
# baked the same version in from the same helper (src/shared/sqljsPaths.ts explains why
# the version is in the URL). Nothing about sql.js is kept in static/ any more.
#
# cp without -p: the files in node_modules are executable, and this repo ships 644.
SQLJS_VERSION=$(node src/server/sqljsInstalled.js)
SQLJS_OUT="build/public/static/sqljs/$SQLJS_VERSION"
mkdir -p "$SQLJS_OUT"
for f in sql-wasm.js sql-wasm.wasm; do
	if [ ! -s "node_modules/sql.js/dist/$f" ]; then
		echo "BUILD FAILED: node_modules/sql.js/dist/$f is missing. Run npm ci."
		rm -rf build
		exit 1
	fi
	cp "node_modules/sql.js/dist/$f" "$SQLJS_OUT/$f"
	chmod 644 "$SQLJS_OUT/$f"
done

# The bundle and the copied folder must name the same version. They come from the same
# helper in the same run, so this only fails if node_modules changed mid-build -- but a
# mismatch would break every SQL exercise, so check rather than assume.
if ! grep -qF "\"$SQLJS_VERSION\"" build/public/main.*.js; then
	echo "BUILD FAILED: the webpack bundle does not contain sql.js version $SQLJS_VERSION."
	rm -rf build
	exit 1
fi
echo "sql.js $SQLJS_VERSION -> /static/sqljs/$SQLJS_VERSION/"

# Used to detect if a stale cache is present.
node build_metajson.js


# Guard: never ship a debug build to production.
# secret.distribution.js is gitignored, so nothing stops a stray `DEBUG = true` from
# being edited in for local testing and then silently deployed.
set +x
if grep -Eq '^[[:space:]]*(const|export const|var|let)[[:space:]]+DEBUG[[:space:]]*=[[:space:]]*true' build/server/secret.js; then
	rm -rf build
	echo "\n\n\n\n"
	echo "\n\n\n\n"
	echo "\n\n\n\n"
	echo "BUILD FAILED: secret.distribution.js has DEBUG = true."
	echo "That file becomes the production secret.js. Set DEBUG = false and rebuild."
	echo "\n\n\n\n"
	exit 1
fi
set -x

