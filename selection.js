(() => {
  const extension = browser;
  let bubble;
  let timer;
  let theme = 'system';
  function setTheme(value) {
    theme = value ?? 'system';
    if (bubble) bubble.dataset.theme = theme;
  }
  extension.storage.local.get({ theme }).then(value => setTheme(value.theme)).catch(() => {});
  extension.storage.onChanged.addListener(changes => {
    if (changes.theme) setTheme(changes.theme.newValue);
  });

  function dismiss() {
    clearTimeout(timer);
    bubble?.remove();
    bubble = null;
  }

  function render() {
    dismiss();
    const selection = window.getSelection();
    const text = selection?.toString().trim();
    if (!text || !selection.rangeCount) return;
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    if (!rect.width || rect.bottom < 0 || rect.top > innerHeight) return;

    const host = document.createElement('div');
    host.dataset.theme = theme;
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;';
    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = `
      .panel { color-scheme:light dark; box-sizing:border-box; max-width:min(340px,calc(100vw - 16px));
        background:#f7f9f8; color:#202826; border:1px solid #a5b3ad; border-radius:7px;
        padding:3px; font:13px system-ui; box-shadow:0 3px 12px #0003; }
      .actions { display:flex; gap:3px; }
      button { display:grid; place-items:center; width:32px; height:24px;
        padding:0; border:0; border-radius:4px; color:inherit; background:transparent; cursor:pointer; }
      button:hover, button[aria-pressed="true"] { background:#dceee6; color:#125242; }
      button:focus-visible { outline:2px solid #268268; outline-offset:-2px; }
      button:disabled { cursor:wait; }
      button[hidden] { display:none; }
      .copy { margin-left:auto; }
      .result { padding:5px; white-space:pre-wrap; overflow-wrap:anywhere; max-height:35vh; overflow:auto; }
      svg { width:18px; height:18px; fill:currentColor; }
      @media (prefers-color-scheme:dark) {
        :host(:not([data-theme="light"])) { --bg:#202624; --fg:#e5ebe8; --border:#596962; --hover:#344942; --accent:#b3edda; }
      }
      :host([data-theme="dark"]) { --bg:#202624; --fg:#e5ebe8; --border:#596962; --hover:#344942; --accent:#b3edda; }
      .panel { background:var(--bg,#f7f9f8); color:var(--fg,#202826); border-color:var(--border,#a5b3ad); }
      button:hover, button[aria-pressed="true"] { background:var(--hover,#dceee6); color:var(--accent,#125242); }
    `;
    const panel = document.createElement('div');
    panel.className = 'panel';
    const actions = document.createElement('div');
    actions.className = 'actions';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'copy';
    copy.hidden = true;
    copy.title = '复制译文';
    copy.setAttribute('aria-label', '复制译文');
    const ns = 'http://www.w3.org/2000/svg';
    const copyIcon = document.createElementNS(ns, 'svg');
    copyIcon.setAttribute('viewBox', '0 0 1024 1024');
    copyIcon.setAttribute('aria-hidden', 'true');
    const copyPath = document.createElementNS(ns, 'path');
    copyPath.setAttribute('d', 'M670.037333 283.818667H206.677333c-28.330667 0-51.2 22.869333-51.2 51.2V836.266667c0 28.330667 22.869333 51.2 51.2 51.2h463.530667c28.330667 0 51.2-22.869333 51.2-51.2V335.018667a51.370667 51.370667 0 0 0-51.370667-51.2z m-17.066666 535.381333H223.744V352.085333h429.397333V819.2z M794.965333 119.466667H342.186667c-18.773333 0-34.133333 15.36-34.133334 34.133333s15.36 34.133333 34.133334 34.133333h452.778666c12.458667 0 22.528 10.069333 22.528 22.528v509.269334c0 18.773333 15.36 34.133333 34.133334 34.133333s34.133333-15.36 34.133333-34.133333V210.261333C885.589333 160.085333 844.970667 119.466667 794.965333 119.466667z');
    copyIcon.append(copyPath);
    copy.append(copyIcon);
    let translation = '';
    const feedback = document.createElement('div');
    feedback.setAttribute('role', 'status');
    copy.addEventListener('mousedown', event => event.preventDefault());
    copy.addEventListener('click', async () => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(translation);
        } else {
          const field = document.createElement('textarea');
          field.value = translation;
          field.style.cssText = 'position:fixed;opacity:0;pointer-events:none;';
          shadow.append(field);
          try {
            field.select();
            if (!document.execCommand('copy')) throw new Error('copy failed');
          } finally {
            field.remove();
          }
        }
        feedback.textContent = '已复制';
      } catch {
        feedback.textContent = '复制失败';
      }
      if (bubble === host) position();
    });
    const output = document.createElement('div');
    output.setAttribute('role', 'status');
    output.className = 'result';
    output.hidden = true;
    panel.append(actions, output, feedback);
    shadow.append(style, panel);
    document.documentElement.append(host);
    bubble = host;

    function position() {
      const { width, height } = host.getBoundingClientRect();
      host.style.left = Math.max(8, Math.min(rect.left, innerWidth - width - 8)) + 'px';
      const top = rect.bottom + 8 + height <= innerHeight ? rect.bottom + 8 : rect.top - height - 8;
      host.style.top = Math.max(8, Math.min(top, innerHeight - height - 8)) + 'px';
    }
    async function run(direction, active) {
      copy.hidden = true;
      feedback.textContent = '';
      for (const button of actions.children) {
        if (button === copy) continue;
        button.disabled = true;
        button.setAttribute('aria-pressed', String(button === active));
      }
      output.hidden = false;
      output.textContent = '翻译中…';
      position();
      try {
        const result = await extension.runtime.sendMessage({ type: 'hymt-selection', text, direction });
        translation = result?.text ?? '';
        copy.hidden = !translation;
        output.textContent = result?.text ?? result?.error ?? '未收到译文。';
      } catch {
        output.textContent = '无法翻译，请重新载入网页后重试。';
      }
      for (const button of actions.children) button.disabled = false;
      if (bubble === host) position();
    }

    for (const [direction, shape, label] of [
      ['en-zh', 'M233.244444 785.066667c-5.688889-5.688889-17.066667-17.066667-17.066666-28.444445-5.688889-11.377778-5.688889-22.755556-5.688889-34.133333v-79.644445H130.844444v79.644445c0 39.822222 17.066667 85.333333 45.511112 113.777778s68.266667 45.511111 113.777777 45.511111h119.466667v-73.955556h-113.777778c-11.377778 0-22.755556 0-34.133333-5.688889-11.377778-5.688889-22.755556-11.377778-28.444445-17.066666zM773.688889 244.622222c17.066667 17.066667 22.755556 39.822222 22.755555 62.577778v79.644444h73.955556V307.2c0-45.511111-17.066667-85.333333-45.511111-113.777778s-68.266667-45.511111-113.777778-45.511111h-119.466667v73.955556h125.155556c22.755556-5.688889 39.822222 5.688889 56.888889 22.755555zM739.555556 460.8h-73.955556v85.333333H506.311111v278.755556h164.977778v125.155555H739.555556v-125.155555h170.666666v-284.444445h-170.666666V460.8z m-68.266667 290.133333h-96.711111v-136.533333h96.711111v136.533333z m164.977778-136.533333v136.533333H739.555556v-136.533333h96.711111zM347.022222 73.955556H273.066667L96.711111 517.688889H170.666667L221.866667 398.222222H398.222222l51.2 125.155556h79.644445L347.022222 73.955556zM250.311111 324.266667L312.888889 170.666667l62.577778 147.911111H250.311111z', '英文翻译成中文'],
      ['zh-en', 'M213.333333 640v85.333333a85.333333 85.333333 0 0 0 78.933334 85.12L298.666667 810.666667h128v85.333333H298.666667a170.666667 170.666667 0 0 1-170.666667-170.666667v-85.333333h85.333333z m554.666667-213.333333l187.733333 469.333333h-91.946666l-51.242667-128h-174.506667l-51.157333 128h-91.904L682.666667 426.666667h85.333333z m-42.666667 123.093333L672.128 682.666667h106.325333L725.333333 549.76zM341.333333 85.333333v85.333334h170.666667v298.666666H341.333333v128H256v-128H85.333333V170.666667h170.666667V85.333333h85.333333z m384 42.666667a170.666667 170.666667 0 0 1 170.666667 170.666667v85.333333h-85.333333V298.666667a85.333333 85.333333 0 0 0-85.333334-85.333334h-128V128h128zM256 256H170.666667v128h85.333333V256z m170.666667 0H341.333333v128h85.333334V256z', '中文翻译成英文'],
    ]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.title = label;
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', 'false');
      const icon = document.createElementNS(ns, 'svg');
      icon.setAttribute('viewBox', '0 0 1024 1024');
      icon.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', shape);
      icon.append(path);
      button.append(icon);
      button.addEventListener('mousedown', event => event.preventDefault());
      button.addEventListener('click', () => run(direction, button));
      actions.append(button);
    }
    actions.append(copy);
    position();
  }

  let selecting = false;
  function schedule() {
    clearTimeout(timer);
    if (!selecting) timer = setTimeout(render, 100);
  }
  document.addEventListener('pointerdown', event => {
    if (bubble && event.composedPath().includes(bubble)) return;
    selecting = true;
    dismiss();
  });
  window.addEventListener('pointerup', () => {
    if (!selecting) return;
    selecting = false;
    schedule();
  });
  window.addEventListener('pointercancel', () => { selecting = false; });
  document.addEventListener('selectionchange', schedule);
  window.addEventListener('scroll', event => {
    if (event.target === document) dismiss();
  }, { passive: true });
  window.addEventListener('resize', dismiss);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss();
  });
})();
