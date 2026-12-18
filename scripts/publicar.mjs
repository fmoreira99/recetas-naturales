#!/usr/bin/env node
// Compila con la URL real y publica dist/ en Cloudflare Pages (gratis, sin dominio propio).
//   node scripts/publicar.mjs      (requiere CLOUDFLARE_API_TOKEN en el entorno)
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROYECTO = 'natures-daily-finds';
const env = { ...process.env, SITIO_URL: process.env.SITIO_URL || `https://${PROYECTO}.pages.dev`, SITIO_BASE: process.env.SITIO_BASE ?? '', WRANGLER_HIDE_BANNER: 'true' };
const run = (cmd, args) => execFileSync(cmd, args, { cwd: RAIZ, env, stdio: 'inherit', shell: process.platform === 'win32' });

run('node', ['build.mjs']);
run('npx', ['--yes', 'wrangler', 'pages', 'deploy', 'dist', '--project-name', PROYECTO, '--branch', 'main', '--commit-dirty=true']);
console.log(`Publicado: ${env.SITIO_URL}/`);
