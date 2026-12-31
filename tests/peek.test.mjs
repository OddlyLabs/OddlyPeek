import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';

const local = resolve('node_modules/.browsers');
if (existsSync(local)) process.env.PLAYWRIGHT_BROWSERS_PATH ??= local;
const { chromium, firefox, webkit } = await import('playwright-core');
const source = readFileSync(new URL('../password-peek.user.js', import.meta.url), 'utf8');
const html = `<!doctype html><meta charset="utf-8"><title>Local fixture</title>
<style>body{padding:50px}input{display:block;margin:15px;width:250px;height:36px}</style>
<form><input id="a" name="a" type="PaSSword" value="sample-A" autocomplete="current-password">
<input id="b" name="b" type="password" value="sample-B" spellcheck="true">
<input id="other" type="text"><input id="off" type="password" disabled>
<button id="send">Go</button></form><div id="host"></div>
<script>
window.observed = [];
for (const name of ['submit','reset','beforeinput','input','change','keydown']) {
  document.addEventListener(name, event => {
    observed.push([name, document.querySelector('#a')?.type]);
    if (name === 'submit' || name === 'reset') event.preventDefault();
  }, true);
}
</script>`;

// Userscript manager simulation. Each page gets isolated storage and menu commands.
function manager() {
  // Capture a test-only handle to the real closed settings root.
  const attach = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (options) {
    const root = attach.call(this, options);
    if (options.mode === 'closed') window.settingsRoot = root;
    return root;
  };
  const storage = new Map(), menu = new Map(), listeners = new Map();
  let id = 0;
  window.GM_getValue = k => storage.get(k);
  window.GM_setValue = (k,v) => storage.set(k,v);
  window.GM_registerMenuCommand = (label, fn) => { menu.set(++id, {label,fn}); return id; };
  window.GM_unregisterMenuCommand = k => menu.delete(k);
  window.GM_addValueChangeListener = (k,fn) => listeners.set(k,fn);
  window.remote = (k,v) => listeners.get(k)(k, storage.get(k), v, true);
  window.choose = text => {
    const matches = [...menu.values()].filter(item => item.label.includes(text));
    if (matches.length !== 1 || menu.size !== 8) throw Error('Unexpected menu: ' + text);
    return matches[0].fn();
  };
}

for (const engine of [webkit, chromium, firefox]) {
  test(engine.name(), async t => {
    const browser = await engine.launch(engine === chromium ? {channel: 'chrome'} : {});
    t.diagnostic(browser.version());
    t.after(() => browser.close());
    const page = await browser.newPage({hasTouch: true});
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    // A cold WebKit process can take several seconds to paint its first frame.
    page.setDefaultTimeout(15000);
    // Run in the actual response, after about:blank has been replaced in child frames.
    const fixture = html.replace('<style>', () => '<script>(' + manager + ')();\n' + source + '</script><style>');
    await page.route('**/*', route => route.fulfill({contentType:'text/html', body: fixture}));
    const a = page.locator('#a'), b = page.locator('#b');
    const {keyboard, mouse} = page;
    const choose = label => page.evaluate(x => choose(x), label);
    const type = (field = a) => field.evaluate(e => e.type);
    const hold = async (field = a) => {
      await field.hover();
      await keyboard.down('Control');
      await mouse.down();
      // Allow the browser's default focus action and a deferred reveal to finish.
      await field.evaluate(() => new Promise(resolve => setTimeout(resolve, 0)));
    };
    const release = async () => { await mouse.up(); await keyboard.up('Control'); };
    const check = (name, fn) => t.test(name, async () => {
      await page.goto('http://peek.test/');
      await mouse.move(1, 1);
      try { await fn(); } finally { await release(); await keyboard.up('F8'); await keyboard.up('Alt'); }
      assert.deepEqual(errors.splice(0), []);
    });

    const control = selector => page.evaluateHandle(s => settingsRoot.querySelector(s), selector);
    const withManager = async (setup, headers = {}) => {
      const body = fixture.replace(source, () => '(' + setup + ')();\n' + source);
      await page.route('**/variant', route => route.fulfill({contentType:'text/html', body, headers}), {times:1});
      await page.goto('https://peek.test/variant');
    };

    await check('inactive or hidden ancestor, disabled fieldset and closed details cancel a reveal', async () => {
      await choose('单击');
      for (const [tag,attr] of [['div','hidden'],['div','inert'],['fieldset','disabled'],['details','open']]) {
        await a.evaluate((e,t) => {
          const box = document.createElement(t);
          if (t === 'details') box.open = true;
          e.replaceWith(box); box.append(e);
        }, tag);
        await a.click({timeout:60000}).catch(error => { throw new Error(tag + ' / ' + attr, {cause: error}); });
        assert.equal(await type(), 'text', attr);
        await a.evaluate((e,n) => e.parentNode.toggleAttribute(n), attr);
        assert.equal(await type(), 'password', attr);
        await a.evaluate(e => e.parentNode.replaceWith(e));
      }
    });

    await check('hide before print, history navigation and invalid form feedback', async () => {
      await choose('单击');
      for (const name of ['beforeprint','popstate','hashchange','invalid']) {
        await a.click();
        assert.equal(await type(), 'text');
        await a.evaluate((e,n) => {
          if (n === 'invalid') { e.setCustomValidity('demo'); e.checkValidity(); e.setCustomValidity(''); }
          else window.dispatchEvent(new Event(n));
        }, name);
        assert.equal(await type(), 'password', name);
      }
    });

    await check('settings fallback without constructable sheets or modal dialog', async () => {
      await withManager(() => {
        window.CSSStyleSheet = undefined;
        HTMLDialogElement.prototype.showModal = undefined;
      });
      await a.focus(); await choose('打开设置');
      const mode = await control('select');
      assert.equal(await mode.isVisible(), true);
      await keyboard.press('Shift+Tab');
      assert.equal(await page.evaluate(() => settingsRoot.activeElement.className), 'done');
      await keyboard.press('Tab');
      assert.equal(await page.evaluate(() => settingsRoot.activeElement.className), 'close');
      await mode.selectOption('click');
      await keyboard.press('Escape');
      await page.waitForFunction(() => !settingsRoot.host.isConnected);
      assert.ok(await a.evaluate(e => document.activeElement === e));
      await a.click(); assert.equal(await type(), 'text');
    });

    await check('rejected style adoption and modal calls leave a usable narrow panel', async () => {
      await withManager(() => {
        Object.defineProperty(ShadowRoot.prototype, 'adoptedStyleSheets', {
          set() { throw new Error('not supported'); },
        });
        HTMLDialogElement.prototype.showModal = () => { throw new Error('not available'); };
      });
      await page.setViewportSize({width:320, height:480});
      try {
        await page.addStyleTag({content:'html > div,button,select,dialog{display:none!important}'});
        await a.focus(); await choose('打开设置'); await choose('打开设置');
        await (await control('select')).selectOption('hover');
        const dialog = await control('dialog');
        assert.ok(await dialog.evaluate(d => d.clientWidth > 0 && d.scrollWidth <= d.clientWidth &&
          d.offsetHeight <= innerHeight && getComputedStyle(d).borderRadius === '16px'));
        await (await control('.done')).click();
        assert.ok(await a.evaluate(e => !settingsRoot.host.isConnected && document.activeElement === e));
        await choose('打开设置');
        await (await control('.close')).click();
        assert.ok(await page.evaluate(() => !settingsRoot.host.isConnected));
      } finally { await page.setViewportSize({width:1280,height:720}); }
    });

    await check('async manager honors site opt-out during load, persists changes and handles rejection', async () => {
      await withManager(() => {
        const get = GM_getValue, set = GM_setValue;
        set('off:' + location.origin, true);
        const ready = new Promise(resolve => { window.loadPrefs = resolve; });
        window.GM = {
          async getValue(key) { await ready; return get(key); },
          async setValue(key, value) {
            if (value === 'hover') throw new Error('full');
            set(key, value);
          },
          registerMenuCommand: async (...args) => GMregister(...args),
          unregisterMenuCommand: async id => GMunregister(id),
          addValueChangeListener: async (...args) => GMlisten(...args),
        };
        const GMregister = GM_registerMenuCommand, GMunregister = GM_unregisterMenuCommand;
        const GMlisten = GM_addValueChangeListener;
        for (const name of Object.keys(GM)) delete window['GM_' + name];
      });
      await hold(); assert.equal(await type(), 'password'); await release();
      await page.evaluate(() => loadPrefs());
      await hold(); assert.equal(await type(), 'password'); await release();
      await choose('本站启用'); await choose('单击');
      await a.click(); assert.equal(await type(), 'text');
      await choose('打开设置');
      const mode = await control('select');
      await mode.selectOption('hover');
      assert.equal(await mode.inputValue(), 'click');
      assert.equal(await (await control('[role=status]')).textContent(), '保存失败');
      await page.evaluate(() => remote('mode','keyboard'));
      assert.equal(await mode.inputValue(), 'keyboard');
    });

    await check('unreadable site preference never activates a default gesture', async () => {
      await withManager(() => {
        window.GM_getValue = async key => {
          if (key.startsWith('off:')) throw new Error('unavailable');
        };
      });
      await hold(); assert.equal(await type(), 'password'); await release();
      await a.focus(); await keyboard.down('Alt'); await keyboard.down('F8');
      assert.equal(await type(), 'password');
    });

    await check('queued settings persist in order on pages blocking inline styles', async () => {
      await withManager(() => {
        const set = GM_setValue;
        window.GM_setValue = async (key, value) => {
          if (value === 'double') await new Promise(resolve => { window.finishFirst = resolve; });
          set(key, value);
        };
      }, {'Content-Security-Policy': "style-src 'none'"});
      await choose('打开设置');
      assert.ok(await (await control('dialog')).evaluate(d => getComputedStyle(d).borderRadius === '16px'));
      const mode = await control('select');
      await mode.selectOption('double'); await mode.selectOption('click');
      await page.evaluate(() => finishFirst());
      await page.waitForFunction(() => GM_getValue('mode') === 'click');
      assert.equal(await mode.inputValue(), 'click');
      await (await control('.done')).click();
      await a.click(); assert.equal(await type(), 'text');
    });

    await check('missing event signal support leaves no stale gesture or session listeners', async () => {
      await withManager(() => {
        window.AbortController = undefined;
        const add = window.addEventListener, remove = window.removeEventListener;
        window.active = new Map();
        // Track the script's boolean capture registrations by callback identity.
        // Playwright installs separate hit-target listeners with an options object.
        window.addEventListener = function(name, fn, options) {
          if (options === true) {
            if (!active.has(name)) active.set(name, new Set());
            active.get(name).add(fn);
          }
          return add.call(this, name, fn, options);
        };
        window.removeEventListener = function(name, fn, options) {
          if (options === true) active.get(name)?.delete(fn);
          return remove.call(this, name, fn, options);
        };
      });
      const counts = () => page.evaluate(() => Object.fromEntries([...active]
        .filter(([,set]) => set.size).map(([name,set]) => [name,set.size])));
      assert.deepEqual(await counts(), {keydown:1, pointerdown:1});
      await hold(); assert.equal(await type(), 'text');
      assert.equal((await counts()).beforeprint, 1);
      await release();
      assert.equal(await type(), 'password');
      assert.deepEqual(await counts(), {keydown:1, pointerdown:1});
      await choose('单击'); await a.click(); assert.equal(await type(), 'text');
      await choose('本站停用');
      assert.deepEqual(await counts(), {});
      await a.click(); assert.equal(await type(), 'password');
    });

    await check('menu remains usable when unregister and storage notifications are missing', async () => {
      await withManager(() => {
        window.GM_unregisterMenuCommand = undefined;
        window.GM_addValueChangeListener = undefined;
      });
      await choose('单击'); await a.click(); assert.equal(await type(), 'text');
      await choose('打开设置');
      assert.equal(await (await control('select')).inputValue(), 'click');
      await (await control('.done')).click();
    });

    await check('clicking the site reveal button never arms a second timeout', async () => {
      await a.evaluate(e => {
        const toggle = document.createElement('button');
        toggle.type = 'button'; toggle.id = 'eye'; toggle.textContent = 'eye';
        toggle.onclick = () => { e.type = e.type === 'text' ? 'password' : 'text'; };
        e.after(toggle);
      });
      await choose('单击');
      await page.locator('#eye').click(); await a.click(); await keyboard.press('Escape');
      assert.equal(await type(), 'text');
      await page.locator('#eye').click(); assert.equal(await type(), 'password');
      await a.click(); assert.equal(await type(), 'text');
      await a.evaluate(e => { e.type = 'password'; });
      assert.equal(await type(), 'password');
    });

    await check('settings open once, mask the active field, save and sync, and close with Esc', async () => {
      await choose('单击'); await a.click();
      assert.equal(await type(), 'text');
      await choose('打开设置');
      assert.equal(await type(), 'password');
      const dialog = await control('dialog');
      await choose('打开设置');
      assert.ok(await dialog.evaluate(d => d.open && d === settingsRoot.querySelector('dialog')));
      assert.equal(await dialog.evaluate(d => settingsRoot.getElementById(d.getAttribute('aria-labelledby')).textContent),
        'OddlyPeek 密码暂显设置');
      const mode = await control('select');
      const delay = await control('select[aria-label="悬停延时"]');
      assert.equal(await mode.inputValue(), 'click');
      assert.equal(await delay.isVisible(), false);
      await mode.selectOption('hover');
      assert.ok(await delay.isVisible());
      await delay.selectOption('1200');
      assert.deepEqual(await page.evaluate(() => [GM_getValue('mode'),GM_getValue('delay')]), ['hover',1200]);
      await page.evaluate(() => remote('mode','double'));
      assert.equal(await mode.inputValue(), 'double');
      assert.equal(await delay.isVisible(), false);
      await keyboard.press('Escape');
      await page.waitForFunction(() => !settingsRoot.host.isConnected);
      await a.dblclick();
      assert.equal(await type(), 'text');
    });

    await check('site preference survives gesture reset, panel reopens and Done dismisses', async () => {
      await choose('打开设置');
      const toggle = await control('[role=switch]');
      await toggle.click();
      await (await control('select')).selectOption('hover');
      await (await control('select[aria-label="悬停延时"]')).selectOption('2000');
      await (await control('.reset')).click();
      assert.equal(await toggle.getAttribute('aria-checked'), 'false');
      assert.deepEqual(await page.evaluate(() => [GM_getValue('mode'), GM_getValue('delay'),
        GM_getValue('off:' + location.origin)]), ['hold',800,true]);
      await (await control('.done')).click();
      await page.waitForFunction(() => !settingsRoot.host.isConnected);
      await hold(); assert.equal(await type(), 'password'); await release();
      await choose('打开设置');
      await (await control('[role=switch]')).click();
      await (await control('.close')).click();
      await hold(); assert.equal(await type(), 'text');
    });

    await check('narrow dark panel isolates styles and handles storage errors', async () => {
      await page.setViewportSize({width:320, height:480});
      await page.emulateMedia({colorScheme:'dark'});
      try {
        await page.addStyleTag({content:'dialog,button,select{display:none!important}'});
        await choose('打开设置');
        const mode = await control('select');
        await mode.selectOption('hover');
        const dialog = await control('dialog');
        assert.ok(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth && d.offsetHeight <= innerHeight));
        await page.evaluate(() => { window.GM_setValue = () => { throw Error('full'); }; });
        await mode.selectOption('click');
        assert.equal(await mode.inputValue(), 'hover');
        assert.equal(await (await control('[role=status]')).textContent(), '保存失败');
        await (await control('.done')).click();
        await page.waitForFunction(() => !settingsRoot.host.isConnected);
      } finally {
        await page.setViewportSize({width:1280, height:720});
        await page.emulateMedia({colorScheme:'light'});
      }
    });

    await check('default ignores ordinary clicks, focus and scripted gestures', async () => {
      await a.dblclick();
      await a.evaluate(e => e.dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true, ctrlKey: true, isPrimary: true, button: 0,
      })));
      assert.equal(await type(), 'password');
      await hold(page.locator('#other'));
      assert.equal(await type(page.locator('#other')), 'text');
      await release();
      await hold(page.locator('#off'));
      assert.equal(await type(page.locator('#off')), 'password');
    });

    await check('hold ends on either release or exit and restores exact attributes', async () => {
      const before = await a.evaluate(e => e.outerHTML);
      await hold();
      assert.equal(await type(), 'text');
      assert.equal(await a.getAttribute('spellcheck'), 'false');
      await keyboard.up('Control');
      assert.equal(await a.evaluate(e => e.outerHTML), before);
      await mouse.up();
      await hold(b);
      assert.equal(await type(b), 'text');
      await mouse.up();
      assert.equal(await type(b), 'password');
      assert.equal(await b.getAttribute('spellcheck'), 'true');
      await keyboard.up('Control');
      await hold();
      await mouse.move(1, 1);
      assert.equal(await type(), 'password');
      assert.deepEqual(await page.evaluate(() => observed.filter(([n]) => ['input','change'].includes(n))), []);
    });

    await check('holding an already focused field respects blur and early cancellation', async () => {
      await a.focus();
      await hold();
      assert.equal(await type(), 'text');
      assert.ok(await a.evaluate(e => e === document.activeElement));
      await b.focus();
      assert.equal(await type(), 'password');
      await release();
      await a.focus();
      await a.evaluate(e => e.addEventListener('pointerdown', event => {
        e.dispatchEvent(new PointerEvent('pointercancel', {pointerId: event.pointerId, bubbles: true}));
      }, {once:true}));
      await hold();
      assert.equal(await type(), 'password');
    });

    await check('keyboard preserves focus, selection, value and hides before typing', async () => {
      await a.focus();
      await a.evaluate(e => e.setSelectionRange(1,4,'backward'));
      await keyboard.down('Alt');
      await keyboard.down('F8');
      assert.equal(await type(), 'text');
      await keyboard.up('F8');
      assert.equal(await type(), 'password');
      await keyboard.up('Alt');
      assert.deepEqual(await a.evaluate(e => [e === document.activeElement, e.selectionStart, e.selectionEnd,
        e.selectionDirection, e.value]), [true, 1, 4, 'backward', 'sample-A']);
      await choose('单击');
      await a.click();
      await page.evaluate(() => { observed.length = 0; });
      await keyboard.type('q');
      assert.equal(await type(), 'password');
      assert.deepEqual(await page.evaluate(() => observed),
        [['keydown','password'],['beforeinput','password'],['input','password']]);
    });

    await check('double click toggles, supports dynamic fields and restores on blur', async () => {
      await choose('双击');
      await a.click();
      assert.equal(await type(), 'password');
      await a.dblclick();
      assert.equal(await type(), 'text');
      await a.dblclick();
      assert.equal(await type(), 'password');
      await page.evaluate(() => {
        const input = document.createElement('input');
        document.body.append(input);
        input.type = 'password'; input.id = 'new';
      });
      const added = page.locator('#new');
      await added.dblclick();
      assert.equal(await type(added), 'text');
      await b.focus();
      assert.equal(await type(added), 'password');
    });

    await check('only one visible, Escape, Enter, reset and submit close early', async () => {
      await choose('单击');
      await a.click(); await b.click();
      assert.equal(await type(), 'password');
      assert.equal(await type(b), 'text');
      await keyboard.press('Escape');
      assert.equal(await type(b), 'password');
      for (const action of ['requestSubmit','reset','Enter']) {
        await a.click();
        assert.equal(await type(), 'text');
        if (action === 'Enter') await keyboard.press('Enter');
        else await a.evaluate((e, method) => e.form[method](), action);
        assert.equal(await type(), 'password');
      }
      assert.deepEqual(await page.evaluate(() => observed.filter(([n]) => ['submit','reset'].includes(n))),
        [['submit','password'],['reset','password'],['submit','password']]);
    });

    await check('mode and site changes cancel pending or active work', async () => {
      await choose('单击'); await a.click();
      await choose('本站停用');
      assert.equal(await type(), 'password');
      await a.click(); await keyboard.down('Alt'); await keyboard.down('F8');
      assert.equal(await type(), 'password');
      await keyboard.up('F8'); await keyboard.up('Alt');
      await choose('本站启用'); await a.click();
      assert.equal(await type(), 'text');
      await page.evaluate(() => remote('mode','keyboard'));
      assert.equal(await type(), 'password');
      await a.click();
      assert.equal(await type(), 'password');
    });

    await check('site type updates win and detached subtrees are restored', async () => {
      await choose('单击'); await a.click();
      await a.evaluate(e => { e.type = 'search'; e.spellcheck = true; });
      assert.equal(await type(), 'search');
      assert.equal(await a.getAttribute('spellcheck'), 'true');
      await b.click();
      assert.equal(await type(b), 'text');
      await b.evaluate(e => { window.detached = e; e.form.remove(); });
      assert.equal(await page.evaluate(() => detached.type), 'password');
    });

    await check('open shadow root and non-composed form events', async () => {
      await page.evaluate(() => {
        const root = document.querySelector('#host').attachShadow({mode:'open'});
        root.innerHTML = '<form><input type=password id=inner><input id=neighbor></form>';
        root.addEventListener('submit', event => event.preventDefault());
      });
      await choose('单击');
      const inner = page.locator('#inner');
      await inner.click();
      assert.equal(await type(inner), 'text');
      await inner.evaluate(e => e.form.requestSubmit());
      assert.equal(await type(inner), 'password');
      await inner.click();
      assert.equal(await type(inner), 'text');
      await page.locator('#neighbor').focus();
      assert.equal(await type(inner), 'password');
    });

    await check('same-origin frames work, third-party frames are skipped', async () => {
      for (const host of ['peek','thirdparty']) {
        await page.evaluate(host => {
          const frame = document.createElement('iframe');
          frame.src = 'http://' + host + '.test/frame'; frame.id = host;
          document.body.append(frame);
        }, host);
        const inner = page.frameLocator('#' + host).locator('#a');
        await hold(inner);
        assert.equal(await type(inner), host === 'peek' ? 'text' : 'password');
        await release();
        assert.equal(await type(inner), 'password');
      }
    });

    await check('lifecycle events clear visible text', async () => {
      await choose('单击');
      for (const name of ['blur','pagehide','visibilitychange','scroll','beforeinput']) {
        await a.click();
        assert.equal(await type(), 'text');
        await page.evaluate(name => {
          const target = name === 'visibilitychange' ? document : window;
          target.dispatchEvent(new Event(name));
        }, name);
        assert.equal(await type(), 'password');
      }
    });

    await check('touch requires opt-in and repeated taps toggle', async () => {
      await a.tap();
      assert.equal(await type(), 'password');
      await choose('单击');
      await a.tap();
      assert.equal(await type(), 'text');
      await a.tap();
      assert.equal(await type(), 'password');
    });

    await check('same-task form removal and reinsertion restores the original node', async () => {
      await choose('单击'); await a.click();
      assert.equal(await type(), 'text');
      await a.evaluate(e => {
        const form = e.form;
        form.remove();
        document.body.prepend(form);
      });
      assert.equal(await type(), 'password');
      assert.equal(await a.getAttribute('spellcheck'), null);
    });

    await check('without manager APIs: prefilled fields reveal without value access', async () => {
      await page.route('**/bare', route => route.fulfill({contentType:'text/html', body:
        '<!doctype html><script>' + source + '</script><input id="a" type="password" autocomplete="current-password">'}));
      await page.goto('https://peek.test/bare');
      await a.evaluate(e => {
        e.value = 'demo-only';
        Object.defineProperty(e, 'value', {
          get() { throw Error('Script read value'); },
          set() { throw Error('Script wrote value'); },
        });
      });
      await hold();
      assert.equal(await type(), 'text');
      await release();
      assert.equal(await type(), 'password');
      assert.equal(await a.evaluate(e => Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').get.call(e)), 'demo-only');
    });

    await check('visible text expires after five seconds', async () => {
      await choose('单击'); await a.click();
      assert.equal(await type(), 'text');
      await page.waitForFunction(() => document.querySelector('#a').type === 'password', null, {timeout:6500});
    });

    // Install the clock last so all other checks use the real browser clock.
    await check('hover re-entry has a full fresh delay and no stale callback', async () => {
      const start = new Date('2026-01-01T00:00:00Z');
      await page.clock.install({time:start});
      await page.clock.pauseAt(new Date(start.getTime() + 60000));
      await choose('鼠标悬停');
      await page.evaluate(() => remote('delay',400));
      await a.hover(); await page.clock.runFor(240);
      await mouse.move(1, 1); await a.hover(); await page.clock.runFor(200);
      assert.equal(await type(), 'password');
      await page.clock.runFor(199);
      assert.equal(await type(), 'password');
      await page.clock.runFor(1);
      assert.equal(await type(), 'text');
      await page.clock.resume();
      await a.evaluate(e => e.addEventListener('pointerout', () => { window.exitType = e.type; }, {once:true}));
      await page.locator('#other').hover();
      await page.waitForFunction(() => window.exitType !== undefined, null, {polling:20});
      assert.equal(await page.evaluate(() => window.exitType), 'password');
      assert.equal(await type(), 'password');
      await a.hover(); await keyboard.press('Escape'); await page.waitForTimeout(480);
      assert.equal(await type(), 'password');
    });
  });
}
