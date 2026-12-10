import { defaults, translate } from './translate.js';

const extension = browser;
const menuId = 'hymt-selection';

extension.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.type !== 'hymt-selection' || !sender.tab ||
      typeof message.text !== 'string' || !message.text.trim()) return;
  const direction = message.direction === 'en-zh' ? ['English', '中文']
    : message.direction === 'zh-en' ? ['中文', 'English'] : null;
  if (!direction) return;
  const [source, target] = direction;
  extension.storage.local.get(defaults)
    .then(config => translate(config, message.text, target, source))
    .then(text => respond({ text }), error => respond({ error: error.message }));
  return true;
});

extension.runtime.onInstalled.addListener(() => {
  extension.contextMenus.create({
    id: menuId,
    title: 'hymt：翻译选中文本',
    contexts: ['selection'],
    documentUrlPatterns: ['http://*/*', 'https://*/*'],
  });
});

function showResult(requestId, text, create) {
  const id = 'hymt-result';
  let host = document.getElementById(id);
  if (!create) {
    if (host?.dataset.request === requestId) {
      host.shadowRoot.querySelector('p').textContent = text;
    }
    return;
  }
  host?.remove();
  host = document.createElement('div');
  host.id = id;
  host.dataset.request = requestId;
  host.style.cssText = 'all:initial;position:fixed;inset:auto 16px 16px auto;z-index:2147483647;width:min(360px,calc(100vw - 32px));';
  const root = host.attachShadow({ mode: 'open' });
  const panel = document.createElement('section');
  panel.style.cssText = 'background:#f7f9f8;color:#202826;border:1px solid #a5b3ad;border-radius:8px;padding:12px;font:14px system-ui;box-shadow:0 4px 18px #0003;';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label', '关闭译文');
  close.style.cssText = 'float:right;cursor:pointer;';
  close.onclick = () => host.remove();
  const title = document.createElement('strong');
  title.textContent = 'hymt · 中文';
  const result = document.createElement('p');
  result.setAttribute('role', 'status');
  result.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;max-height:40vh;overflow:auto;margin:8px 0 0;';
  result.textContent = text;
  panel.append(close, title, result);
  root.append(panel);
  document.documentElement.append(host);
}

extension.contextMenus.onClicked.addListener(async (info, tab) => {
  const text = info.selectionText?.trim();
  if (info.menuItemId !== menuId || !text || tab?.id == null) return;
  const requestId = crypto.randomUUID();
  const target = { tabId: tab.id };
  const show = (message, create = false) => extension.scripting.executeScript({
    target, func: showResult, args: [requestId, message, create],
  });
  try {
    await show('翻译中…', true);
  } catch {
    return; // Restricted pages may reject script injection.
  }
  let message;
  try {
    message = await translate(await extension.storage.local.get(defaults), text, '中文');
  } catch (error) {
    message = error.message;
  }
  await show(message).catch(() => {}); // The tab may have navigated or closed.
});
