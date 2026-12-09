(function (global) {
  'use strict';
  const HAND = 'button[data-hand]';
  const MONSTER = 'button[data-field^="mine/mon/"]';
  const OWN_SLOT = 'button[data-field^="mine/"]';
  const DRAG_PX = 12;
  const ANGLE_MIN = Math.PI / 4;
  const point = e => ({x:e.clientX, y:e.clientY});
  const magnitude = (x,y) => Math.hypot(x,y);
  const position = (a,b) => ({
    x:(a.x + b.x)/2, y:(a.y + b.y)/2,
    len:magnitude(b.x-a.x,b.y-a.y), angle:Math.atan2(b.y-a.y,b.x-a.x)
  });
  function isRotation(start, end) {
    if (!start || !end || start.len < 12 || end.len < start.len * .74 || end.len > start.len * 1.35) return false;
    const diff = end.angle - start.angle;
    const angle = Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff)));
    return angle >= ANGLE_MIN - 1e-8 && magnitude(end.x-start.x,end.y-start.y) <= Math.max(12,start.len*.6);
  }

  function bind({root, canRotate = () => true, rotate, canDrag = () => true, drop, key = () => null}) {
    if (!root || typeof rotate !== 'function' || typeof drop !== 'function') throw new TypeError('Configuration tactile du duel incomplète.');
    const doc = root.ownerDocument;
    const contacts = new Map(), bindings = [];
    let gesture = null, dismissed = null;
    root.classList.add('duel-touch');
    const on = (target, type, fn) => {
      target.addEventListener(type, fn, true);
      bindings.push(() => target.removeEventListener(type, fn, true));
    };
    const source = (e, selector) => {
      const match = e.target?.closest?.(selector);
      return match && root.contains(match) ? match : null;
    };
    const slotAt = p => {
      const target = doc.elementFromPoint(p.x,p.y)?.closest(OWN_SLOT);
      return target && root.contains(target) ? target : null;
    };
    const cleanup = g => {
      g?.hand?.classList.remove('duel-touch-source');
      g?.target?.classList.remove('duel-touch-target');
    };
    const cancel = () => {cleanup(gesture); gesture=null; contacts.clear();};
    function onDown(e) {
      if (e.pointerType !== 'touch') return;
      const isInside = root.contains(e.target);
      if (!gesture && !isInside && contacts.size===0) return;
      const finger = point(e); contacts.set(e.pointerId, finger);
      if (contacts.size === 1) {
        dismissed = null;
        const hand = source(e,HAND), mon = source(e,MONSTER);
        const index = Number(hand?.dataset.hand), slot = Number(mon?.dataset.field.split('/')[2]);
        if (hand && canDrag(index)) gesture = {type:'drag', id:e.pointerId, index, hand, start:finger, key:key()};
        if (mon && canRotate(slot)) gesture = {type:'primed', id:e.pointerId, slot, path:mon.dataset.field, key:key()};
        return;
      }
      if (!gesture) return;
      if (contacts.size === 2 && gesture.type === 'primed' && source(e,MONSTER)?.dataset.field === gesture.path) {
        const start = position(contacts.get(gesture.id),finger);
        gesture = {...gesture, type:'rotate', second:e.pointerId, start};
      } else {
        cleanup(gesture);
        gesture = {type:'rejected'};
      }
    }
    function onMove(e) {
      if (!contacts.has(e.pointerId)) return;
      const finger = point(e); contacts.set(e.pointerId,finger);
      const g = gesture;
      if (g?.type !== 'drag' || g.id !== e.pointerId) return;
      if (!g.moved && magnitude(finger.x-g.start.x,finger.y-g.start.y) < DRAG_PX) return;
      g.moved = true;
      g.hand.classList.add('duel-touch-source');
      const target = slotAt(finger);
      if (g.target !== target) {
        g.target?.classList.remove('duel-touch-target');
        target?.classList.add('duel-touch-target');
        g.target = target;
      }
    }
    function onUp(e) {
      if (!contacts.has(e.pointerId)) return;
      const finger = point(e); contacts.set(e.pointerId,finger);
      const g = gesture;
      const dismiss = () => {
        dismissed = {until:Date.now()+420, location:finger};
      };
      if (g?.type === 'rotate') {
        const first = contacts.get(g.id), second = contacts.get(g.second);
        gesture = {type:'rejected'}; dismiss();
        if (first && second && g.key === key() && canRotate(g.slot) && isRotation(g.start,position(first,second))) rotate(g.slot);
      } else if (g?.type === 'drag' && g.id === e.pointerId) {
        cleanup(g); gesture = null;
        if (g.moved || magnitude(finger.x-g.start.x,finger.y-g.start.y) >= DRAG_PX) {
          dismiss();
          const target = slotAt(finger);
          if (target && g.key === key() && canDrag(g.index)) drop(g.index,target.dataset.field);
        }
      } else if (g?.type === 'rejected') dismiss();
      contacts.delete(e.pointerId);
      if (!contacts.size) gesture = null;
    }
    function onCancel(e) {
      if (!contacts.has(e.pointerId)) return;
      cleanup(gesture);
      contacts.delete(e.pointerId);
      gesture = contacts.size ? {type:'rejected'} : null;
    }
    on(doc,'pointerdown',onDown);
    on(doc,'pointermove',onMove);
    on(doc,'pointerup',onUp);
    on(doc,'pointercancel',onCancel);
    on(doc,'visibilitychange',() => {if (doc.hidden) cancel();});
    on(doc,'contextmenu',e => { if (gesture && (source(e,HAND)||source(e,MONSTER))) e.preventDefault(); });
    on(doc,'click',e => {
      if (!dismissed || Date.now()>dismissed.until || !e.detail || !root.contains(e.target)) return;
      if (e.pointerType && e.pointerType !== 'touch') return;
      if (magnitude(e.clientX-dismissed.location.x,e.clientY-dismissed.location.y)>40) return;
      e.preventDefault(); e.stopImmediatePropagation();
    });
    return () => { cancel(); bindings.forEach(remove => remove()); root.classList.remove('duel-touch'); };
  }
  const api = Object.freeze({bind,isRotation,position});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.AstralysDuelTouch=api;
})(typeof globalThis === 'undefined' ? window : globalThis);
