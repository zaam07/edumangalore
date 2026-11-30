/**
 * Remove solid white/near-white backgrounds from person portrait JPGs
 * and save as transparent PNGs using sharp + flood-fill from edges.
 */
const sharp = require('sharp');
const path = require('path');

const ASSETS = path.join(__dirname, 'assets');

const subjects = [
  { src: 'person-engineering-src.jpg', out: 'person-engineering.png' },
  { src: 'person-medical-src.jpg',     out: 'person-medical.png' },
  { src: 'person-management-src.jpg',  out: 'person-management.png' },
  { src: 'person-it-src.jpg',          out: 'person-it.png' },
  { src: 'person-arts-src.jpg',        out: 'person-arts.png' },
];

const BG_THRESHOLD = 228;
const FEATHER_RADIUS = 4;

async function removeBackground(srcPath, outPath) {
  const image = sharp(srcPath);
  const meta = await image.metadata();
  const width = meta.width;
  const height = meta.height;

  const rawBuffer = await image.ensureAlpha().raw().toBuffer();
  const pixels = new Uint8Array(rawBuffer);
  const totalPixels = width * height;

  // Phase 1: Identify white-ish pixels
  const isWhite = new Uint8Array(totalPixels);
  for (let i = 0; i < totalPixels; i++) {
    const off = i * 4;
    if (pixels[off] >= BG_THRESHOLD && pixels[off+1] >= BG_THRESHOLD && pixels[off+2] >= BG_THRESHOLD) {
      isWhite[i] = 1;
    }
  }

  // Phase 2: Flood fill from edges — only edge-connected white = background
  const isBg = new Uint8Array(totalPixels);
  const stack = [];

  // Seed edges
  for (let x = 0; x < width; x++) {
    if (isWhite[x]) stack.push(x);
    const bot = (height - 1) * width + x;
    if (isWhite[bot]) stack.push(bot);
  }
  for (let y = 1; y < height - 1; y++) {
    const left = y * width;
    if (isWhite[left]) stack.push(left);
    const right = y * width + width - 1;
    if (isWhite[right]) stack.push(right);
  }

  while (stack.length > 0) {
    const idx = stack.pop();
    if (isBg[idx]) continue;
    if (!isWhite[idx]) continue;
    isBg[idx] = 1;

    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) stack.push(idx - 1);
    if (x < width - 1) stack.push(idx + 1);
    if (y > 0) stack.push(idx - width);
    if (y < height - 1) stack.push(idx + width);
  }

  // Phase 3: Compute distance to nearest background for feathering
  const alpha = new Uint8Array(totalPixels);
  for (let i = 0; i < totalPixels; i++) {
    if (isBg[i]) {
      alpha[i] = 0;
    } else {
      alpha[i] = 255;
    }
  }

  // Feather: soften edges near the boundary
  const FR = FEATHER_RADIUS;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (isBg[idx]) continue; // already transparent

      // Check if near background
      let minDist = FR + 1;
      let nearBg = false;
      for (let dy = -FR; dy <= FR && !nearBg; dy++) {
        for (let dx = -FR; dx <= FR; dx++) {
          const ny = y + dy, nx = x + dx;
          if (ny >= 0 && ny < height && nx >= 0 && nx < width) {
            if (isBg[ny * width + nx]) {
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist < minDist) {
                minDist = dist;
                nearBg = true;
              }
            }
          }
        }
      }
      if (nearBg && minDist <= FR) {
        alpha[idx] = Math.round((minDist / FR) * 255);
      }
    }
  }

  // Apply alpha channel
  for (let i = 0; i < totalPixels; i++) {
    pixels[i * 4 + 3] = alpha[i];
  }

  await sharp(Buffer.from(pixels.buffer), { raw: { width, height, channels: 4 } })
    .png({ compressionLevel: 6 })
    .toFile(outPath);

  const stats = require('fs').statSync(outPath);
  console.log(`  OK ${path.basename(outPath)} (${width}x${height}, ${(stats.size/1024).toFixed(0)}KB)`);
}

(async () => {
  console.log('Removing backgrounds from person images...');
  for (const { src, out } of subjects) {
    try {
      await removeBackground(path.join(ASSETS, src), path.join(ASSETS, out));
    } catch (err) {
      console.error(`  FAIL ${out}: ${err.message}`);
    }
  }
  console.log('All done!');
})();
