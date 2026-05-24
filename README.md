# Headless Imagen Skill

Generate image assets through a logged-in ChatGPT web session using Chromium + Playwright, then save the downloaded image file into `~/Downloads`.

This is useful when an agent needs a hero image, icon, illustration, empty-state graphic, or placeholder asset and you want to use your existing ChatGPT Plus web session instead of an image-generation API key.

## What this skill does

1. Opens ChatGPT in a persistent Chromium profile.
2. Injects an image prompt with Playwright.
3. Waits for ChatGPT image generation.
4. Finds the generated image in the page.
5. Downloads the actual image bytes into `~/Downloads`.
6. Optionally saves a debug browser screenshot if requested.

It does **not** crop a browser screenshot by default.

## One-line NPX install

Install directly from GitHub with npx:

```bash
npx github:Bram-cat/headless-imagen-skill
```

This symlinks the skill into:

```text
~/.agents/skills/headless-imagen
```

If you want a physical copy instead of a symlink:

```bash
npx github:Bram-cat/headless-imagen-skill -- --copy
```

Uninstall:

```bash
npx github:Bram-cat/headless-imagen-skill -- --uninstall
```

After install, restart your agent or run `/reload`.

## Prerequisites

### Required

- Linux/macOS shell environment.
- Node.js 18+.
- System Chromium installed, default path:

```bash
/usr/bin/chromium
```

- A ChatGPT account with image generation access.
- Manual ChatGPT login completed once in the persistent Chromium profile:

```text
~/.config/chromium-career-ops
```

### Install dependencies

From this repo:

```bash
npm install
```

This installs `playwright-core`. It does not download a browser; the script uses your system Chromium.

### Optional environment variables

```bash
HEADLESS_IMAGEN_CHROMIUM=/path/to/chromium
HEADLESS_IMAGEN_PROFILE=~/.config/chromium-career-ops
HEADLESS_IMAGEN_WAIT_SECONDS=120
HEADLESS_IMAGEN_HEADLESS=1
HEADLESS_IMAGEN_SAVE_SCREENSHOT=1
```

`HEADLESS_IMAGEN_SAVE_SCREENSHOT=1` is debug-only. Normal output is a downloaded image file.

## Usage

```bash
./scripts/generate-chatgpt-image.sh \
  "1024x1024 square app icon, luminous glass orb, dark background, no text"
```

Expected output:

```text
~/Downloads/chatgpt-generated-asset-<timestamp>.png
```

Depending on the source image format, output may be `.png`, `.jpg`, `.webp`, or `.gif`.

## Install as an agent skill

Copy or symlink this folder into your agent skills directory. For Pi/Codex-style skill discovery:

```bash
mkdir -p ~/.agents/skills
ln -sfn "$PWD" ~/.agents/skills/headless-imagen
```

Then restart your agent so it reloads skills.

## Security boundaries

- Do not commit browser profiles, cookies, or tokens.
- Do not ask the agent to read browser storage.
- Log in manually through the browser UI.
- Use only for image generation prompts and visible generated images.
- Avoid sensitive images, private documents, credentials, banking, or private tabs.

## Troubleshooting

### ChatGPT composer not found

Open Chromium with the configured profile, log into ChatGPT manually, then rerun.

### Chromium not found

Set:

```bash
HEADLESS_IMAGEN_CHROMIUM=/path/to/chromium
```

### Image not downloaded

Increase wait time:

```bash
HEADLESS_IMAGEN_WAIT_SECONDS=180 ./scripts/generate-chatgpt-image.sh "..."
```

If needed, save a debug screenshot:

```bash
HEADLESS_IMAGEN_SAVE_SCREENSHOT=1 ./scripts/generate-chatgpt-image.sh "..."
```

## Files

```text
SKILL.md
REFERENCE.md
package.json
package-lock.json
scripts/generate-chatgpt-image.sh
scripts/generate-chatgpt-image-playwright.js
```

## License

MIT
