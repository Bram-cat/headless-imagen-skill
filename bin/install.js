#!/usr/bin/env node
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const target = path.resolve(process.env.HEADLESS_IMAGEN_SKILL_DIR || path.join(os.homedir(), '.agents', 'skills', 'headless-imagen'));
const mode = process.argv.includes('--copy') ? 'copy' : 'link';
const uninstall = process.argv.includes('--uninstall');

function rm(targetPath) {
  fs.rmSync(targetPath, { recursive: true, force: true });
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

function runNpmInstall(cwd) {
  const result = spawnSync('npm', ['install', '--omit=dev'], { cwd, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}

if (uninstall) {
  rm(target);
  console.log(`Removed ${target}`);
  process.exit(0);
}

fs.mkdirSync(path.dirname(target), { recursive: true });
rm(target);

if (mode === 'copy') {
  copyDir(root, target);
  runNpmInstall(target);
  console.log(`Installed Headless Imagen skill by copy: ${target}`);
} else {
  fs.symlinkSync(root, target, 'dir');
  console.log(`Installed Headless Imagen skill by symlink: ${target} -> ${root}`);
}

console.log('Prerequisites: system Chromium + manual ChatGPT login in ~/.config/chromium-career-ops');
console.log('Try: ~/.agents/skills/headless-imagen/scripts/generate-chatgpt-image.sh "1024x1024 app icon, no text"');
console.log('Restart your agent or run /reload so the skill is discovered.');
