// DOM/input adapter; the coordinator owns every action and score.
export function createStadiumUI({ event, canvas, leaveMenu, keyboardOwner }) {
  const abort = new AbortController(), signal = abort.signal;
  const shortcut = document.getElementById('btn-game-day'), hud = document.getElementById('game-day-hud');
  const opener = document.getElementById('btn-game-day-actions'), popover = document.getElementById('stadium-popover');
  const aim = document.getElementById('game-day-aim'), throwButton = document.getElementById('game-day-throw');
  const caption = document.getElementById('game-day-caption');
  let trigger = false, lastText = '';
  const listen = (el, type, callback) => el?.addEventListener(type, callback, { signal });
  const cancel = () => { event.cancelAim(); trigger = false; keyboardOwner?.(false); };
  function action(name, origin) {
    if (name === 'aim') {
      if (!event.command(name)) return;
      leaveMenu?.(); if (popover.matches(':popover-open')) popover.hidePopover();
      aim.hidden = false;
      if (origin?.detail === 0 && !origin?.pointerType) throwButton.focus(); else { canvas.tabIndex = -1; canvas.focus(); }
    } else event.command(name);
  }
  listen(shortcut, 'click', () => event.command('enter'));
  for (const button of popover.querySelectorAll('[data-game-day-action]')) listen(button, 'click', e => action(button.dataset.gameDayAction, e));
  listen(document.getElementById('game-day-cancel'), 'click', cancel);
  listen(throwButton, 'pointerdown', e => { if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); throwButton.setPointerCapture(e.pointerId); event.chargeStart(); });
  listen(throwButton, 'pointerup', e => { e.preventDefault(); if (event.charge !== null) event.throwBottle(); });
  listen(throwButton, 'pointercancel', cancel);
  listen(throwButton, 'keydown', e => { if (e.code === 'Enter' && !e.repeat) { e.preventDefault(); event.chargeStart(); } });
  listen(throwButton, 'keyup', e => { if (e.code === 'Enter') { e.preventDefault(); event.throwBottle(); } });
  listen(window, 'keydown', e => { if (e.code === 'Escape' && event.aiming) cancel(); });
  listen(window, 'blur', cancel);
  listen(document, 'visibilitychange', () => { if (document.hidden) cancel(); });
  listen(document, 'focusin', e => keyboardOwner?.(!!e.target.closest?.('#stadium-popover, #game-day-aim')));
  listen(document, 'focusout', () => queueMicrotask(() => keyboardOwner?.(!!document.activeElement?.closest?.('#stadium-popover, #game-day-aim'))));
  return {
    caption(text) { caption.textContent = text; caption.hidden = !text; },
    render() {
      const s = event.sim.state, active = event.active && event.near;
      if (!active && popover.matches(':popover-open')) { popover.hidePopover(); cancel(); }
      hud.hidden = !active; opener.hidden = !active; aim.hidden = !event.aiming || !active;
      const clock = s.phase === 'final' ? 'FINAL' : s.overtime ? 'OT' : `Q${s.quarter} ${Math.floor(s.clock / 60)}:${String(Math.floor(s.clock % 60)).padStart(2, '0')}`;
      const text = `3× · MICHIGAN ${s.scores.michigan}  ·  OHIO STATE ${s.scores.osu}  |  ${clock}`;
      if (text !== lastText) { document.getElementById('game-day-score').textContent = text; lastText = text; }
      document.getElementById('game-day-play').textContent = event.crowdRushing ? s.endReason === 'fieldRush' ? 'Game over · Michigan fans rushing the field' : 'Michigan crowd celebration' : event.rushing ? 'On the field · Game continues · 3× pace' : `${s.possession === 'michigan' ? 'Michigan' : 'Ohio State'} ball · ${s.down} & ${Math.max(0, Math.ceil(s.target - s.spot))} · ${s.message}`;
      for (const button of popover.querySelectorAll('[data-game-day-action]')) {
        const key = button.dataset.gameDayAction;
        if (key === 'newgame') { button.disabled = s.phase !== 'final'; continue; }
        button.disabled = key !== 'return' && !event.available() || key === 'rush' && event.crowdRushing ||
          key === 'drink' && (!event.full || !!event.drinking || event.cooldown > 0) || key === 'chant' && event.chantCooldown > 0;
      }
      throwButton.textContent = event.charge === null ? 'Hold to throw' : `Throw · ${Math.round(Math.min(1, event.time - event.charge) * 100)}%`;
      shortcut.disabled = event.preparing;
    },
    pad({ rt, cancel: back }) {
      if (!event.aiming) { trigger = false; return false; }
      if (back) { cancel(); return true; }
      if (rt && !trigger) event.chargeStart();
      if (!rt && trigger && event.charge !== null) event.throwBottle();
      trigger = rt; return true;
    },
    dispose() { abort.abort(); cancel(); hud.hidden = opener.hidden = aim.hidden = caption.hidden = true; }
  };
}
