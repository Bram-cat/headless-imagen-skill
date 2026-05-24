#!/usr/bin/env node
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright-core');

const rawPrompt = process.argv.slice(2).join(' ').trim() ||
  'Create a random 1024x1024 square image: a tiny astronaut fox floating above a cozy neon forest at night, soft cinematic lighting, playful polished high-detail digital illustration.';

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/T/, '-').slice(0, 15);
const outDir = path.join(os.homedir(), 'Downloads');
const windowPng = path.join(outDir, `chatgpt-generated-window-${stamp}.png`);
const assetPng = path.join(outDir, `chatgpt-generated-asset-${stamp}.png`);
const saveScreenshot = process.env.HEADLESS_IMAGEN_SAVE_SCREENSHOT === '1';
// Use the same Chromium identity as the career-ops browser automation by default.
// This is the profile that has the user's Google/Gmail session.
const userDataDir = process.env.HEADLESS_IMAGEN_PROFILE || path.join(os.homedir(), '.config', 'chromium-career-ops');
const waitMs = Number(process.env.HEADLESS_IMAGEN_WAIT_MS || process.env.HEADLESS_IMAGEN_WAIT_SECONDS && Number(process.env.HEADLESS_IMAGEN_WAIT_SECONDS) * 1000 || 90000);
const executablePath = process.env.HEADLESS_IMAGEN_CHROMIUM || process.env.CAREER_OPS_CHROMIUM_EXECUTABLE || '/usr/bin/chromium';
const headless = process.env.HEADLESS_IMAGEN_HEADLESS === '1';

const prompt = `Generate an image asset. Return the image only. No text, labels, captions, watermarks, or UI chrome.\n\n${rawPrompt}`;
const careerOpsCtl = process.env.HEADLESS_IMAGEN_CAREER_OPS_CTL || 'http://127.0.0.1:32123';

async function tryCareerOpsController() {
  if (process.env.HEADLESS_IMAGEN_DISABLE_CAREER_OPS_CTL === '1') return false;
  const controller = new URL(careerOpsCtl);
  const promptFile = path.join(os.tmpdir(), `headless-imagen-prompt-${process.pid}.txt`);
  fs.writeFileSync(promptFile, prompt, { encoding: 'utf8', mode: 0o600 });
  try {
    const state = await fetch(new URL('/state', controller), { signal: AbortSignal.timeout(2000) });
    if (!state.ok) return false;
    const url = new URL('/chatgpt-image', controller);
    url.searchParams.set('promptFile', promptFile);
    url.searchParams.set('waitMs', String(waitMs));
    url.searchParams.set('windowPath', windowPng);
    url.searchParams.set('assetPath', assetPng);
    url.searchParams.set('saveScreenshot', saveScreenshot ? '1' : '0');
    const response = await fetch(url, { signal: AbortSignal.timeout(waitMs + 45000) });
    const payload = await response.json().catch(() => ({}));
    if (response.status === 404) {
      throw new Error('career-ops chromium-ctl is running but lacks /chatgpt-image. Restart chromium-ctl.cjs so it loads the updated route.');
    }
    if (!response.ok || !payload.ok) {
      throw new Error(payload.error || `career-ops controller failed with HTTP ${response.status}`);
    }
    console.log('Submitted prompt through existing career-ops Chromium + Playwright controller.');
    if (payload.assetPath) console.log(`Saved downloaded image: ${payload.assetPath}`);
    else console.log('Could not locate/download a generated image automatically.');
    if (payload.windowPath) console.log(`Saved debug screenshot: ${payload.windowPath}`);
    return true;
  } finally {
    fs.rmSync(promptFile, { force: true });
  }
}

async function findComposer(page) {
  const selectors = [
    '#prompt-textarea',
    '[data-testid="prompt-textarea"]',
    'textarea[placeholder*="Message"]',
    'textarea',
    '[contenteditable="true"]'
  ];
  for (const selector of selectors) {
    const locator = page.locator(selector).last();
    try {
      await locator.waitFor({ state: 'visible', timeout: 3000 });
      return locator;
    } catch {}
  }
  return null;
}

async function submitPrompt(page) {
  const composer = await findComposer(page);
  if (!composer) {
    throw new Error('Could not find ChatGPT prompt composer. Log in manually in the opened Chromium window, then rerun.');
  }

  await composer.click();
  const tag = await composer.evaluate((el) => el.tagName.toLowerCase()).catch(() => '');
  if (tag === 'textarea' || tag === 'input') {
    await composer.fill(prompt);
  } else {
    await page.keyboard.insertText(prompt);
  }
  await page.keyboard.press('Enter');
}

async function findLargestGeneratedImage(page) {
  return await page.evaluate(() => {
    const candidates = Array.from(document.images)
      .map((img) => ({
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        src: img.currentSrc || img.src || '',
        alt: img.alt || ''
      }))
      .filter((b) => b.naturalWidth >= 250 && b.naturalHeight >= 250 && b.src)
      .filter((b) => !/avatar|icon|logo/i.test(`${b.src} ${b.alt}`))
      .sort((a, b) => (b.naturalWidth * b.naturalHeight) - (a.naturalWidth * a.naturalHeight));
    return candidates[0] || null;
  });
}

function extensionFromContentType(contentType) {
  if (/jpeg|jpg/i.test(contentType)) return '.jpg';
  if (/webp/i.test(contentType)) return '.webp';
  if (/gif/i.test(contentType)) return '.gif';
  return '.png';
}

async function downloadGeneratedImage(page, outputPath) {
  const image = await findLargestGeneratedImage(page);
  if (!image) return null;

  if (image.src.startsWith('data:')) {
    const match = image.src.match(/^data:([^;,]+)?;base64,(.*)$/);
    if (!match) throw new Error('Generated image data URL is not base64 encoded');
    const finalPath = outputPath.replace(/\.png$/i, extensionFromContentType(match[1] || 'image/png'));
    fs.writeFileSync(finalPath, Buffer.from(match[2], 'base64'));
    return { ...image, path: finalPath };
  }

  if (image.src.startsWith('blob:')) {
    const payload = await page.evaluate(async (src) => {
      const response = await fetch(src);
      const contentType = response.headers.get('content-type') || 'image/png';
      const buffer = await response.arrayBuffer();
      const bytes = Array.from(new Uint8Array(buffer));
      return { contentType, bytes };
    }, image.src);
    const finalPath = outputPath.replace(/\.png$/i, extensionFromContentType(payload.contentType));
    fs.writeFileSync(finalPath, Buffer.from(payload.bytes));
    return { ...image, path: finalPath };
  }

  const response = await page.context().request.get(image.src);
  if (!response.ok()) throw new Error(`Could not download generated image: HTTP ${response.status()}`);
  const contentType = response.headers()['content-type'] || 'image/png';
  const finalPath = outputPath.replace(/\.png$/i, extensionFromContentType(contentType));
  fs.writeFileSync(finalPath, await response.body());
  return { ...image, path: finalPath };
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });

  if (await tryCareerOpsController()) return;

  if (!fs.existsSync(executablePath)) {
    throw new Error(`Chromium not found at ${executablePath}. Set HEADLESS_IMAGEN_CHROMIUM=/path/to/chromium`);
  }


  fs.mkdirSync(userDataDir, { recursive: true });

  const context = await chromium.launchPersistentContext(userDataDir, {
    executablePath,
    headless,
    viewport: { width: 1440, height: 1100 },
    args: ['--disable-blink-features=AutomationControlled']
  });

  try {
    const page = context.pages()[0] || await context.newPage();
    await page.goto('https://chatgpt.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(3000);

    await submitPrompt(page);
    console.log('Submitted prompt to ChatGPT through Chromium + Playwright. Waiting for image generation...');
    await page.waitForTimeout(waitMs);

    if (saveScreenshot) {
      await page.screenshot({ path: windowPng, fullPage: false });
      console.log(`Saved debug screenshot: ${windowPng}`);
    }

    const downloaded = await downloadGeneratedImage(page, assetPng);
    if (downloaded) {
      console.log(`Saved downloaded image: ${downloaded.path}`);
      console.log(`Image source size:     ${downloaded.naturalWidth}x${downloaded.naturalHeight}`);
    } else {
      console.log('Could not locate a large generated image automatically.');
    }

    console.log(`Chromium profile:      ${userDataDir}`);
    console.log('Note: this should match the career-ops Chromium profile with Gmail/Google login.');
  } finally {
    await context.close();
  }
})().catch((err) => {
  console.error(err.stack || String(err));
  process.exit(1);
});
