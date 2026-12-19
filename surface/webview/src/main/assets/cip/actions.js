// Esegue una azione su un elemento dell'ultimo snapshot. Asset fisso: riceve solo dati JSON come argomento.
// args = { snapshotId, op: 'tap'|'tapPoint'|'setText'|'scroll', ref?, x?, y?, text?, clear?, submit?, direction?, amount? }
// Ritorna JSON.stringify({ ok: true, detail? } | { ok: false, error, ref? }).
function (args) {
  'use strict';
  function out(o) { return JSON.stringify(o); }
  var state = window.__cip;
  if (!state || state.snapshotId !== args.snapshotId) return out({ ok: false, error: 'stale' });

  function find(ref) {
    var el = state.refs.get(ref);
    // L'elemento può essere uscito dal documento dopo un re-render: il ref non vale più.
    return el && el.isConnected ? el : null;
  }

  function fire(el, type, init) {
    var Ctor = type === 'input' && typeof InputEvent === 'function' ? InputEvent : Event;
    el.dispatchEvent(new Ctor(type, Object.assign({ bubbles: true, cancelable: false }, init || {})));
  }

  function nativeSet(el, value) {
    // Frameworks come React tracciano `value` con un setter proprio: si usa quello del prototipo nativo,
    // così il valore "sopravvive" al re-render dopo gli eventi input/change.
    var proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype
      : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype
      : HTMLInputElement.prototype;
    var desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(el, value); else el.value = value;
  }

  // Indicatore visivo: un riquadro arancione sopra il bersaglio per poco meno di un secondo, così l'utente vede
  // dove agisce l'agente. Non tocca lo stile della pagina e non intercetta i tocchi (pointer-events: none).
  function highlight(rect) {
    try {
      var box = document.createElement('div');
      box.setAttribute('aria-hidden', 'true');
      box.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;box-sizing:border-box;' +
        'border:3px solid #ff7a00;border-radius:6px;background:rgba(255,122,0,0.15);transition:opacity .3s;' +
        'left:' + (rect.left - 3) + 'px;top:' + (rect.top - 3) + 'px;width:' + (rect.width + 6) + 'px;height:' + (rect.height + 6) + 'px';
      (document.body || document.documentElement).appendChild(box);
      setTimeout(function () { box.style.opacity = '0'; }, 600);
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 950);
    } catch (e) { /* solo estetica: mai bloccare l'azione */ }
  }

  function scrollTarget(ref) {
    if (ref) return find(ref);
    return document.scrollingElement || document.documentElement;
  }

  switch (args.op) {
    case 'tap': {
      var el = find(args.ref);
      if (!el) return out({ ok: false, error: 'ref_not_found', ref: args.ref });
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') return out({ ok: false, error: 'elemento disabilitato' });
      el.scrollIntoView({ block: 'center', inline: 'center' });
      highlight(el.getBoundingClientRect());
      if (typeof el.focus === 'function') el.focus({ preventScroll: true });
      el.click();
      return out({ ok: true });
    }
    case 'tapPoint': {
      var dpr = state.dpr || window.devicePixelRatio || 1;
      var target = document.elementFromPoint(args.x / dpr, args.y / dpr);
      if (!target) return out({ ok: false, error: 'nessun elemento nel punto' });
      highlight({ left: args.x / dpr - 18, top: args.y / dpr - 18, width: 36, height: 36 });
      target.click();
      return out({ ok: true });
    }
    case 'setText': {
      var field = find(args.ref);
      if (!field) return out({ ok: false, error: 'ref_not_found', ref: args.ref });
      var tag = field.tagName.toLowerCase();
      var editableNative = tag === 'input' || tag === 'textarea';
      if (!editableNative && !field.isContentEditable) return out({ ok: false, error: 'il campo non è modificabile' });
      if (field.disabled || field.readOnly) return out({ ok: false, error: 'il campo è disabilitato o in sola lettura' });
      highlight(field.getBoundingClientRect());
      if (typeof field.focus === 'function') field.focus({ preventScroll: true });
      var text = String(args.text);
      if (editableNative) {
        nativeSet(field, args.clear === false ? field.value + text : text);
      } else {
        field.textContent = args.clear === false ? field.textContent + text : text;
      }
      fire(field, 'input', { data: text, inputType: 'insertText' });
      fire(field, 'change');
      if (args.submit) {
        ['keydown', 'keypress', 'keyup'].forEach(function (t) {
          field.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
        });
        var form = field.form;
        if (form) { if (typeof form.requestSubmit === 'function') form.requestSubmit(); else form.submit(); }
      }
      return out({ ok: true });
    }
    case 'scroll': {
      var sc = scrollTarget(args.ref);
      if (!sc) return out({ ok: false, error: 'ref_not_found', ref: args.ref });
      var amount = typeof args.amount === 'number' ? args.amount : 0.8;
      var vertical = args.direction === 'up' || args.direction === 'down';
      var size = vertical ? (sc === document.scrollingElement ? window.innerHeight : sc.clientHeight) : (sc === document.scrollingElement ? window.innerWidth : sc.clientWidth);
      var delta = size * amount * (args.direction === 'up' || args.direction === 'left' ? -1 : 1);
      var before = vertical ? sc.scrollTop : sc.scrollLeft;
      (typeof sc.scrollBy === 'function' ? sc.scrollBy.bind(sc) : function (o) { sc.scrollTop += o.top; sc.scrollLeft += o.left; })({ top: vertical ? delta : 0, left: vertical ? 0 : delta, behavior: 'instant' });
      var after = vertical ? sc.scrollTop : sc.scrollLeft;
      return out({ ok: true, detail: after === before ? 'at_edge' : 'scrolled' });
    }
    default:
      return out({ ok: false, error: 'operazione sconosciuta' });
  }
}
