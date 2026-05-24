---
name: headless-imagen
description: Generates project image assets through the user's logged-in ChatGPT web session using Chromium + Playwright and downloads the generated image into ~/Downloads. Use when an agent needs an image asset, icon, hero image, illustration, placeholder visual, or wants to automate ChatGPT Plus image generation without OpenAI API access.
---

# Headless Imagen

Use this skill to generate image assets through the user's existing ChatGPT Plus web session when API image generation is unavailable or undesired.

This skill must use **Chromium + Playwright**. Do not use Hyprland focus, clipboard injection, `wtype`, `grim`, or an existing Brave/Zen browser window for the standard path.

The safe model is: agent writes prompt → launches persistent Playwright Chromium profile → opens ChatGPT → injects prompt through DOM/keyboard → waits for generated image → downloads the generated image from the browser DOM/network → saves asset into `~/Downloads` or project assets. Screenshots are debug-only.

## Quick start

```bash
~/.agents/skills/headless-imagen/scripts/generate-chatgpt-image.sh \
  "1024x1024 square app icon, luminous glass orb, no text"
```

Expected output:

- `~/Downloads/chatgpt-generated-asset-<timestamp>.<png|jpg|webp>` downloaded generated image
- optional debug screenshot only when `HEADLESS_IMAGEN_SAVE_SCREENSHOT=1`

## When to use

Use this when:

- user asks to generate app/website assets via ChatGPT Plus
- coding task needs a hero image, icon, decorative illustration, mock product image, empty-state visual, or placeholder asset
- OpenAI image API key is unavailable
- user is already logged into ChatGPT in Brave/Chromium/Zen

Do **not** use for sensitive images, credentials, private documents, or anything requiring exact copyright/trademark reproduction.

## Required environment

The workflow expects:

- `/usr/bin/chromium` or `HEADLESS_IMAGEN_CHROMIUM=/path/to/chromium`
- `playwright-core` installed in this skill directory
- a persistent Chromium profile at `~/.config/chromium-career-ops`
- ChatGPT logged in inside that career-ops Chromium profile

This must use the same Chromium identity as `/home/ram-dev/projects/career-ops-jassskalkat` / `chromium-ctl.cjs`, because that profile has the user's Gmail/Google session.

First-time login: use the career-ops Chromium window to log into ChatGPT manually if needed, then rerun the script.

## Standard workflow

1. Generate a precise image prompt.
   - Include dimensions/aspect ratio.
   - Include “no text, labels, captions, watermarks, or UI chrome.”
   - Include project-specific style constraints.
2. Run `scripts/generate-chatgpt-image.sh "prompt"`.
3. The script opens ChatGPT in persistent Chromium via Playwright.
4. It injects the prompt, presses Enter, and waits 90 seconds by default.
5. It finds the largest generated image in ChatGPT, downloads the actual image bytes, and saves them to `~/Downloads`.
6. If used in a project, copy into the project’s asset directory with a descriptive filename.

Useful environment overrides:

- `HEADLESS_IMAGEN_WAIT_SECONDS=120` — wait longer for generation
- `HEADLESS_IMAGEN_PROFILE=~/.config/chromium-career-ops` — profile path; default is career-ops Chromium
- `HEADLESS_IMAGEN_CHROMIUM=/usr/bin/chromium` — Chromium executable
- `HEADLESS_IMAGEN_HEADLESS=1` — run browser headless after login works
- `HEADLESS_IMAGEN_SAVE_SCREENSHOT=1` — also save a debug browser screenshot

## Prompt template

```txt
Generate an image asset. Return the image only. No text, labels, captions, watermarks, or UI chrome.

Create a [size/aspect] [asset type] for [project/context]: [subject].
Style: [visual style].
Composition: [framing/layout].
Colors: [palette].
Constraints: no readable text, no logos, no trademarked characters, clean edges, production-ready.
```

## Verification checklist

After generation:

- [ ] image exists in `~/Downloads`
- [ ] saved file is the downloaded generated image, not a browser screenshot
- [ ] image has no unwanted text/watermarks
- [ ] visual style fits target project
- [ ] filename describes usage
- [ ] if committed to a repo, asset path is referenced correctly

## If automation fails

Common causes:

- career-ops Chromium profile is not logged into ChatGPT
- ChatGPT composer selector changed
- generated image takes longer than wait timeout
- generated image DOM is not an `<img>`, so automatic download cannot locate it
- Chromium path differs; set `HEADLESS_IMAGEN_CHROMIUM`

Use [REFERENCE.md](REFERENCE.md) for detailed recovery steps, command internals, and crop tuning.
