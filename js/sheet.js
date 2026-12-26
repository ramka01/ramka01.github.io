// One glass sheet for everything that opens large. It grows out of the card that was pressed and goes
// back into it. <dialog> brings the focus trap, Esc and a place above everything else.
import { $, el, still } from './util.js';
import { icon } from './icons.js';

const spring = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function sheet() {
  const veil = el('div', { className: 'sheet-veil' }), body = el('div', { className: 'sheet-body' });
  const shut = el('button', { type: 'button', className: 'round glass press', onclick: () => close() }, icon('close'));
  shut.setAttribute('aria-label', 'Закрыть');
  const pane = el('div', { className: 'sheet-pane glass' }, body, shut), box = el('dialog', { className: 'sheet' }, veil, pane);
  document.body.append(box);
  let card = null, done = null, runs = [], size = null, leaving = false;

  /** Both directions are the same move: the pane between the card's place and its own. */
  function morph(back) {
    const a = card.getBoundingClientRect(), r = box.getBoundingClientRect(), quiet = still.matches, now = getComputedStyle(pane);
    const at = { width: `${a.width}px`, height: `${a.height}px`, translate: `${a.left + a.width / 2 - r.width / 2}px ${a.top + a.height / 2 - r.height / 2}px`, borderRadius: getComputedStyle(card).borderTopLeftRadius };
    const open = { width: `${size.w}px`, height: `${size.h}px`, translate: '0px 0px', borderRadius: now.borderTopLeftRadius };
    if (back) Object.assign(open, { width: now.width, height: now.height, translate: now.translate === 'none' ? '0px 0px' : now.translate }); // from wherever it is, it may have been pulled down
    const o = { duration: quiet ? 1 : back ? 460 : 640, easing: spring(back ? '--soft' : '--spring'), fill: 'both' }, turn = k => back ? k.reverse().map(f => 'offset' in f ? { ...f, offset: 1 - f.offset } : f) : k;
    // the words and the picture of the card stay visible until the larger ones have taken over
    const ghost = el('div', { className: `sheet-ghost ${card.className.replace(/\b(glass|press|is-pane)\b/g, '')}` }, ...[...card.children].map(n => n.cloneNode(true)));
    ghost.style.cssText = `width:${card.offsetWidth}px;height:${card.offsetHeight}px`;
    body.style.width = `${size.w}px`; body.style.height = `${size.h}px`;
    pane.prepend(ghost);
    pane.style.translate = '';
    runs.forEach(a => a.cancel());
    runs = [
      pane.animate(turn([at, open]), o),
      body.animate(turn([{ scale: a.width / size.w, opacity: 0 }, { opacity: 0, offset: .12 }, { opacity: 1, offset: .5 }, { scale: 1, opacity: 1 }]), o),
      ghost.animate(turn([{ opacity: 1 }, { opacity: 0, offset: .4 }, { opacity: 0 }]), o),
      shut.animate(turn([{ opacity: 0, scale: .5 }, { opacity: 1, scale: 1 }]), o),
      veil.animate(turn([{ opacity: 0 }, { opacity: 1 }]), { duration: quiet ? 160 : 320, easing: 'ease', fill: 'both' }),
    ];
    return Promise.all(runs.map(a => a.finished)).then(() => {
      ghost.remove();
      if (!back) { runs.forEach(a => a.cancel()); runs = []; body.style.width = body.style.height = ''; }
    }, () => ghost.remove()); // turned round halfway
  }

  async function close() {
    if (!box.open || leaving) return;
    leaving = true;
    done?.();
    await morph(true);
    finish();
  }
  function finish() {
    if (!card) return;
    leaving = false;
    runs.forEach(a => a.cancel()); runs = [];
    body.style.width = body.style.height = '';
    card.style.visibility = '';
    const back = card;
    card = done = null;
    box.close();
    body.replaceChildren();
    back.focus({ preventScroll: true });
  }

  box.addEventListener('cancel', e => { e.preventDefault(); close(); });
  veil.addEventListener('click', () => close());
  box.addEventListener('wheel', e => { if (!e.target.closest('.sheet-body') || body.scrollHeight <= body.clientHeight) e.preventDefault(); }, { passive: false }); // the page must not travel on behind it

  // pull it down to put it away
  let id = null, y0 = 0, dy = 0, t0 = 0;
  pane.addEventListener('pointerdown', e => { if (!e.button && !e.target.closest('button, a, video') && body.scrollTop <= 0) { id = e.pointerId; y0 = e.clientY; dy = 0; t0 = e.timeStamp; } });
  pane.addEventListener('pointermove', e => {
    if (e.pointerId !== id || leaving) return;
    dy = e.clientY - y0;
    if (Math.abs(dy) > 6) { pane.setPointerCapture(id); pane.style.translate = `0 ${dy > 0 ? dy : dy / 5}px`; }
  });
  const drop = e => {
    if (e.pointerId !== id) return;
    id = null;
    if (Math.abs(dy) <= 6 || leaving) return;
    if (dy > 110 || dy > 30 && dy / (e.timeStamp - t0) > .6) return close();
    pane.animate([{ translate: pane.style.translate }, { translate: '0 0' }], { duration: 560, easing: spring('--spring') });
    pane.style.translate = '';
  };
  pane.addEventListener('pointerup', drop);
  pane.addEventListener('pointercancel', drop);

  return {
    get open() { return box.open; },
    /** from: the card, kind: a class for the layout, onclose: called as it starts to leave */
    show({ from, kind, label, content, onclose }) {
      if (box.open) finish();
      card = from; done = onclose;
      box.className = `sheet sheet-${kind}`;
      box.setAttribute('aria-label', label);
      body.replaceChildren(...content);
      box.showModal();
      size = { w: pane.offsetWidth, h: pane.offsetHeight };
      body.style.touchAction = body.scrollHeight > body.clientHeight + 1 ? '' : 'none'; // nothing to scroll: a finger pulls the sheet itself
      const ready = morph(false);
      card.style.visibility = 'hidden';
      return ready;
    },
    close,
    /** At once, when the chapter goes away under it. */
    drop() { if (card) { done?.(); finish(); } },
  };
}
