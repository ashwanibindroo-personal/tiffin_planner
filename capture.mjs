/**
 * capture.mjs  –  Records animation.html → tiffin_planner.mp4
 *
 * Strategy:
 *   1. Start a local HTTP server (port 7891) to serve the animation
 *   2. Open Puppeteer at 1280×720
 *   3. Inject a hook so we control requestAnimationFrame timing
 *   4. Step through 30 s × 60 fps = 1 800 virtual frames
 *   5. After each step, screenshot the canvas element only
 *   6. Pipe raw PNG frames into FFmpeg → H.264 MP4
 *
 * Run:  node capture.mjs
 */

import puppeteer   from 'puppeteer';
import ffmpegPath  from '@ffmpeg-installer/ffmpeg';
import Ffmpeg      from 'fluent-ffmpeg';
import { createServer }   from 'http';
import { readFileSync, createReadStream, existsSync, mkdirSync, rmSync } from 'fs';
import { join, extname }  from 'path';
import { fileURLToPath }  from 'url';
import { dirname }        from 'path';

Ffmpeg.setFfmpegPath(ffmpegPath.path);

const __dirname = dirname(fileURLToPath(import.meta.url));
const FRAMES_DIR = join(__dirname, '_frames');
const OUT_FILE   = join(__dirname, 'tiffin_planner.mp4');
const PORT       = 7891;
const FPS        = 60;
const DURATION   = 30;          // seconds
const TOTAL      = FPS * DURATION; // 1800 frames

// ── Mime map ────────────────────────────────────────────────────────────────
const MIME = {
  '.html':'text/html', '.js':'application/javascript',
  '.css':'text/css',   '.png':'image/png',
  '.jpg':'image/jpeg', '.svg':'image/svg+xml',
  '.ico':'image/x-icon',
};

// ── 1. Static file server ────────────────────────────────────────────────────
function startServer() {
  return new Promise(resolve => {
    const server = createServer((req, res) => {
      const safePath = req.url === '/' ? '/animation.html' : req.url;
      const file = join(__dirname, safePath.split('?')[0]);
      if (!existsSync(file)) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'text/plain' });
      createReadStream(file).pipe(res);
    });
    server.listen(PORT, () => { console.log(`[server] http://localhost:${PORT}`); resolve(server); });
  });
}

// ── 2. Frame capture ─────────────────────────────────────────────────────────
async function captureFrames() {
  if (existsSync(FRAMES_DIR)) rmSync(FRAMES_DIR, { recursive: true });
  mkdirSync(FRAMES_DIR);

  const browser = await puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-gpu',
      '--window-size=1280,720',
    ],
    defaultViewport: { width: 1280, height: 720, deviceScaleFactor: 1 },
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });

  // Intercept rAF so we control time
  await page.evaluateOnNewDocument(() => {
    window.__RAF_QUEUE    = [];
    window.__RAF_ID       = 0;
    window.__RAF_CURRENT_TIME = 0;

    // Override rAF
    window.requestAnimationFrame = (cb) => {
      const id = ++window.__RAF_ID;
      window.__RAF_QUEUE.push({ id, cb });
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      window.__RAF_QUEUE = window.__RAF_QUEUE.filter(x => x.id !== id);
    };

    // Tick: run all queued callbacks with given timestamp
    window.__tick = (ms) => {
      const queue = window.__RAF_QUEUE.splice(0);
      queue.forEach(({ cb }) => cb(ms));
    };
  });

  await page.goto(`http://localhost:${PORT}/animation.html`, { waitUntil: 'networkidle0' });

  // Give fonts / assets a moment
  await new Promise(r => setTimeout(r, 500));

  const canvas = await page.$('canvas');
  const msPerFrame = 1000 / FPS;

  console.log(`[capture] Rendering ${TOTAL} frames at ${FPS}fps…`);
  const t0 = Date.now();

  for (let i = 0; i < TOTAL; i++) {
    const ms = i * msPerFrame;
    await page.evaluate((ms) => window.__tick(ms), ms);

    // Screenshot just the canvas element (no browser chrome)
    const framePath = join(FRAMES_DIR, `frame_${String(i).padStart(5,'0')}.png`);
    await canvas.screenshot({ path: framePath, type: 'png' });

    if (i % 60 === 0) {
      const elapsed = ((Date.now()-t0)/1000).toFixed(1);
      console.log(`  frame ${i}/${TOTAL}  (t=${(ms/1000).toFixed(2)}s, elapsed ${elapsed}s)`);
    }
  }

  await browser.close();
  console.log('[capture] Done.');
}

// ── 3. Encode with FFmpeg ─────────────────────────────────────────────────────
function encode() {
  return new Promise((resolve, reject) => {
    console.log('[ffmpeg] Encoding MP4…');
    Ffmpeg()
      .input(join(FRAMES_DIR, 'frame_%05d.png'))
      .inputFPS(FPS)
      .videoCodec('libx264')
      .outputOptions([
        '-pix_fmt yuv420p',   // YouTube compatibility
        '-preset slow',        // better quality
        '-crf 18',             // near-lossless
        '-movflags +faststart',// streaming friendly
        `-vf scale=1280:720`,
      ])
      .fps(FPS)
      .output(OUT_FILE)
      .on('start', cmd  => console.log('[ffmpeg] cmd:', cmd))
      .on('progress', p => process.stdout.write(`\r[ffmpeg] ${p.percent?.toFixed(1) ?? '?'}%`))
      .on('end',   ()  => { console.log('\n[ffmpeg] MP4 saved →', OUT_FILE); resolve(); })
      .on('error', err => reject(err))
      .run();
  });
}

// ── Main ──────────────────────────────────────────────────────────────────────
(async () => {
  const server = await startServer();
  try {
    await captureFrames();
    await encode();
    console.log('\n✅  tiffin_planner.mp4 is ready for YouTube!');
    console.log('   File:', OUT_FILE);
  } finally {
    server.close();
    // Optionally clean up frames
    // rmSync(FRAMES_DIR, { recursive: true });
  }
})();
