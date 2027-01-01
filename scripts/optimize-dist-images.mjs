import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

/**
 * Optimizes built images in-place (default: `dist/artworks`) without touching
 * full-resolution masters in `public/`.
 *
 * Size target rule: set `--min-width` / `--min-height` to ~3x the largest CSS
 * display container. Using `fit: 'outside'` with `withoutEnlargement: true`
 * preserves aspect ratio and never upscales smaller source images or crops.
 *
 * Usage:
 *   node scripts/optimize-dist-images.mjs [--dir dist/artworks] [--min-width 600] [--min-height 800] [--quality 82]
 */
function parsePositiveInt(value, flagName) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error(`Invalid value for ${flagName}: ${value}`);
  }
  return n;
}

function parseArgs(argv) {
  const opts = {
    dir: path.join('dist', 'artworks'),
    minWidth: 600,
    minHeight: 800,
    quality: 82,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--dir' && next !== undefined) {
      opts.dir = next;
      i += 1;
    } else if (arg === '--min-width' && next !== undefined) {
      opts.minWidth = parsePositiveInt(next, '--min-width');
      i += 1;
    } else if (arg === '--min-height' && next !== undefined) {
      opts.minHeight = parsePositiveInt(next, '--min-height');
      i += 1;
    } else if (arg === '--quality' && next !== undefined) {
      const q = parsePositiveInt(next, '--quality');
      if (q > 100) throw new Error(`Invalid value for --quality (1-100): ${next}`);
      opts.quality = q;
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node optimize-dist-images.mjs [--dir dist/artworks] [--min-width 600] [--min-height 800] [--quality 82]'
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }

  return opts;
}

async function collectImages(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectImages(fullPath)));
    } else if (entry.isFile() && /\.(jpe?g|png|webp)$/i.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files.sort();
}

async function main() {
  const { dir, minWidth, minHeight, quality } = parseArgs(process.argv.slice(2));
  const targetDir = path.resolve(process.cwd(), dir);

  let imageFiles;
  try {
    imageFiles = await collectImages(targetDir);
  } catch (err) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'ENOENT') {
      console.log(`[optimize-dist-images] ${dir} not found, skipping.`);
      return;
    }
    throw err;
  }

  let totalBefore = 0;
  let totalAfter = 0;
  let resizedCount = 0;
  let compressedCount = 0;

  for (const filePath of imageFiles) {
    const inputBuffer = await fs.readFile(filePath);
    const beforeBytes = inputBuffer.byteLength;
    totalBefore += beforeBytes;

    const meta = await sharp(inputBuffer).metadata();
    const srcW = meta.width ?? 0;
    const srcH = meta.height ?? 0;
    const needsResize = srcW > minWidth && srcH > minHeight;

    let pipeline = sharp(inputBuffer).rotate();
    if (needsResize) {
      pipeline = pipeline.resize({
        width: minWidth,
        height: minHeight,
        fit: 'outside',
        withoutEnlargement: true,
      });
    }

    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.jpg' || ext === '.jpeg') {
      pipeline = pipeline.jpeg({ quality, mozjpeg: true });
    } else if (ext === '.png') {
      pipeline = pipeline.png({ compressionLevel: 9 });
    } else if (ext === '.webp') {
      pipeline = pipeline.webp({ quality });
    }

    const outputBuffer = await pipeline.toBuffer();
    if (outputBuffer.byteLength < beforeBytes) {
      await fs.writeFile(filePath, outputBuffer);
      totalAfter += outputBuffer.byteLength;
      if (needsResize) resizedCount += 1;
      else compressedCount += 1;
    } else {
      totalAfter += beforeBytes;
    }
  }

  const beforeMB = (totalBefore / (1024 * 1024)).toFixed(1);
  const afterMB = (totalAfter / (1024 * 1024)).toFixed(1);
  const pct = totalBefore > 0 ? (((totalBefore - totalAfter) / totalBefore) * 100).toFixed(1) : '0.0';
  console.log(
    `[optimize-dist-images] ${imageFiles.length} images (${resizedCount} resized, ${compressedCount} recompressed): ${beforeMB} MB -> ${afterMB} MB (-${pct}%)`
  );
}

main().catch((err) => {
  console.error('[optimize-dist-images] failed:', err);
  process.exit(1);
});
