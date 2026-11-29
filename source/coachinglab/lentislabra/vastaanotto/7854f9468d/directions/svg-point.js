// Client px <-> SVG user units from the SVG's live box and its viewBox (xMidYMid meet, or 'none').
// Replaces getScreenCTM(), which Chrome can leave stale after the user zooms the page
// (owner, 2026-11-04: taps landed off after zooming in and out). Works for SVGs whose
// own box is not rotated or skewed, which holds for every court here.
const box = (svg) => {
  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  if (!vb || !vb.width || !vb.height) return { sx: 1, sy: 1, ox: r.left, oy: r.top, vx: 0, vy: 0 };
  let sx = r.width / vb.width, sy = r.height / vb.height, ox = r.left, oy = r.top;
  if ((svg.getAttribute('preserveAspectRatio') || '').trim() !== 'none') {
    const s = Math.min(sx, sy);
    ox += (r.width - vb.width * s) / 2; oy += (r.height - vb.height * s) / 2; sx = sy = s;
  }
  return { sx, sy, ox, oy, vx: vb.x, vy: vb.y };
};
export const clientToSvg = (svg, x, y) => { const b = box(svg); return { x: b.vx + (x - b.ox) / b.sx, y: b.vy + (y - b.oy) / b.sy }; };
export const svgToClient = (svg, x, y) => { const b = box(svg); return { x: b.ox + (x - b.vx) * b.sx, y: b.oy + (y - b.vy) * b.sy }; };
