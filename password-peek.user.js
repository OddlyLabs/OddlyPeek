// ==UserScript==
// @name         OddlyPeek · 密码暂显
// @namespace    urn:pirten:password-peek
// @version      1.2.1
// @author       OddlyLabs
// @license      MIT
// @homepageURL  https://github.com/OddlyLabs/OddlyPeek
// @supportURL   https://github.com/OddlyLabs/OddlyPeek/issues
// @icon         data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAFeElEQVR4nOya20stVRzHv+ORSFQOEalRR608KmQ+eSPhuL2FlVaUiorlQ+KDCYIvPii6t+gfcEAFRXwoULELeelCJmcMw2s+VF6PlnqIdFuImArRcdq/tZ1xZvbMnpl91NzQB7bOrFmX3++3vuu31nYMhAbC/RIbApEBgbPJim24Wnj2kxPYb+65AYdWJU5dIPxa0uwy3I7rCCfY1Y5IDrCo3+CacfWRts5DIZO7PcDTZaBUeIO7B3/BHWieLgPoB5ONf2ETbWYSEn4pFeCPuKQU6F60sMzHX26Dn3bixdibKC2IwhM3H1M8n/vxTwx+8YBdF79+C8mJTyqe7x/8jY6P7uN35wmyXw7H23m34AucL1mHBq5pnpfu76SEYWIgG3LjU976RtFm9vNXFE5klIzju1mndN/uSMIH796GRevtAapcb4r2D9cU92TIJ189kO7FyMsZ/vY36ZpmT2488enXnm0McdlOWcgGPyYAPlDzXqziniRU+Oq5hknzat7IeUa6LnotkrWR845va8DG+ZqBPnNN+fc//IGnwx7H+8UvaC5iUTZkvNYi7h/ZwsbWX7iT+hTezHkWvsD5bQo9wycJXSf+d+C/JhDXDNrdHXd/ku4z0sJgr31Jt/6FLGIalJ/ZZdfeBjPC7jLccfdnj3Jbahju9WdrtnkkB8Ro8TPKXbW5NsGyI5ml4x79yNFzwuc1QMZnlmkPSlFkBk07TfVl1wiCx3iu51r9+e7AmWS8DSjXsh56stFCqz+fHDA7KDlBM6H5zBVNK8aL/alnwacsZHVQMnRCNrCRXLz3twtb2vk56krSqBWHjWCBqD2/t+yA3YSuLxP17FleAxPTvk//RSEPouUZeBT9qklOTkZsrPu7xdraGubm5ky1EyVJe42lGeAvKPqlpaVYXl7G7OwsqqurER0djaSkJDQ1NaGoqMhUH+QE2WNpBoxyvxnsdjuam91/hmpsbERbW5vieXh4OCorK9HT02PYF+0LV3oapciLxg8ODnoYT+zu7mJycpLVNYLkbGkGtBZwSkoKsrKyEBkZiePjYywsLGBoaAhHR0cedUkiIiMjI3rDYGVlBXV1dejv74cRpmdAfV6JiopiRszMzKCmpgZLS0vo6upiui4pKUF5ebmiPS3Y+Ph46X5zc9PreIIgsHVhhKkZUG/5ZDzP82zxUbQyMjLgdJ47t76+jtDQUFRVVaG7u5uVidlGhNqSVPSgGY2Li8P8/Dy8YTgDWueV9vZ2ZgBRX1+vMF7k8PAQGxsbyMnJ0ey3oKAAetBM5eXlwQyGDqiNJ83n5+ez65OTEwwPD+u2HR8fR0VFBbumPC+nuLgYDQ0NHm0oC/X29rLr1dVVGOFVQlrHBlqwIgcHBzAiNTUVHMexTYrkJl8Hra2tLBhjY2PY399HQkICcywkJITVNZKPoQNahzDSpkhERAT77OzsaLYPDg5GTEwMa7O1tYWWlhb09fUp6qSlpbGPGqprBl0J6R3aKFXK0ZKB3AiKvtiG0qLD4YARVMdMCiXIAV7rgd6hjfK8HEqhWtGiDYtyOaXLvb09qZx24rKyMiYRNVRGz6iOSXj6Uk/vxmzqJ9zz2hEgWZBBQUFBivLt7W1MTU3h9PQU6enpktQomnoGUZ6nVEnQgjWjeVMOGH3VowNYR0cHjFhcXERiYiJz6pJwveA4e5Esx+jM39nZKZ1p9CDjCwsLL9N4RgD+wYS60MyZn3Sfm5uL0dFRRTlpnmRDkdfS+QXjcL+lVL0n09O/HpRpxMOcfMFeMnaIDhDiWhD/YOUHMNvP94GHAkvQF/Gl5ZLhXZ9M8UZygP73wCUdLkBgU3NdscNtPC8WcF4qy//xw4arh5f9nlCVSfwLAAD//wD/yJoAAAAGSURBVAMAA6tu0AxX4vwAAAAASUVORK5CYII=
// @description  按住 Ctrl 和鼠标左键临时显示已填入的密码，松开即隐藏。支持 Alt + F8、单击、双击、悬停和按站点停用。
// @match        https://*/*
// @match        http://*/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.addValueChangeListener
// @grant        GM.registerMenuCommand
// @grant        GM.unregisterMenuCommand
// ==/UserScript==

(() => {
  'use strict';

  // Only handle documents covered by the top site's preferences.
  try {
    if (window.top.location.origin !== location.origin) return;
  } catch {
    return; // Cross-origin frame.
  }

  const modes = new Map([
    ['hold', '按住 Ctrl + 鼠标左键'],
    ['double', '双击切换'],
    ['click', '单击切换（支持触屏）'],
    ['hover', '鼠标悬停'],
    ['keyboard', '仅键盘 Alt + F8'],
  ]);
  const delays = [400, 800, 1200, 2000];
  const maxVisibleMs = 5000;
  const siteKey = 'off:' + location.origin;
  const gm = typeof GM === 'object' && GM ? GM : {};
  const read = typeof GM_getValue === 'function' ? GM_getValue : gm.getValue?.bind(gm);
  const write = typeof GM_setValue === 'function' ? (k, v) => GM_setValue(k, v) : gm.setValue?.bind(gm);
  const register = typeof GM_registerMenuCommand === 'function' ? GM_registerMenuCommand : gm.registerMenuCommand?.bind(gm);
  const unregister = typeof GM_unregisterMenuCommand === 'function' ? GM_unregisterMenuCommand : gm.unregisterMenuCommand?.bind(gm);
  const subscribe = typeof GM_addValueChangeListener === 'function' ? GM_addValueChangeListener : gm.addValueChangeListener?.bind(gm);
  let mode = 'hold', delay = 800, disabled = false;

  // One pending or visible field per document. Only retain the element and metadata.
  let current = null;
  let gestures;

  // Older engines silently ignore the signal option of addEventListener.
  function listeners() {
    const entries = [];
    return {
      on(target, names, listener = hide) {
        for (const name of names.split(' ')) {
          target.addEventListener(name, listener, true);
          entries.push([target, name, listener]);
        }
      },
      clear() {
        for (const [target, name, listener] of entries) target.removeEventListener(name, listener, true);
        entries.length = 0;
      },
    };
  }

  function fieldOf(event) {
    const field = event.composedPath()[0];
    return field instanceof HTMLInputElement ? field : null;
  }

  function eligible(field, kind) {
    return !panel?.dialog.isConnected && field && field.type === 'password' && field.isConnected &&
      field.ownerDocument === document && !field.matches(':disabled') &&
      !document.hidden && (document.hasFocus() ||
        (kind === 'hold' && window.top.document.hasFocus()));
  }

  function hide() {
    const session = current;
    if (!session) return;
    current = null;
    clearTimeout(session.timer);
    session.events.clear();
    session.observer.disconnect();
    if (!session.visible) return;

    const { field, originalType, spellcheck } = session;
    // A site may have repurposed the same element while it was visible.
    if (field.getAttribute('type') === 'text') field.setAttribute('type', originalType);
    if (field.getAttribute('spellcheck') === 'false') {
      if (spellcheck === null) field.removeAttribute('spellcheck');
      else field.setAttribute('spellcheck', spellcheck);
    }
  }

  function show(session) {
    if (session !== current) return;
    const { field, kind } = session;
    if (!eligible(field, kind) || (kind === 'hover' && !field.matches(':hover'))) return hide();
    session.originalType = field.getAttribute('type');
    session.spellcheck = field.getAttribute('spellcheck');
    session.visible = true;
    field.setAttribute('spellcheck', 'false');
    field.setAttribute('type', 'text');
    session.observer.takeRecords(); // Ignore our own type change.
    session.timer = setTimeout(hide, maxVisibleMs);
  }

  function begin(field, kind, pointerId) {
    hide();
    if (!eligible(field, kind)) return;
    const events = listeners();
    const ancestors = new Set();
    const observer = new MutationObserver(records => {
      // Also restore detached subtrees before a framework can reuse the field.
      if (!field.isConnected || field.ownerDocument !== document ||
          records.some(record => record.type === 'attributes' ||
            Array.from(record.removedNodes).some(node => ancestors.has(node)))) hide();
    });
    const session = { field, kind, pointerId, events, observer, visible: false };
    current = session;
    observer.observe(field, { attributes: true, attributeFilter: ['type', 'disabled', 'hidden', 'inert'] });
    // Watch direct children along the path only, including open shadow hosts.
    for (let node = field; node; node = node instanceof ShadowRoot ? node.host : node.parentNode) {
      ancestors.add(node);
      if (node !== field) observer.observe(node, {
        childList: true, attributes: true, attributeFilter: ['hidden', 'inert', 'disabled', 'open'],
      });
    }

    const { on } = events;
    on(window, 'pagehide beforeunload beforeprint popstate hashchange resize contextmenu dragstart copy cut paste beforeinput input compositionstart');
    on(document, 'visibilitychange freeze');
    // Moving focus within one shadow tree need not bubble outside that tree.
    on(field, 'blur');
    on(window, 'blur', event => {
      if (event.target === window) hide();
    });
    on(window, 'focusin scroll', event => {
      if (fieldOf(event) !== field) hide();
    });
    // submit/reset do not cross shadow boundaries.
    const root = field.getRootNode();
    on(root === document ? window : root, 'submit reset formdata invalid');
    on(window, 'pointerdown', event => {
      if (fieldOf(event) !== field || kind !== 'toggle') hide();
    });
    if (kind === 'hold' || kind === 'hover') {
      on(window, 'pointerout', event => {
        if (event.pointerId === pointerId && fieldOf(event) === field) hide();
      });
      on(window, 'pointercancel lostpointercapture', event => {
        if (event.pointerId === pointerId) hide();
      });
    }
    if (kind === 'hold') {
      on(window, 'pointerup');
      // Dragging a selection can keep pointer events targeted at the field.
      on(window, 'pointermove', event => {
        if (event.pointerId !== pointerId) return;
        const rect = field.getBoundingClientRect();
        if (!(event.buttons & 1) || !event.ctrlKey || event.clientX < rect.left ||
            event.clientX >= rect.right || event.clientY < rect.top || event.clientY >= rect.bottom) hide();
      });
    }
    if (kind === 'hold' || kind === 'keyboard') {
      on(window, 'keyup', event => {
        if (kind === 'hold' ? !event.ctrlKey : !event.altKey || event.key === 'F8') hide();
      });
    }
    // WebKit can blur a focused field if its type changes during the mouse default action.
    // Arm cancellation first, then let the press finish before switching the type.
    if (kind === 'hover' || (kind === 'hold' && field.matches(':focus'))) {
      session.timer = setTimeout(() => show(session), kind === 'hover' ? delay : 0);
    } else show(session);
  }

  function onKey(event) {
    if (!event.isTrusted || (!current && !event.altKey)) return;
    if (event.altKey && event.key === 'F8' && !event.ctrlKey && !event.metaKey &&
        !event.shiftKey && !event.isComposing) {
      if (!event.repeat) begin(fieldOf(event), 'keyboard');
    } else if (current) {
      hide(); // Includes Escape, Tab, Enter and typing, before the page handles them.
    }
  }

  function onPress(event) {
    if (event.isTrusted && event.isPrimary && event.button === 0 && event.ctrlKey &&
        !event.shiftKey && !event.altKey && !event.metaKey) {
      begin(fieldOf(event), 'hold', event.pointerId);
    }
  }

  function onHover(event) {
    if (!event.isTrusted || event.pointerType !== 'mouse' || event.buttons !== 0) return;
    const field = fieldOf(event);
    if (field && field.type === 'password') begin(field, 'hover', event.pointerId);
  }

  function onToggle(event) {
    if (!event.isTrusted || event.button !== 0 || event.detail === 0 || event.ctrlKey ||
        event.altKey || event.shiftKey || event.metaKey) return;
    const field = fieldOf(event);
    if (current && current.field === field) hide();
    else begin(field, 'toggle');
  }

  function bind() {
    hide();
    gestures?.clear();
    if (disabled) return;
    gestures = listeners();
    gestures.on(window, 'keydown', onKey);
    if (mode === 'hold') gestures.on(window, 'pointerdown', onPress);
    if (mode === 'hover') gestures.on(window, 'pointerover', onHover);
    if (mode === 'double' || mode === 'click') {
      gestures.on(window, mode === 'double' ? 'dblclick' : 'click', onToggle);
    }
  }

  const panelStyles = `
    :host { all: initial !important; }
    * { box-sizing: border-box; }
    [hidden] { display: none !important; }
    dialog {
      color-scheme: light dark;
      --page: #fcfcfc; --card: #fff; --text: #141414; --sub: #636261;
      --muted: #706f6d; --line: #e6e6e6; --soft: #f5f5f5; --hover: #efefef;
      --accent: #ffde59; --off: #c5c5c5; --error: #b62931; --ring: #926700;
      width: min(600px, 100vw - 24px); max-width: none;
      max-height: calc(100vh - 24px); max-height: calc(100dvh - 24px);
      margin: auto; padding: 0; overflow: auto; overscroll-behavior: contain;
      border: 1px solid var(--line); border-radius: 16px;
      background: var(--page); color: var(--text); text-align: start; direction: ltr;
      box-shadow: 0 18px 64px #0002, 0 4px 12px #0001;
      font: 13px/20px system-ui, 'PingFang SC', 'Microsoft YaHei', sans-serif;
    }
    dialog::backdrop { background: #1212124d; backdrop-filter: blur(4px); }
    .backdrop { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 2147483647;
      display: flex; background: #1212124d; }
    .backdrop dialog[open] { display: block; position: static; }
    @media (prefers-color-scheme: dark) {
      dialog {
        --page: #111110; --card: #1c1b19; --text: #eeeeeb; --sub: #b4b4ac;
        --muted: #a3a39e; --line: #353532; --soft: #262624; --hover: #33332f;
        --off: #51514d; --error: #ff928a; --ring: var(--accent);
      }
    }
    header, footer, .heading, .row, button, .status, .keys, .picker {
      display: flex; align-items: center; gap: 8px;
    }
    svg { flex: none; display: block; width: 16px; height: 16px; }
    header { padding: 17px 22px; border-bottom: 1px solid var(--line); gap: 10px; }
    header > svg { width: 34px; height: 34px; }
    h1, h2 { margin: 0; font-weight: 600; }
    h1 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 10px;
      font-size: 18px; line-height: 24px; font-weight: 700; letter-spacing: -.4px; }
    h1 span { font-size: 13px; font-weight: 500; color: var(--sub); letter-spacing: normal; }
    h2 { font-size: 14px; }
    button, select { cursor: pointer; font: inherit; color: inherit; background: none;
      border: 0; padding: 0; border-radius: 7px; }
    button { justify-content: center; }
    button:hover, select:hover { background: var(--hover); }
    :focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
    dialog:focus { outline: none; }
    .close { margin-left: auto; width: 28px; height: 28px; color: var(--sub); }
    .close svg { width: 18px; height: 18px; }
    main { padding: 0 24px; }
    .heading { justify-content: space-between; padding: 0 16px; margin: 18px 0 8px; min-height: 28px; }
    .reset { padding: 4px 7px; margin-right: -7px; color: var(--muted); gap: 5px; font-size: 12px; }
    .reset svg { width: 14px; height: 14px; }
    .group { border: 1px solid var(--line); padding: 0 16px; border-radius: 12px;
      background: var(--card); box-shadow: 0 1px 1px #00000008; }
    .row { padding: 14px 0; justify-content: space-between; gap: 12px; }
    .row + .row { border-top: 1px dashed var(--line); }
    .label { min-width: 0; font-weight: 500; font-size: 14px; }
    small, .status { color: var(--muted); font-size: 12px; font-weight: 400; line-height: 18px; }
    small { display: block; margin-top: 3px; overflow-wrap: anywhere; }
    .switch { width: 32px; height: 19px; border-radius: 12px; flex: none;
      background: var(--off); justify-content: start; padding: 2px; }
    .switch::after { content: ''; width: 15px; height: 15px; border-radius: 50%;
      background: white; box-shadow: 0 1px 3px #0003; }
    .switch[aria-checked=true] { background: var(--accent); box-shadow: inset 0 0 0 1px #0001; }
    .switch[aria-checked=true]::after { background: #141414; transform: translateX(13px); }
    .picker { position: relative; flex: none; }
    select { appearance: none; background: var(--soft); border: 1px solid var(--line);
      padding: 5px 30px 5px 11px; width: 124px; line-height: 20px; }
    option { background: var(--card); color: var(--text); }
    .picker svg { position: absolute; right: 9px; color: var(--sub); pointer-events: none; }
    .keys { gap: 6px; color: var(--muted); font-size: 12px; }
    kbd { font: 500 12px/18px system-ui, sans-serif; color: var(--sub); background: var(--soft);
      padding: 2px 7px; border: 1px solid var(--line); border-radius: 5px; box-shadow: 0 1px var(--line); }
    footer { justify-content: space-between; padding: 20px 24px; }
    .status { gap: 6px; }
    .status.error { color: var(--error); }
    .status.error svg { display: none; }
    .done { padding: 6px 20px; font-weight: 600; color: #141414; background: var(--accent); }
    .done:hover { background: #ffd32b; }
    @media (prefers-reduced-motion: no-preference) {
      .switch::after { transition: transform .14s cubic-bezier(.2,.8,.2,1); }
      button, select { transition: background-color .14s ease; }
    }
    @media (max-width: 490px) {
      main { padding: 0 14px; }
      header, footer { padding: 14px 16px; }
      .group, .heading { padding-inline: 12px; }
      .heading { margin-top: 12px; }
      .row { padding: 12px 0; }
      .row.with-picker { align-items: stretch; flex-direction: column; gap: 8px; }
      select { width: 100%; height: 36px; }
      .keys { flex: none; }
    }
    @media (forced-colors: active) {
      .switch { outline: 1px solid ButtonText; }
      .switch[aria-checked]::after { background: ButtonText; }
    }
  `;

  // Build the settings only on request. No page HTML, external assets or inline handlers.
  let panel;
  function openSettings() {
    if (panel?.dialog.isConnected && panel.dialog.hasAttribute('open')) return panel.dialog.focus();
    if (!document.documentElement) {
      document.addEventListener('DOMContentLoaded', openSettings, { once: true });
      return;
    }
    hide();
    let previous = document.activeElement;
    while (previous?.shadowRoot?.activeElement) previous = previous.shadowRoot.activeElement;
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'closed' });
    try {
      if (!('adoptedStyleSheets' in root)) throw new Error();
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(panelStyles);
      root.adoptedStyleSheets = [sheet];
    } catch {
      add(root, 'style', '', panelStyles);
    }

    function add(parent, tag, cls, text) {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text) el.textContent = text;
      parent.append(el);
      return el;
    }
    const ns = 'http://www.w3.org/2000/svg';
    function brandMark(parent) {
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 64 64');
      svg.setAttribute('aria-hidden', 'true');
      function layer(fill, d) {
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('fill', fill);
        path.setAttribute('d', d);
        svg.append(path);
      }
      layer('#ffde59', 'M14 0H50Q64 0 64 14V50Q64 64 50 64H14Q0 64 0 50V14Q0 0 14 0Z');
      // A cat peeking up at three masked characters.
      layer('#000', 'M6 62Q7 48 15 41C17 22 26 18 34 30L42 29C50 17 58 20 60 33Q63 35 64 39V50Q64 64 50 64H14Q9 64 6 62Z');
      function dot(cx, cy, r, fill = '#000') {
        const circle = document.createElementNS(ns, 'circle');
        circle.setAttribute('cx', cx);
        circle.setAttribute('cy', cy);
        circle.setAttribute('r', r);
        circle.setAttribute('fill', fill);
        svg.append(circle);
      }
      for (const x of [21, 32, 43]) dot(x, 12, 3.5);
      for (const [x, y] of [[25, 49], [44, 44]]) {
        dot(x, y, 8.5, '#fff');
        dot(x + 1.7, y - 2, 5.5);
      }
      parent.append(svg);
    }
    function icon(parent, d) {
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '1.8');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      svg.append(path);
      parent.append(svg);
    }
    function button(parent, cls, label, action, path) {
      const el = add(parent, 'button', cls);
      el.type = 'button';
      if (path) icon(el, path);
      if (label) el.append(label);
      el.addEventListener('click', action);
      return el;
    }
    function group(name) {
      const section = add(main, 'section');
      const heading = add(section, 'div', 'heading');
      add(heading, 'h2', '', name);
      return { heading, body: add(section, 'div', 'group') };
    }
    function row(group, name, description) {
      const item = add(group.body, 'div', 'row');
      const label = add(item, 'div', 'label', name);
      const hint = description && add(label, 'small', '', description);
      return { item, hint };
    }
    function picker(item, name, key, entries) {
      item.classList.add('with-picker');
      const wrap = add(item, 'div', 'picker');
      const select = add(wrap, 'select');
      select.setAttribute('aria-label', name);
      for (const [value, label] of entries) add(select, 'option', '', label).value = String(value);
      icon(wrap, 'M6 9l6 6 6-6');
      select.addEventListener('change', () => save(key, key === 'delay' ? Number(select.value) : select.value));
      return select;
    }
    function keys(item, ...names) {
      const wrap = add(item, 'div', 'keys');
      for (const name of names) {
        if (wrap.childElementCount) wrap.append('+');
        add(wrap, 'kbd', '', name);
      }
    }

    const dialog = add(root, 'dialog');
    dialog.lang = 'zh-CN';
    dialog.autofocus = true;
    dialog.setAttribute('aria-labelledby', 'title');
    let fallback = false;
    function cleanup() {
      host.remove();
      if (panel?.dialog !== dialog) return;
      panel = undefined;
      if (fallback && previous?.isConnected) previous.focus({ preventScroll: true });
    }
    function close() {
      if (!fallback) dialog.close();
      cleanup();
    }
    const header = add(dialog, 'header');
    brandMark(header);
    const title = add(header, 'h1', '', 'OddlyPeek ');
    title.id = 'title';
    add(title, 'span', '', '密码暂显设置');
    button(header, 'close', '', close, 'M6 6l12 12M18 6L6 18').setAttribute('aria-label', '关闭设置');

    const main = add(dialog, 'main');
    const general = group('常规');
    button(general.heading, 'reset', '重置手势', () => save('mode', 'hold', ['delay', 800]),
      'M4 4v6h6M4 10a8 8 0 1 1 .6 6');
    const site = row(general, '在本站启用', location.host);
    site.hint.title = location.origin;
    const toggle = button(site.item, 'switch', '', () => save(siteKey, !disabled));
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('aria-label', '在本站启用 ' + location.host);

    const methods = [
      ['hold', '按住查看', '按住 Ctrl 和鼠标左键，松开即隐藏。'],
      ['double', '双击切换', '双击密码框显示，再次双击隐藏。'],
      ['click', '单击切换', '点击或轻触密码框显示，再点一次隐藏。'],
      ['hover', '鼠标悬停', '鼠标移入密码框后显示，移出即隐藏。'],
      ['keyboard', '仅键盘', '仅使用 Alt + F8，鼠标和触屏不触发。'],
    ];
    const trigger = row(general, '全局触发方式', methods[0][2]);
    const modeSelect = picker(trigger.item, '全局触发方式', 'mode', methods);
    const timing = row(general, '悬停延时', '鼠标移入后等待多久显示密码。');
    const delaySelect = picker(timing.item, '悬停延时', 'delay', delays.map(ms => [ms, ms / 1000 + ' 秒']));

    const shortcuts = group('快捷键');
    keys(row(shortcuts, '按住查看', '先选中密码框，所有模式下均可使用。').item, 'Alt', 'F8');
    keys(row(shortcuts, '立即隐藏', '每次最多显示 5 秒。').item, 'Esc');

    const footer = add(dialog, 'footer');
    const status = add(footer, 'div', 'status');
    status.setAttribute('role', 'status');
    icon(status, 'M4 12l5 5L20 6');
    const message = add(status, 'span', '', '更改会自动保存');
    button(footer, 'done', '完成', close);

    function render() {
      toggle.setAttribute('aria-checked', String(!disabled));
      modeSelect.value = mode;
      trigger.hint.textContent = methods[modeSelect.selectedIndex][2];
      delaySelect.value = String(delay);
      timing.item.hidden = mode !== 'hover';
    }
    dialog.addEventListener('close', cleanup, { once: true });
    for (const name of ['click', 'keydown', 'keyup', 'change', 'input']) {
      dialog.addEventListener(name, event => event.stopPropagation());
    }
    render();
    document.documentElement.append(host);
    panel = { dialog, render, report(success) {
      status.classList.toggle('error', !success);
      message.textContent = success ? '已保存' : '保存失败';
    } };
    try {
      dialog.showModal();
    } catch {
      fallback = true;
      add(root, 'div', 'backdrop').append(dialog);
      dialog.setAttribute('open', '');
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.tabIndex = -1;
      dialog.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
        } else if (event.key === 'Tab') {
          const first = dialog.querySelector('.close');
          const last = dialog.querySelector('.done');
          const edge = event.shiftKey ? first : last;
          if (root.activeElement === edge || root.activeElement === dialog) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          }
        }
      });
    }
    dialog.focus({ preventScroll: true });
  }

  // Keep consecutive selections in order even when storage completes out of order.
  let writes = Promise.resolve();
  function save(key, value, ...more) {
    writes = writes.then(async () => {
      for (const [name, next] of [[key, value], ...more]) {
        try {
          await write(name, next);
        } catch {
          panel?.render();
          panel?.report(false);
          return;
        }
        update(name, next);
      }
      panel?.report(true);
    });
    return writes;
  }

  // Serialize menu rebuilds when registration returns promises. Without removal,
  // keep a single menu with stable labels and callbacks that read live state.
  let menuIds = [], rebuilding = false, refresh = false, menuFailed = false;
  async function menu() {
    if (window !== window.top || !register || !write || !read || menuFailed) return;
    if (rebuilding) { refresh = true; return; }
    if (menuIds.length && !unregister) return;
    rebuilding = true;
    try {
      if (menuIds.length) await Promise.all(menuIds.map(id => unregister(id)));
      const commands = [['⚙ 打开设置', openSettings]];
      function item(title, key, next) {
        commands.push([title, () => save(key, next())]);
      }
      item(!unregister ? '切换本站启用状态' : disabled ? '在本站启用' : '在本站停用', siteKey, () => !disabled);
      for (const [id, label] of modes) {
        item((unregister && mode === id ? '✓ ' : '　') + label, 'mode', () => id);
      }
      item(unregister ? '悬停延时 ' + delay + ' 毫秒（点击切换）' : '切换悬停延时', 'delay',
        () => delays[(delays.indexOf(delay) + 1) % delays.length]);
      menuIds = await Promise.all(commands.map(([label, action]) => register(label, action)));
    } catch {
      // An unavailable menu must not break gestures or cause duplicate registrations.
      menuFailed = true;
      return;
    } finally {
      rebuilding = false;
    }
    if (refresh) { refresh = false; menu(); }
  }

  function applyPreference(key, value) {
    if (key === 'mode') mode = modes.has(value) ? value : 'hold';
    if (key === 'delay') delay = delays.includes(value) ? value : 800;
    if (key === siteKey) disabled = value === true;
  }

  function update(key, value) {
    applyPreference(key, value);
    bind();
    panel?.render();
    menu();
  }

  async function initialize() {
    const keys = ['mode', 'delay', siteKey];
    if (read) {
      try {
        const values = await Promise.all(keys.map(key => read(key)));
        keys.forEach((key, i) => applyPreference(key, values[i]));
      } catch {
        // Do not activate the default gesture when the site's opt-out is unknown.
        return;
      }
    }
    bind();
    menu();
    if (!subscribe) return;
    for (const key of keys) {
      try {
        await subscribe(key, (_, oldValue, value, remote) => {
          if (remote) update(key, value);
        });
      } catch { /* Other tabs can still refresh to pick up changes. */ }
    }
  }
  initialize();
})();
