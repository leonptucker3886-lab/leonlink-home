// The showcase coat of arms for the cold open and the title page: a hand-painted
// black shield carrying a white stone castle, drawn so it can be spun about its
// vertical axis. Deliberately self-contained so the title can pose one hero
// crest without the whole knight rig in art.js.

const TAU = Math.PI * 2;

function outline(ctx, w, h) {
  ctx.beginPath();
  ctx.moveTo(-w, -h);
  ctx.lineTo(w, -h);
  ctx.lineTo(w * 0.94, h * 0.24);
  ctx.quadraticCurveTo(w * 0.86, h * 0.78, 0, h * 1.16);
  ctx.quadraticCurveTo(-w * 0.86, h * 0.78, -w * 0.94, h * 0.24);
  ctx.closePath();
}

/** A crenellated tower in white gouache, in paint units (u). */
function tower(ctx, x, y, w, h, u) {
  ctx.fillStyle = '#f1ebde';
  ctx.fillRect(x, y, w, h);
  // merlons
  const n = Math.max(2, Math.round(w / (4 * u)));
  const step = w / n;
  for (let i = 0; i < n; i++) {
    ctx.fillRect(x + i * step + step * 0.16, y - 3.2 * u, step * 0.68, 3.6 * u);
  }
}

/**
 * Draw the arms.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{x?:number,y?:number,r?:number,squash?:number,t?:number}} o
 *   squash is the cosine of the spin angle: 1 faces front, 0 is edge-on,
 *   negative is the back of the shield.
 */
export function drawCrest(ctx, o = {}) {
  const { x = 0, y = 0, r = 60, squash = 1, t = 0 } = o;
  const face = Math.max(0.04, Math.abs(squash));
  const h = r;
  const w = r * 0.8;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face, 1);

  // Ink rim, then the black field laid in uneven watercolor washes.
  ctx.fillStyle = '#1b171a';
  outline(ctx, w * 1.06, h * 1.05);
  ctx.fill();
  const field = ctx.createLinearGradient(-w, -h, w, h * 1.1);
  field.addColorStop(0, '#3a3438');
  field.addColorStop(0.32, '#252125');
  field.addColorStop(0.68, '#141215');
  field.addColorStop(1, '#282327');
  ctx.fillStyle = field;
  outline(ctx, w, h);
  ctx.fill();

  // soft pooled washes, feathered out so they read as pigment, not patches
  ctx.save();
  outline(ctx, w, h);
  ctx.clip();
  const blot = (bx, by, br, col, a) => {
    const rg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    rg.addColorStop(0, `rgba(${col},${a})`);
    rg.addColorStop(0.55, `rgba(${col},${a * 0.4})`);
    rg.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(bx - br, by - br, br * 2, br * 2);
  };
  blot(-w * 0.4, -h * 0.5, w * 1.0, '120,108,114', 0.34);
  blot(w * 0.45, h * 0.38, w * 1.05, '8,7,9', 0.5);
  blot(-w * 0.3, h * 0.4, w * 0.7, '150,140,146', 0.16);
  ctx.restore();

  // The castle, in white and warm grey gouache. Mirrored on the back half.
  if (face > 0.2) {
    ctx.save();
    if (squash < 0) ctx.scale(-1, 1);
    const u = h / 50;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // soft grey wash under the stone, so it sits in the black
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#8b8388';
    ctx.beginPath();
    ctx.ellipse(0, 21 * u, 27 * u, 7 * u, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    const ink = (a, lw) => {
      ctx.strokeStyle = `rgba(28,24,27,${a})`;
      ctx.lineWidth = lw * u;
    };

    // side towers, then the central keep in front
    tower(ctx, -27 * u, 2 * u, 16 * u, 25 * u, u);
    tower(ctx, 11 * u, 4 * u, 16 * u, 23 * u, u);
    tower(ctx, -10 * u, -14 * u, 20 * u, 41 * u, u);
    // cornice band on the keep
    ctx.fillStyle = '#e4ddcf';
    ctx.fillRect(-12 * u, -13 * u, 24 * u, 3.4 * u);

    // shade the right side of the stone
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = '#575056';
    ctx.fillRect(2 * u, -13 * u, 8 * u, 40 * u);
    ctx.fillRect(17 * u, 5 * u, 10 * u, 22 * u);
    ctx.fillRect(-17 * u, 3 * u, 6 * u, 24 * u);
    ctx.restore();

    // outlines
    ink(0.78, 1.4);
    ctx.strokeRect(-27 * u, 2 * u, 16 * u, 25 * u);
    ctx.strokeRect(11 * u, 4 * u, 16 * u, 23 * u);
    ctx.strokeRect(-10 * u, -14 * u, 20 * u, 41 * u);
    ctx.strokeRect(-12 * u, -13 * u, 24 * u, 3.4 * u);

    // stone-block lines
    ink(0.3, 0.8);
    for (let yy = 9 * u; yy < 26 * u; yy += 5 * u) {
      ctx.beginPath();
      ctx.moveTo(-10 * u, yy);
      ctx.lineTo(10 * u, yy);
      ctx.stroke();
    }
    for (let yy = -4 * u; yy < -1 * u; yy += 5 * u) {
      ctx.beginPath();
      ctx.moveTo(-10 * u, yy);
      ctx.lineTo(10 * u, yy);
      ctx.stroke();
    }
    for (let yy = 8 * u; yy < 27 * u; yy += 6 * u) {
      ctx.beginPath();
      ctx.moveTo(-27 * u, yy);
      ctx.lineTo(-11 * u, yy);
      ctx.moveTo(11 * u, yy);
      ctx.lineTo(27 * u, yy);
      ctx.stroke();
    }
    // vertical joints, staggered
    for (let yy = 4 * u; yy < 26 * u; yy += 10 * u) {
      ctx.beginPath();
      ctx.moveTo(-4 * u, yy);
      ctx.lineTo(-4 * u, yy + 5 * u);
      ctx.moveTo(5 * u, yy + 5 * u);
      ctx.lineTo(5 * u, yy + 10 * u);
      ctx.moveTo(-21 * u, yy + 1 * u);
      ctx.lineTo(-21 * u, yy + 6 * u);
      ctx.moveTo(18 * u, yy + 3 * u);
      ctx.lineTo(18 * u, yy + 8 * u);
      ctx.stroke();
    }

    // arched doorway in the keep
    ctx.fillStyle = '#17141a';
    ctx.beginPath();
    ctx.moveTo(-4.6 * u, 27 * u);
    ctx.lineTo(-4.6 * u, 15 * u);
    ctx.quadraticCurveTo(-4.6 * u, 11.5 * u, 0, 11.5 * u);
    ctx.quadraticCurveTo(4.6 * u, 11.5 * u, 4.6 * u, 15 * u);
    ctx.lineTo(4.6 * u, 27 * u);
    ctx.closePath();
    ctx.fill();
    ink(0.5, 0.9);
    ctx.stroke();

    // slit windows
    const slit = (cx, cy, sw, sh) => {
      ctx.fillStyle = '#17141a';
      ctx.beginPath();
      ctx.moveTo(cx - sw / 2, cy + sh / 2);
      ctx.lineTo(cx - sw / 2, cy - sh / 2 + sw * 0.5);
      ctx.quadraticCurveTo(cx, cy - sh / 2 - sw * 0.35, cx + sw / 2, cy - sh / 2 + sw * 0.5);
      ctx.lineTo(cx + sw / 2, cy + sh / 2);
      ctx.closePath();
      ctx.fill();
    };
    slit(0, -5 * u, 2.6 * u, 6.4 * u);
    slit(-19 * u, 11 * u, 2 * u, 5 * u);
    slit(19 * u, 13 * u, 2 * u, 5 * u);

    ctx.restore();
  }

  ctx.restore();

  // A slow band of light crossing the face, in screen space.
  if (face > 0.3) {
    const sweep = ((t % 3.2) / 3.2) * 2 - 0.5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.rect(x - w * face, y - h, w * 2 * face, h * 2);
    ctx.clip();
    const sx = x + (sweep - 0.75) * w * 2.2 * face;
    const grad = ctx.createLinearGradient(sx, y - h, sx + w * 0.5, y + h);
    grad.addColorStop(0, 'rgba(255,244,216,0)');
    grad.addColorStop(0.5, `rgba(255,244,216,${0.13 * face})`);
    grad.addColorStop(1, 'rgba(255,244,216,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - w * face, y - h, w * 2 * face, h * 2);
    ctx.restore();
  }
}
