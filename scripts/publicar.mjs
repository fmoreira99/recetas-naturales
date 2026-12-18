#!/usr/bin/env node
// Compila con la URL real y publica dist/ en la rama gh-pages del repositorio (GitHub Pages).
//   node scripts/publicar.mjs            (usa el remoto "origin"; el sitio vive en SITIO_URL + SITIO_BASE)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, cpSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env, SITIO_URL: process.env.SITIO_URL || 'https://fmoreira99.github.io', SITIO_BASE: process.env.SITIO_BASE ?? '/recetas-naturales' };
const run = (cmd, args, cwd = RAIZ, e = env) => execFileSync(cmd, args, { cwd, env: e, stdio: 'inherit' });
const git = (cwd, ...args) => run('git', ['-c', 'user.name=Equipo Recetas', '-c', 'user.email=143018043+fmoreira99@users.noreply.github.com', ...args], cwd);

run('node', ['build.mjs']);
const remoto = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: RAIZ, encoding: 'utf8' }).trim();
const tmp = mkdtempSync(path.join(tmpdir(), 'pages-'));
cpSync(path.join(RAIZ, 'dist'), tmp, { recursive: true });
writeFileSync(path.join(tmp, '.nojekyll'), '');
git(tmp, 'init', '-q', '-b', 'gh-pages');
git(tmp, 'add', '-A');
git(tmp, 'commit', '-q', '-m', 'Publicar sitio');
git(tmp, 'push', '-q', '--force', remoto, 'gh-pages');
rmSync(tmp, { recursive: true, force: true });
console.log(`Publicado: ${env.SITIO_URL}${env.SITIO_BASE}/`);
