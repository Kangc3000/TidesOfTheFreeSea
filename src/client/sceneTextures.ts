import * as THREE from 'three';

export interface SceneTexturePack {
  woodPlankMap: THREE.CanvasTexture;
  woodPlankBump: THREE.CanvasTexture;
  ironPlateMap: THREE.CanvasTexture;
  ironPlateBump: THREE.CanvasTexture;
  junkSailMap: THREE.CanvasTexture;
  canvasSailMap: THREE.CanvasTexture;
  shoreFoamMap: THREE.CanvasTexture;
  softGlowMap: THREE.CanvasTexture;
  softPuffMap: THREE.CanvasTexture;
  dispose: () => void;
}

const TEX_SIZE = 512;
const S = TEX_SIZE / 256;
const TWO_PI = Math.PI * 2;

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function createCanvas(size = TEX_SIZE): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D context for procedural scene texture');
  }
  return { canvas, ctx };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  wrapMode: THREE.Wrapping = THREE.RepeatWrapping
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrapMode;
  tex.wrapT = wrapMode;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws a callback wrapped across tile boundaries so strokes/shapes tile seamlessly.
 */
function drawWrapped(
  x: number,
  y: number,
  margin: number,
  drawAt: (wx: number, wy: number) => void
): void {
  const xs = [x];
  if (x < margin) xs.push(x + TEX_SIZE);
  if (x > TEX_SIZE - margin) xs.push(x - TEX_SIZE);

  const ys = [y];
  if (y < margin) ys.push(y + TEX_SIZE);
  if (y > TEX_SIZE - margin) ys.push(y - TEX_SIZE);

  for (const wx of xs) {
    for (const wy of ys) {
      drawAt(wx, wy);
    }
  }
}

/**
 * 1. Weathered teak hull planks (color + matching grayscale bump map).
 */
function buildWoodPlankTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const { canvas: colorCanvas, ctx: cCtx } = createCanvas();
  const { canvas: bumpCanvas, ctx: bCtx } = createCanvas();

  const plankCount = 8;
  const plankH = TEX_SIZE / plankCount; // 32px
  const plankPalette = [
    '#c99964',
    '#bd8d59',
    '#d4a672',
    '#c2925e',
    '#d8aa76',
    '#b88856',
    '#cea06b',
    '#c0905b',
  ];

  const rng = createRng(104729);
  const rowPhases = Array.from({ length: plankCount }, () => rng() * TWO_PI);
  const rowFreqs = Array.from({ length: plankCount }, () => 2 + Math.floor(rng() * 3));
  const rowOffsets = Array.from({ length: plankCount }, () => (rng() - 0.5) * 6);

  // Staggered vertical butt-joints (2 per plank row, offset across rows)
  const buttJoints: { row: number; x: number }[] = [];
  for (let r = 0; r < plankCount; r++) {
    const baseOffset = ((r * 97 * S) % TEX_SIZE) + (rng() - 0.5) * 14 * S;
    const x1 = ((baseOffset % TEX_SIZE) + TEX_SIZE) % TEX_SIZE;
    const x2 = (x1 + TEX_SIZE * 0.5 + (rng() - 0.5) * 20 * S + TEX_SIZE) % TEX_SIZE;
    buttJoints.push({ row: r, x: x1 }, { row: r, x: x2 });
  }

  const cImg = cCtx.createImageData(TEX_SIZE, TEX_SIZE);
  const bImg = bCtx.createImageData(TEX_SIZE, TEX_SIZE);
  const cData = cImg.data;
  const bData = bImg.data;

  const plankRgb = plankPalette.map(hexToRgb);

  const endWeatherDist = 14 * S;

  for (let y = 0; y < TEX_SIZE; y++) {
    const row = Math.floor(y / plankH);
    const localY = y - row * plankH;
    const localYRef = localY / S;
    const vNorm = localY / plankH; // 0..1 within plank
    // Subtle convex plank crown so plank edges bevel slightly toward caulked seams
    const crown = Math.sin(vNorm * Math.PI);
    const base = plankRgb[row];
    const phase = rowPhases[row];
    const freq = rowFreqs[row];
    const offset = rowOffsets[row];

    for (let x = 0; x < TEX_SIZE; x++) {
      const u = x / TEX_SIZE;
      // Seamless horizontal wood grain using integer harmonics in u
      const wave =
        Math.sin(TWO_PI * (u * freq) + phase + vNorm * 1.4) * 1.9 +
        Math.cos(TWO_PI * (u * (freq + 2)) - phase * 0.7) * 0.9;
      const grainCoord = localYRef * 0.95 + wave + offset;
      const fineGrain =
        Math.sin(grainCoord * 1.55 + Math.sin(TWO_PI * u * 3 + phase) * 1.1) * 0.55 +
        Math.sin(grainCoord * 3.8 + TWO_PI * u * 5) * 0.28 +
        Math.cos(TWO_PI * u * 11 + localYRef * 0.6) * 0.17;

      // Fine deterministic fiber speckle (periodic in x via sin/cos)
      const fiber = Math.sin(TWO_PI * (u * 29 + vNorm * 3.7) + row * 2.1) * 0.35;

      // Subtle board-end darkening near butt-joints
      let endWeather = 0;
      for (const j of buttJoints) {
        if (j.row !== row) continue;
        let dx = Math.abs(x - j.x);
        if (dx > TEX_SIZE * 0.5) dx = TEX_SIZE - dx;
        if (dx < endWeatherDist) {
          endWeather -= (1 - dx / endWeatherDist) * 10;
        }
      }

      const toneDelta = fineGrain * 13 + fiber * 5 + (crown - 0.55) * 11 + endWeather;
      const idx = (y * TEX_SIZE + x) * 4;

      cData[idx] = clampByte(base[0] + toneDelta * 1.02);
      cData[idx + 1] = clampByte(base[1] + toneDelta * 0.86);
      cData[idx + 2] = clampByte(base[2] + toneDelta * 0.68);
      cData[idx + 3] = 255;

      const bumpVal = clampByte(142 + crown * 34 + fineGrain * 18 + fiber * 7);
      bData[idx] = bumpVal;
      bData[idx + 1] = bumpVal;
      bData[idx + 2] = bumpVal;
      bData[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  // Subtle fine horizontal grain streaks for extra crispness at close camera distances
  for (let r = 0; r < plankCount; r++) {
    const yBase = r * plankH;
    for (let s = 0; s < 7; s++) {
      const sy = yBase + 3 * S + rng() * (plankH - 6 * S);
      const sx = rng() * TEX_SIZE;
      const len = (24 + rng() * 58) * S;
      const isLight = rng() > 0.55;
      const colorAlpha = 0.08 + rng() * 0.1;
      const colorStr = isLight
        ? `rgba(236, 200, 152, ${colorAlpha})`
        : `rgba(110, 68, 32, ${colorAlpha})`;
      const bumpStr = isLight ? 'rgba(205, 205, 205, 0.18)' : 'rgba(95, 95, 95, 0.2)';

      const dy = (rng() - 0.5) * 1.4 * S;
      for (const ox of [0, -TEX_SIZE, TEX_SIZE]) {
        if (sx + ox > TEX_SIZE || sx + len + ox < 0) continue;
        cCtx.strokeStyle = colorStr;
        cCtx.lineWidth = 0.9 * S;
        cCtx.beginPath();
        cCtx.moveTo(sx + ox, sy);
        cCtx.lineTo(sx + len + ox, sy + dy);
        cCtx.stroke();

        bCtx.strokeStyle = bumpStr;
        bCtx.lineWidth = 0.9 * S;
        bCtx.beginPath();
        bCtx.moveTo(sx + ox, sy);
        bCtx.lineTo(sx + len + ox, sy + dy);
        bCtx.stroke();
      }
    }
  }

  // Dark caulked horizontal plank seams & subtle upper edge bevel highlight
  for (let r = 0; r < plankCount; r++) {
    const ySeam = r * plankH;
    // Lower edge highlight on plank above seam
    const yAbove = (ySeam - 1.5 * S + TEX_SIZE) % TEX_SIZE;
    cCtx.fillStyle = 'rgba(72, 46, 22, 0.35)';
    cCtx.fillRect(0, yAbove, TEX_SIZE, 1.2 * S);
    // Upper bevel catchlight on plank below seam
    cCtx.fillStyle = 'rgba(235, 198, 152, 0.22)';
    cCtx.fillRect(0, ySeam + 1.5 * S, TEX_SIZE, 1.1 * S);

    // Caulked seam line (wrapped at y=0 / y=TEX_SIZE)
    for (const oy of [ySeam, ySeam === 0 ? TEX_SIZE : -999]) {
      if (oy < -10) continue;
      cCtx.fillStyle = '#3d2513';
      cCtx.fillRect(0, oy - 1 * S, TEX_SIZE, 2 * S);

      bCtx.fillStyle = 'rgb(28, 28, 28)';
      bCtx.fillRect(0, oy - 1 * S, TEX_SIZE, 2 * S);
      bCtx.fillStyle = 'rgb(186, 186, 186)';
      bCtx.fillRect(0, (oy + 1.5 * S) % TEX_SIZE, TEX_SIZE, 1 * S);
    }
  }

  // Vertical plank butt-joints & paired iron treenail/nail dots
  for (const j of buttJoints) {
    const yTop = j.row * plankH;
    drawWrapped(j.x, yTop + plankH * 0.5, 14 * S, (wx) => {
      // Butt-joint caulk seam
      cCtx.fillStyle = '#3b2412';
      cCtx.fillRect(wx - 0.8 * S, yTop + 1 * S, 1.6 * S, plankH - 2 * S);
      bCtx.fillStyle = 'rgb(36, 36, 36)';
      bCtx.fillRect(wx - 0.9 * S, yTop + 1 * S, 1.8 * S, plankH - 2 * S);

      // Two pairs of treenails flanking the butt-joint
      const nailOffsets: [number, number][] = [
        [-5.5 * S, yTop + 8.5 * S],
        [-5.5 * S, yTop + plankH - 8.5 * S],
        [5.5 * S, yTop + 8.5 * S],
        [5.5 * S, yTop + plankH - 8.5 * S],
      ];
      for (const [dx, ny] of nailOffsets) {
        const nx = wx + dx;
        // Subtle dark iron/wood halo
        cCtx.fillStyle = 'rgba(56, 35, 18, 0.45)';
        cCtx.beginPath();
        cCtx.arc(nx, ny, 2.1 * S, 0, TWO_PI);
        cCtx.fill();

        // Iron treenail head
        cCtx.fillStyle = '#3a342f';
        cCtx.beginPath();
        cCtx.arc(nx, ny, 1.45 * S, 0, TWO_PI);
        cCtx.fill();

        // Tiny weathered glint on upper-left of nail
        cCtx.fillStyle = 'rgba(145, 134, 122, 0.55)';
        cCtx.beginPath();
        cCtx.arc(nx - 0.4 * S, ny - 0.4 * S, 0.55 * S, 0, TWO_PI);
        cCtx.fill();

        // Recessed nail pit in bump map
        bCtx.fillStyle = 'rgb(52, 52, 52)';
        bCtx.beginPath();
        bCtx.arc(nx, ny, 1.7 * S, 0, TWO_PI);
        bCtx.fill();
      }
    });
  }

  // Mid-plank frame treenail pairs so long runs also have authentic hull fastening
  for (let r = 0; r < plankCount; r++) {
    const yTop = r * plankH;
    const midX = ((r * 97 * S + 64 * S) % TEX_SIZE + TEX_SIZE) % TEX_SIZE;
    for (const ny of [yTop + 9 * S, yTop + plankH - 9 * S]) {
      drawWrapped(midX, ny, 6 * S, (wx, wy) => {
        cCtx.fillStyle = '#403832';
        cCtx.beginPath();
        cCtx.arc(wx, wy, 1.3 * S, 0, TWO_PI);
        cCtx.fill();

        bCtx.fillStyle = 'rgb(58, 58, 58)';
        bCtx.beginPath();
        bCtx.arc(wx, wy, 1.5 * S, 0, TWO_PI);
        bCtx.fill();
      });
    }
  }

  return {
    map: finalizeTexture(colorCanvas, true, anisotropy),
    bump: finalizeTexture(bumpCanvas, false, anisotropy),
  };
}

/**
 * 2. Riveted dark-steel / bronze-trimmed ironclad armor plates (4x4 beveled grid + bump).
 */
function buildIronPlateTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const { canvas: colorCanvas, ctx: cCtx } = createCanvas();
  const { canvas: bumpCanvas, ctx: bCtx } = createCanvas();

  const grid = 4;
  const cell = TEX_SIZE / grid; // 64px
  const rng = createRng(44921);

  // Neutral dark base underneath plate seams
  cCtx.fillStyle = '#23282e';
  cCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  bCtx.fillStyle = 'rgb(26, 26, 26)';
  bCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  for (let row = 0; row < grid; row++) {
    for (let col = 0; col < grid; col++) {
      const x = col * cell;
      const y = row * cell;
      const inset = 1.5 * S;
      const px = x + inset;
      const py = y + inset;
      const pw = cell - inset * 2;
      const ph = cell - inset * 2;

      // Per-plate slight metallic tone variation
      const toneShift = Math.round((rng() - 0.5) * 14);
      const hi = clampByte(152 + toneShift);
      const mid = clampByte(120 + toneShift);
      const lo = clampByte(90 + toneShift);

      // Brushed steel plate gradient
      const steelGrad = cCtx.createLinearGradient(px, py, px + pw, py + ph);
      steelGrad.addColorStop(0, `rgb(${hi}, ${hi + 6}, ${hi + 14})`);
      steelGrad.addColorStop(0.45, `rgb(${mid}, ${mid + 6}, ${mid + 12})`);
      steelGrad.addColorStop(1, `rgb(${lo}, ${lo + 5}, ${lo + 11})`);
      cCtx.fillStyle = steelGrad;
      cCtx.fillRect(px, py, pw, ph);

      // Bump map plate face (slightly higher upper-left to lower-right overlap feel)
      const bumpGrad = bCtx.createLinearGradient(px, py, px + pw, py + ph);
      bumpGrad.addColorStop(0, 'rgb(166, 166, 166)');
      bumpGrad.addColorStop(0.5, 'rgb(148, 148, 148)');
      bumpGrad.addColorStop(1, 'rgb(134, 134, 134)');
      bCtx.fillStyle = bumpGrad;
      bCtx.fillRect(px, py, pw, ph);

      // Subtle horizontal brushed-steel micro-scratches within plate
      for (let s = 0; s < 14; s++) {
        const sx = px + 3 * S + rng() * (pw - 18 * S);
        const sy = py + 4 * S + rng() * (ph - 8 * S);
        const slen = (8 + rng() * 18) * S;
        const bright = rng() > 0.45;
        cCtx.strokeStyle = bright ? 'rgba(215, 226, 238, 0.12)' : 'rgba(35, 42, 50, 0.16)';
        cCtx.lineWidth = 0.8 * S;
        cCtx.beginPath();
        cCtx.moveTo(sx, sy);
        cCtx.lineTo(Math.min(px + pw - 3 * S, sx + slen), sy);
        cCtx.stroke();

        bCtx.strokeStyle = bright ? 'rgba(182, 182, 182, 0.18)' : 'rgba(112, 112, 112, 0.18)';
        bCtx.lineWidth = 0.8 * S;
        bCtx.beginPath();
        bCtx.moveTo(sx, sy);
        bCtx.lineTo(Math.min(px + pw - 3 * S, sx + slen), sy);
        bCtx.stroke();
      }

      // Bronze-trimmed outer frame inset & beveled steel edges
      cCtx.strokeStyle = 'rgba(176, 138, 76, 0.72)';
      cCtx.lineWidth = 1.4 * S;
      cCtx.strokeRect(px + 1.2 * S, py + 1.2 * S, pw - 2.4 * S, ph - 2.4 * S);

      // Crisp top/left specular chamfer highlight
      cCtx.strokeStyle = 'rgba(220, 228, 238, 0.65)';
      cCtx.lineWidth = 1.2 * S;
      cCtx.beginPath();
      cCtx.moveTo(px + 2.5 * S, py + ph - 2.5 * S);
      cCtx.lineTo(px + 2.5 * S, py + 2.5 * S);
      cCtx.lineTo(px + pw - 2.5 * S, py + 2.5 * S);
      cCtx.stroke();

      // Bottom/right shadow bevel
      cCtx.strokeStyle = 'rgba(28, 33, 38, 0.75)';
      cCtx.lineWidth = 1.5 * S;
      cCtx.beginPath();
      cCtx.moveTo(px + pw - 2 * S, py + 2.5 * S);
      cCtx.lineTo(px + pw - 2 * S, py + ph - 2 * S);
      cCtx.lineTo(px + 2.5 * S, py + ph - 2 * S);
      cCtx.stroke();

      // Matching bump chamfer bevel
      bCtx.strokeStyle = 'rgb(198, 198, 198)';
      bCtx.lineWidth = 2 * S;
      bCtx.beginPath();
      bCtx.moveTo(px + 2 * S, py + ph - 2 * S);
      bCtx.lineTo(px + 2 * S, py + 2 * S);
      bCtx.lineTo(px + pw - 2 * S, py + 2 * S);
      bCtx.stroke();

      bCtx.strokeStyle = 'rgb(96, 96, 96)';
      bCtx.lineWidth = 2 * S;
      bCtx.beginPath();
      bCtx.moveTo(px + pw - 1.5 * S, py + 2 * S);
      bCtx.lineTo(px + pw - 1.5 * S, py + ph - 1.5 * S);
      bCtx.lineTo(px + 2 * S, py + ph - 1.5 * S);
      bCtx.stroke();

      // Corner rivet studs (bronze-capped steel rivets)
      const rivetInset = 7.5 * S;
      const rivetCoords: [number, number][] = [
        [px + rivetInset, py + rivetInset],
        [px + pw - rivetInset, py + rivetInset],
        [px + rivetInset, py + ph - rivetInset],
        [px + pw - rivetInset, py + ph - rivetInset],
      ];

      for (const [rx, ry] of rivetCoords) {
        // Recessed shadow collar
        cCtx.fillStyle = 'rgba(22, 26, 30, 0.72)';
        cCtx.beginPath();
        cCtx.arc(rx + 0.5 * S, ry + 0.6 * S, 3.3 * S, 0, TWO_PI);
        cCtx.fill();

        // Domed bronze/steel rivet head
        const rGrad = cCtx.createRadialGradient(
          rx - 0.9 * S,
          ry - 0.9 * S,
          0.4 * S,
          rx,
          ry,
          2.8 * S
        );
        rGrad.addColorStop(0, '#f0d8a8');
        rGrad.addColorStop(0.5, '#b89252');
        rGrad.addColorStop(1, '#584426');
        cCtx.fillStyle = rGrad;
        cCtx.beginPath();
        cCtx.arc(rx, ry, 2.7 * S, 0, TWO_PI);
        cCtx.fill();

        // Bump map raised hemispherical rivet
        bCtx.fillStyle = 'rgb(92, 92, 92)';
        bCtx.beginPath();
        bCtx.arc(rx, ry, 3.4 * S, 0, TWO_PI);
        bCtx.fill();

        const bRivetGrad = bCtx.createRadialGradient(
          rx - 0.5 * S,
          ry - 0.5 * S,
          0.3 * S,
          rx,
          ry,
          2.8 * S
        );
        bRivetGrad.addColorStop(0, 'rgb(252, 252, 252)');
        bRivetGrad.addColorStop(0.65, 'rgb(214, 214, 214)');
        bRivetGrad.addColorStop(1, 'rgb(142, 142, 142)');
        bCtx.fillStyle = bRivetGrad;
        bCtx.beginPath();
        bCtx.arc(rx, ry, 2.75 * S, 0, TWO_PI);
        bCtx.fill();
      }
    }
  }

  return {
    map: finalizeTexture(colorCanvas, true, anisotropy),
    bump: finalizeTexture(bumpCanvas, false, anisotropy),
  };
}

/**
 * 3. Authentic Eastern ribbed bamboo-batten junk sailcloth.
 */
function buildJunkSailTexture(anisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas();
  const baseRgb = hexToRgb('#f5ebd2');
  const img = ctx.createImageData(TEX_SIZE, TEX_SIZE);
  const data = img.data;

  const battenCount = 6;
  const battenSpacing = TEX_SIZE / battenCount;
  const panelCount = 4;
  const panelWidth = TEX_SIZE / panelCount; // 64px

  for (let y = 0; y < TEX_SIZE; y++) {
    const v = y / TEX_SIZE;
    // Slight cloth belly shading between horizontal bamboo battens
    const battenPhase = ((y % battenSpacing) / battenSpacing) * Math.PI;
    const bellyShade = (Math.sin(battenPhase) - 0.5) * 6;

    for (let x = 0; x < TEX_SIZE; x++) {
      const u = x / TEX_SIZE;
      // Seamless linen crosshatch warp/weft grain
      const warp = Math.sin(TWO_PI * u * 64) * 3.2;
      const weft = Math.sin(TWO_PI * v * 64) * 3.2;
      const slub =
        Math.sin(TWO_PI * (u * 7 + v * 5) + 0.8) * 3.5 +
        Math.cos(TWO_PI * (u * 13 - v * 9)) * 2.2;
      const delta = warp + weft + slub + bellyShade;

      const idx = (y * TEX_SIZE + x) * 4;
      data[idx] = clampByte(baseRgb[0] + delta);
      data[idx + 1] = clampByte(baseRgb[1] + delta * 0.96);
      data[idx + 2] = clampByte(baseRgb[2] + delta * 0.88);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle weathered edge shading
  const edgeSpan = 22 * S;
  const edgeTop = ctx.createLinearGradient(0, 0, 0, edgeSpan);
  edgeTop.addColorStop(0, 'rgba(130, 102, 64, 0.16)');
  edgeTop.addColorStop(1, 'rgba(130, 102, 64, 0)');
  ctx.fillStyle = edgeTop;
  ctx.fillRect(0, 0, TEX_SIZE, edgeSpan);

  const edgeBot = ctx.createLinearGradient(0, TEX_SIZE - edgeSpan, 0, TEX_SIZE);
  edgeBot.addColorStop(0, 'rgba(130, 102, 64, 0)');
  edgeBot.addColorStop(1, 'rgba(130, 102, 64, 0.16)');
  ctx.fillStyle = edgeBot;
  ctx.fillRect(0, TEX_SIZE - edgeSpan, TEX_SIZE, edgeSpan);

  // Vertical stitched cloth panel seams (4 panels, wraps at x=0 / x=TEX_SIZE)
  for (let p = 0; p < panelCount; p++) {
    const sx = p * panelWidth;
    for (const wx of sx === 0 ? [0, TEX_SIZE] : [sx]) {
      // Overlap shadow & fold
      ctx.fillStyle = 'rgba(136, 106, 66, 0.18)';
      ctx.fillRect(wx - 2.5 * S, 0, 5 * S, TEX_SIZE);
      ctx.fillStyle = 'rgba(255, 250, 238, 0.25)';
      ctx.fillRect(wx + 0.5 * S, 0, 1.4 * S, TEX_SIZE);

      // Twin rows of fine seam stitches
      ctx.strokeStyle = 'rgba(116, 86, 48, 0.48)';
      ctx.lineWidth = 0.9 * S;
      ctx.setLineDash([3 * S, 3 * S]);
      ctx.beginPath();
      ctx.moveTo(wx - 1.4 * S, 0);
      ctx.lineTo(wx - 1.4 * S, TEX_SIZE);
      ctx.moveTo(wx + 1.4 * S, 0);
      ctx.lineTo(wx + 1.4 * S, TEX_SIZE);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // 6 crisp horizontal bamboo batten ribs with node rings & lashing ties
  for (let b = 0; b < battenCount; b++) {
    const by = (b + 0.5) * battenSpacing;
    const ribHalf = 3.1 * S;

    // Contact shadow cast onto sailcloth below the bamboo batten
    const shadowGrad = ctx.createLinearGradient(0, by + ribHalf, 0, by + ribHalf + 6 * S);
    shadowGrad.addColorStop(0, 'rgba(84, 58, 28, 0.28)');
    shadowGrad.addColorStop(1, 'rgba(84, 58, 28, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(0, by + ribHalf, TEX_SIZE, 6 * S);

    // Cylindrical bamboo rib gradient
    const bambooGrad = ctx.createLinearGradient(0, by - ribHalf, 0, by + ribHalf);
    bambooGrad.addColorStop(0, '#c89e5a');
    bambooGrad.addColorStop(0.35, '#b68945');
    bambooGrad.addColorStop(0.75, '#8a5f28');
    bambooGrad.addColorStop(1, '#614019');
    ctx.fillStyle = bambooGrad;
    ctx.fillRect(0, by - ribHalf, TEX_SIZE, ribHalf * 2);

    // Crisp bamboo top edge catchlight
    ctx.fillStyle = 'rgba(248, 226, 178, 0.55)';
    ctx.fillRect(0, by - ribHalf, TEX_SIZE, 1 * S);

    // Bamboo node rings staggered per batten
    for (let n = 0; n < 4; n++) {
      const nx = ((n * 64 * S + b * 29 * S + 18 * S) % TEX_SIZE + TEX_SIZE) % TEX_SIZE;
      drawWrapped(nx, by, 4 * S, (wx, wy) => {
        ctx.fillStyle = '#573915';
        ctx.fillRect(wx - 0.8 * S, wy - ribHalf, 1.6 * S, ribHalf * 2);
        ctx.fillStyle = 'rgba(232, 198, 138, 0.55)';
        ctx.fillRect(wx + 0.8 * S, wy - ribHalf, 1 * S, ribHalf * 2);
      });
    }

    // Crossed hemp lashing ties binding bamboo battens at each panel seam
    for (let p = 0; p < panelCount; p++) {
      const lx = p * panelWidth;
      drawWrapped(lx, by, 8 * S, (wx, wy) => {
        ctx.strokeStyle = '#3f2a14';
        ctx.lineWidth = 1.4 * S;
        ctx.beginPath();
        ctx.moveTo(wx - 3.2 * S, wy - ribHalf - 1.2 * S);
        ctx.lineTo(wx + 3.2 * S, wy + ribHalf + 1.2 * S);
        ctx.moveTo(wx + 3.2 * S, wy - ribHalf - 1.2 * S);
        ctx.lineTo(wx - 3.2 * S, wy + ribHalf + 1.2 * S);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(186, 146, 92, 0.55)';
        ctx.lineWidth = 0.7 * S;
        ctx.beginPath();
        ctx.moveTo(wx - 2.6 * S, wy - ribHalf - 0.8 * S);
        ctx.lineTo(wx + 2.6 * S, wy + ribHalf + 0.8 * S);
        ctx.stroke();
      });
    }
  }

  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * 4. Classic stitched maritime canvas sailcloth.
 */
function buildCanvasSailTexture(anisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas();
  const baseRgb = hexToRgb('#f7f2e4');
  const img = ctx.createImageData(TEX_SIZE, TEX_SIZE);
  const data = img.data;

  for (let y = 0; y < TEX_SIZE; y++) {
    const v = y / TEX_SIZE;
    for (let x = 0; x < TEX_SIZE; x++) {
      const u = x / TEX_SIZE;
      // Fine warp/weft canvas linen weave
      const warp = Math.sin(TWO_PI * u * 72) * 3.0;
      const weft = Math.sin(TWO_PI * v * 72) * 3.0;
      const weaveCheck = Math.sin(TWO_PI * (u * 36 + v * 36)) * 1.4;
      const organic =
        Math.sin(TWO_PI * (u * 5 + v * 3) + 1.2) * 2.8 +
        Math.cos(TWO_PI * (u * 11 - v * 7)) * 1.9;
      const delta = warp + weft + weaveCheck + organic;

      const idx = (y * TEX_SIZE + x) * 4;
      data[idx] = clampByte(baseRgb[0] + delta);
      data[idx + 1] = clampByte(baseRgb[1] + delta * 0.98);
      data[idx + 2] = clampByte(baseRgb[2] + delta * 0.92);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Vertical cloth panel seams (4 equal seamless panels)
  const panels = 4;
  const panelW = TEX_SIZE / panels;
  for (let p = 0; p < panels; p++) {
    const sx = p * panelW;
    for (const wx of sx === 0 ? [0, TEX_SIZE] : [sx]) {
      // Stitched overlap band
      ctx.fillStyle = 'rgba(168, 148, 114, 0.16)';
      ctx.fillRect(wx - 2.5 * S, 0, 5 * S, TEX_SIZE);
      ctx.fillStyle = 'rgba(255, 253, 246, 0.35)';
      ctx.fillRect(wx + 0.6 * S, 0, 1.4 * S, TEX_SIZE);

      // Fine double stitch lines
      ctx.strokeStyle = 'rgba(138, 118, 84, 0.42)';
      ctx.lineWidth = 0.85 * S;
      ctx.setLineDash([2.5 * S, 2.5 * S]);
      ctx.beginPath();
      ctx.moveTo(wx - 1.5 * S, 0);
      ctx.lineTo(wx - 1.5 * S, TEX_SIZE);
      ctx.moveTo(wx + 1.5 * S, 0);
      ctx.lineTo(wx + 1.5 * S, TEX_SIZE);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Horizontal reef-band reinforcement strips
  for (const ry of [TEX_SIZE * 0.33, TEX_SIZE * 0.68]) {
    ctx.fillStyle = 'rgba(168, 148, 114, 0.11)';
    ctx.fillRect(0, ry - 2.5 * S, TEX_SIZE, 5 * S);
    ctx.strokeStyle = 'rgba(132, 112, 80, 0.3)';
    ctx.lineWidth = 0.8 * S;
    ctx.setLineDash([3 * S, 4 * S]);
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(TEX_SIZE, ry);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small reefing eyelet knots per panel center
    for (let p = 0; p < panels; p++) {
      const ex = (p + 0.5) * panelW;
      ctx.fillStyle = 'rgba(128, 106, 74, 0.42)';
      ctx.beginPath();
      ctx.arc(ex, ry, 1.4 * S, 0, TWO_PI);
      ctx.fill();
    }
  }

  // Subtle wind-weathered salt/sun edge shading around perimeter
  const borderWidth = 28 * S;
  const topGrad = ctx.createLinearGradient(0, 0, 0, borderWidth);
  topGrad.addColorStop(0, 'rgba(156, 134, 98, 0.18)');
  topGrad.addColorStop(1, 'rgba(156, 134, 98, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, TEX_SIZE, borderWidth);

  const botGrad = ctx.createLinearGradient(0, TEX_SIZE - borderWidth, 0, TEX_SIZE);
  botGrad.addColorStop(0, 'rgba(156, 134, 98, 0)');
  botGrad.addColorStop(1, 'rgba(156, 134, 98, 0.2)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, TEX_SIZE - borderWidth, TEX_SIZE, borderWidth);

  const leftGrad = ctx.createLinearGradient(0, 0, borderWidth * 0.75, 0);
  leftGrad.addColorStop(0, 'rgba(156, 134, 98, 0.14)');
  leftGrad.addColorStop(1, 'rgba(156, 134, 98, 0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, borderWidth * 0.75, TEX_SIZE);

  const rightGrad = ctx.createLinearGradient(TEX_SIZE - borderWidth * 0.75, 0, TEX_SIZE, 0);
  rightGrad.addColorStop(0, 'rgba(156, 134, 98, 0)');
  rightGrad.addColorStop(1, 'rgba(156, 134, 98, 0.14)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(TEX_SIZE - borderWidth * 0.75, 0, borderWidth * 0.75, TEX_SIZE);

  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * 5. Seamless lacy white sea-foam surf texture on transparent background.
 */
function buildShoreFoamTexture(anisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas();
  ctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
  const rng = createRng(88217);

  // Layer 1: Undulating pale-aqua & translucent white surf ribbons (periodic in u & v)
  const ribbonCenters = [0.18, 0.48, 0.78];
  for (let r = 0; r < ribbonCenters.length; r++) {
    const baseY = ribbonCenters[r] * TEX_SIZE;
    const amp1 = (8 + r * 2.5) * S;
    const amp2 = 4.5 * S;
    const phase = r * 2.1;

    for (const widthScale of [1, 0.55]) {
      const bandThickness = (18 + r * 3) * widthScale * S;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle =
        widthScale === 1 ? 'rgba(204, 244, 252, 0.24)' : 'rgba(244, 253, 255, 0.36)';
      ctx.lineWidth = bandThickness;

      for (const oy of [-TEX_SIZE, 0, TEX_SIZE]) {
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const u = i / 96;
          const x = u * TEX_SIZE;
          const y =
            baseY +
            oy +
            Math.sin(TWO_PI * u * 2 + phase) * amp1 +
            Math.cos(TWO_PI * u * 3 - phase * 0.6) * amp2;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  }

  // Layer 2: Soft organic foam clouds clustered near surf ribbons (wrapped across edges)
  for (let i = 0; i < 85; i++) {
    const u = rng();
    const band = ribbonCenters[Math.floor(rng() * ribbonCenters.length)];
    const jitterY = (rng() - 0.5) * 0.24;
    const cx = u * TEX_SIZE;
    const cy = (((band + jitterY) % 1) + 1) % 1 * TEX_SIZE;
    const rad = (7 + rng() * 16) * S;
    const alpha = 0.16 + rng() * 0.28;
    const isAqua = rng() > 0.65;

    drawWrapped(cx, cy, rad + 2 * S, (wx, wy) => {
      const grad = ctx.createRadialGradient(wx, wy, 0, wx, wy, rad);
      grad.addColorStop(
        0,
        isAqua ? `rgba(225, 250, 255, ${alpha})` : `rgba(255, 255, 255, ${alpha})`
      );
      grad.addColorStop(
        0.55,
        isAqua ? `rgba(196, 240, 250, ${alpha * 0.55})` : `rgba(242, 252, 255, ${alpha * 0.5})`
      );
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(wx, wy, rad, 0, TWO_PI);
      ctx.fill();
    });
  }

  // Layer 3: Lacy webbed foam rings (hollowed translucent surf bubbles)
  for (let i = 0; i < 70; i++) {
    const u = rng();
    const band = ribbonCenters[Math.floor(rng() * ribbonCenters.length)];
    const cx = u * TEX_SIZE;
    const cy = (((band + (rng() - 0.5) * 0.34) % 1) + 1) % 1 * TEX_SIZE;
    const rad = (3.2 + rng() * 8.5) * S;
    const alpha = 0.25 + rng() * 0.42;
    const strokeColor =
      rng() > 0.3 ? `rgba(255, 255, 255, ${alpha})` : `rgba(208, 246, 255, ${alpha})`;
    const lineWidth = (0.8 + rng() * 1.1) * S;

    drawWrapped(cx, cy, rad + 3 * S, (wx, wy) => {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.arc(wx, wy, rad, 0, TWO_PI);
      ctx.stroke();
    });
  }

  // Layer 4: Crisp fine white sea-foam flecks & bright surf crest dots
  for (let i = 0; i < 160; i++) {
    const u = rng();
    const band = ribbonCenters[Math.floor(rng() * ribbonCenters.length)];
    const cx = u * TEX_SIZE;
    const cy = (((band + (rng() - 0.5) * 0.28) % 1) + 1) % 1 * TEX_SIZE;
    const rad = (1.1 + rng() * 2.8) * S;
    const alpha = 0.42 + rng() * 0.5;

    drawWrapped(cx, cy, rad + 2 * S, (wx, wy) => {
      const g = ctx.createRadialGradient(wx, wy, 0, wx, wy, rad);
      g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      g.addColorStop(0.65, `rgba(245, 253, 255, ${alpha * 0.7})`);
      g.addColorStop(1, 'rgba(245, 253, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(wx, wy, rad, 0, TWO_PI);
      ctx.fill();
    });
  }

  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * 6. 256x256 smooth radial candlelight / sun / moon halo glow texture.
 */
function buildSoftGlowTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 128 * S;
  const half = size * 0.5;
  const { canvas, ctx } = createCanvas(size);
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.3, 'rgba(255, 245, 215, 0.48)');
  grad.addColorStop(0.65, 'rgba(255, 220, 160, 0.12)');
  grad.addColorStop(1.0, 'rgba(255, 200, 120, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return finalizeTexture(canvas, true, anisotropy, THREE.ClampToEdgeWrapping);
}

/**
 * 7. 256x256 soft multi-lobed cloud / cannon-smoke / water-spray puff alpha mask.
 */
function buildSoftPuffTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 128 * S;
  const half = size * 0.5;
  const { canvas, ctx } = createCanvas(size);
  ctx.clearRect(0, 0, size, size);

  // Soft overlapping radial lobes near center, strictly bounded inside the 256x256 canvas
  const lobes: readonly [number, number, number, number][] = [
    [0, 0, 54, 0.72],
    [0, -17, 36, 0.46],
    [17, -10, 34, 0.42],
    [18, 12, 35, 0.4],
    [2, 18, 34, 0.42],
    [-16, 11, 35, 0.4],
    [-17, -11, 34, 0.44],
    [-7, -5, 24, 0.42],
    [8, -4, 22, 0.38],
    [0, 7, 24, 0.36],
  ];

  for (const [dx, dy, rad, peakAlpha] of lobes) {
    const cx = half + dx * S;
    const cy = half + dy * S;
    const scaledRad = rad * S;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, scaledRad);
    g.addColorStop(0.0, `rgba(255, 255, 255, ${peakAlpha})`);
    g.addColorStop(0.5, `rgba(255, 255, 255, ${(peakAlpha * 0.48).toFixed(3)})`);
    g.addColorStop(0.82, `rgba(255, 255, 255, ${(peakAlpha * 0.12).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, scaledRad, 0, TWO_PI);
    ctx.fill();
  }

  return finalizeTexture(canvas, true, anisotropy, THREE.ClampToEdgeWrapping);
}

export function createSceneTextures(maxAnisotropy = 4): SceneTexturePack {
  const anisotropy = Math.max(1, Math.min(maxAnisotropy, 16));

  const wood = buildWoodPlankTextures(anisotropy);
  const iron = buildIronPlateTextures(anisotropy);
  const junkSailMap = buildJunkSailTexture(anisotropy);
  const canvasSailMap = buildCanvasSailTexture(anisotropy);
  const shoreFoamMap = buildShoreFoamTexture(anisotropy);
  const softGlowMap = buildSoftGlowTexture(anisotropy);
  const softPuffMap = buildSoftPuffTexture(anisotropy);

  return {
    woodPlankMap: wood.map,
    woodPlankBump: wood.bump,
    ironPlateMap: iron.map,
    ironPlateBump: iron.bump,
    junkSailMap,
    canvasSailMap,
    shoreFoamMap,
    softGlowMap,
    softPuffMap,
    dispose: () => {
      wood.map.dispose();
      wood.bump.dispose();
      iron.map.dispose();
      iron.bump.dispose();
      junkSailMap.dispose();
      canvasSailMap.dispose();
      shoreFoamMap.dispose();
      softGlowMap.dispose();
      softPuffMap.dispose();
    },
  };
}
