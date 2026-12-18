#!/usr/bin/env node
/*
	Check that the compiled server only requires packages the VPS actually has.

	deploy.sh installs with `npm ci --omit=dev`, so only package.json "dependencies"
	exist on the server. A require() of anything in devDependencies (or not installed at
	all) works on a dev machine and crashes the server at boot: pm2 restarts it until it
	gives up, and nginx answers 502. This happened on 2026-12-17 with an unused
	`import { config } from 'webpack'` that Babel 8 no longer dropped.

	Run by build.sh after the server is compiled. Scans build/server and build/shared.

	Usage: node scripts/check-server-requires.cjs [buildDir]   (default: build)
*/
const fs = require('fs');
const path = require('path');
const { builtinModules } = require('module');

const root = path.resolve(__dirname, '..');
const buildDir = path.resolve(root, process.argv[2] || 'build');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const allowed = new Set(Object.keys(pkg.dependencies || {}));
const builtins = new Set(builtinModules.flatMap(m => [m, 'node:' + m]));

// 'react-dom/server' -> 'react-dom', '@scope/pkg/x' -> '@scope/pkg'
const packageName = (spec) => spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];

const walk = (dir) => fs.existsSync(dir)
	? fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
		e.isDirectory() ? walk(path.join(dir, e.name)) : (e.name.endsWith('.js') ? [path.join(dir, e.name)] : []))
	: [];

const problems = [];
for (const file of [...walk(path.join(buildDir, 'server')), ...walk(path.join(buildDir, 'shared'))]) {
	const src = fs.readFileSync(file, 'utf8');
	// Only top-level-ish static requires; comments are stripped first so a commented-out
	// require does not count.
	const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
	for (const m of code.matchAll(/\brequire\(\s*["']([^"'.][^"']*)["']\s*\)/g)) {
		const name = packageName(m[1]);
		if (builtins.has(m[1]) || builtins.has(name) || allowed.has(name)) continue;
		problems.push(`${path.relative(root, file)}: require('${m[1]}')`);
	}
}

if (problems.length > 0) {
	console.error('BUILD FAILED: the compiled server requires packages that are not in package.json "dependencies".');
	console.error('The VPS installs only those (npm ci --omit=dev), so the server would crash at boot.');
	console.error('Either remove the import, or move the package to "dependencies":');
	for (const p of [...new Set(problems)]) console.error('  ' + p);
	process.exit(1);
}
console.log('Server requires OK: only node built-ins and package.json "dependencies".');
