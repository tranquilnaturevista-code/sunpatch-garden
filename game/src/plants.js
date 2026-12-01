// The plant art: every crop drawn from canvas shapes at each growth stage, so a bed
// reads at a glance — seed, sprout, growing, nearly ripe, ready to pick. No image files.
import { CROPS } from './config.js';

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, x, y0, y1, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.stroke();
}

function fruit(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function flowerHead(ctx, x, y, r, petal, center) {
  ctx.fillStyle = petal;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.5, r * 0.22, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw one plant of `cropId` at `stage` (0 seed … 4 ready), rooted at (cx, groundY).
 * `sway` is a small angle that makes leaves lean with the breeze.
 */
export function drawPlant(ctx, cropId, stage, cx, groundY, sway) {
  const crop = CROPS[cropId];
  const leafColor = crop.leaf;
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.rotate(sway * 0.02);
  if (stage === 0) {
    // A fresh seed: three little dots tucked in the soil.
    ctx.fillStyle = '#d9c9a3';
    ctx.beginPath();
    ctx.arc(-4, -2, 2, 0, Math.PI * 2);
    ctx.arc(0, -4, 2, 0, Math.PI * 2);
    ctx.arc(4, -2, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'carrot') {
    const h = 10 + stage * 5;
    leaf(ctx, -5, -2, h, -0.5, leafColor);
    leaf(ctx, 0, -3, h + 3, 0, '#57b368');
    leaf(ctx, 5, -2, h, 0.5, leafColor);
    if (stage >= 3) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.ellipse(-7, -3, 5, 4, 0.2, 0, Math.PI * 2);
      ctx.ellipse(7, -3, 5, 4, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 4) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.ellipse(0, -4, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'tomato') {
    const h = 12 + stage * 6;
    stem(ctx, 0, 0, -h, '#2f7d32', 3.5);
    leaf(ctx, -9, -h * 0.35, 15, -0.9, leafColor);
    leaf(ctx, 9, -h * 0.5, 15, 0.9, leafColor);
    leaf(ctx, -7, -h * 0.7, 14, -0.5, '#3c9a44');
    leaf(ctx, 7, -h * 0.75, 14, 0.5, '#3c9a44');
    leaf(ctx, 0, -h * 0.55, 13, 0, '#2f7d32');
    if (stage === 3) {
      fruit(ctx, -9, -h * 0.55, 4, '#7fae4c');
      fruit(ctx, 9, -h * 0.7, 4, '#7fae4c');
    }
    if (stage >= 4) {
      fruit(ctx, -10, -h * 0.5, 6.5, crop.color);
      fruit(ctx, 10, -h * 0.68, 6.5, crop.color);
      fruit(ctx, 0, -h * 0.9, 6, crop.color);
    }
  } else if (cropId === 'sunflower') {
    const h = 14 + stage * 9;
    stem(ctx, 0, 0, -h, '#3d7a2e', 3.5);
    leaf(ctx, -9, -h * 0.35, 12, -0.8, leafColor);
    leaf(ctx, 9, -h * 0.5, 12, 0.8, leafColor);
    if (stage === 3) {
      ctx.fillStyle = '#6a8f3c';
      ctx.beginPath();
      ctx.arc(0, -h - 4, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 4) flowerHead(ctx, 0, -h - 8, 13, crop.color, '#6b4423');
  } else if (cropId === 'pumpkin') {
    // A sprawling vine: leaves spread sideways, the fruit sits on the soil.
    ctx.strokeStyle = '#2e6b2a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-14, -8, -26, -4);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(14, -8, 26, -4);
    ctx.stroke();
    leaf(ctx, -20, -6, 15, -0.7, leafColor);
    leaf(ctx, 20, -6, 15, 0.7, leafColor);
    leaf(ctx, 0, -9, 15, 0, '#3c8a34');
    if (stage === 3) {
      ctx.fillStyle = '#7fae4c';
      ctx.beginPath();
      ctx.arc(0, -6, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 4) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.ellipse(0, -8, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d96f0e';
      ctx.lineWidth = 1.5;
      for (const off of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.ellipse(off, -8, 3, 10, 0, -0.6, 0.6);
        ctx.stroke();
      }
      ctx.strokeStyle = '#2e6b2a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(3, -24, 8, -24);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A small icon of the crop (used in the seed shop and the basket). */
export function drawCropIcon(ctx, cropId, x, y, size) {
  const s = size / 34;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (cropId === 'carrot') {
    ctx.fillStyle = '#ff7a2f';
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.lineTo(6, 2);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();
    leaf(ctx, 0, 2, 12, 0, '#3f9e4d');
    leaf(ctx, -4, 2, 10, -0.5, '#3f9e4d');
    leaf(ctx, 4, 2, 10, 0.5, '#3f9e4d');
  } else if (cropId === 'tomato') {
    fruit(ctx, 0, 6, 11, '#e8382a');
    leaf(ctx, 0, -4, 10, 0, '#2f7d32');
  } else if (cropId === 'sunflower') {
    flowerHead(ctx, 0, 0, 12, '#ffc21c', '#6b4423');
    stem(ctx, 0, 10, 17, '#3d7a2e', 3);
  } else if (cropId === 'pumpkin') {
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath();
    ctx.ellipse(0, 4, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2e6b2a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.quadraticCurveTo(3, -11, 8, -11);
    ctx.stroke();
  }
  ctx.restore();
}
