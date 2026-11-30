// Points a speech bubble's tail at the tapped player's marker. Shared by A, B and C.
// The bubble sits outside the court (in the panel), so it never covers the players the
// rule compares; the tail goes on the edge that faces the marker: the top edge when the
// panel is under the court (phone), the left edge when it is beside it (desktop).
// Each direction draws the tail itself from [data-tail] and --tail (px along that edge).

export function aimTail(bubble, target) {
  if (!bubble || !target) return;
  const b = bubble.getBoundingClientRect();
  const t = target.getBoundingClientRect();
  if (!b.width || !t.width) return;
  const tx = t.left + t.width / 2, ty = t.top + t.height / 2;
  const clamp = (v, max) => Math.max(22, Math.min(max - 22, v));
  if (ty <= b.top) {
    bubble.dataset.tail = 'top';
    bubble.style.setProperty('--tail', `${clamp(tx - b.left, b.width)}px`);
  } else if (tx <= b.left) {
    bubble.dataset.tail = 'left';
    bubble.style.setProperty('--tail', `${clamp(ty - b.top, b.height)}px`);
  } else {
    delete bubble.dataset.tail;
  }
}

let current = null;
/** Aim after layout and keep aiming on resize/scroll until the next call. `target` is a
 *  function returning the marker element, since courts redraw their markers on every render. */
export function keepAimed(bubble, target) {
  current = bubble && target ? [bubble, target] : null;
  requestAnimationFrame(again);
}
const again = () => current && current[0].isConnected && aimTail(current[0], current[1]());
addEventListener('resize', again);
addEventListener('scroll', again, true);
