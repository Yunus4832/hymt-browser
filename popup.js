import { translate, defaults, apiURL } from './translate.js';

const extension = browser;
const get = id => document.getElementById(id);
const status = message => { get('status').textContent = message; };
const siteAccess = { origins: ['http://*/*', 'https://*/*'] };
const enableSelection = get('enable-selection');
extension.permissions.contains(siteAccess).then(granted => {
  enableSelection.hidden = granted;
}).catch(() => { enableSelection.hidden = false; });
enableSelection.onclick = async () => {
  try {
    const granted = await extension.permissions.request(siteAccess);
    enableSelection.hidden = granted;
    status(granted ? '划词已启用。刷新已打开的网页即可使用。' : '尚未授予网页访问权限。');
  } catch {
    status('无法请求网页权限，请检查扩展的站点访问设置。');
  }
};
let config = defaults;
try {
  config = await extension.storage.local.get(defaults);
} catch {
  status('无法读取设置，已使用默认值。');
}
for (const id of Object.keys(defaults)) get(id).value = config[id];

const themeButtons = [...get('theme').querySelectorAll('button')];
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  for (const button of themeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.theme === theme));
  }
}
setTheme('system');
try {
  const { theme } = await extension.storage.local.get({ theme: 'system' });
  setTheme(theme);
} catch {}
for (const button of themeButtons) {
  button.onclick = async () => {
    try {
      await extension.storage.local.set({ theme: button.dataset.theme });
      setTheme(button.dataset.theme);
    } catch {
      status('无法保存主题。');
    }
  };
}

get('selection').onclick = async () => {
  try {
    const [tab] = await extension.tabs.query({ active: true, currentWindow: true });
    const results = await extension.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: () => {
        const field = document.activeElement;
        if ((field instanceof HTMLTextAreaElement ||
             (field instanceof HTMLInputElement && field.type !== 'password')) &&
            field.selectionEnd > field.selectionStart) {
          return field.value.slice(field.selectionStart, field.selectionEnd);
        }
        return window.getSelection()?.toString() ?? '';
      },
    });
    const text = results.find(item => item.result?.trim())?.result;
    if (text) get('source').value = text;
    status(text ? '' : '当前网页没有选中文字。');
  } catch {
    status('此页面无法读取选区，可以手动粘贴原文。');
  }
};

get('settings').onsubmit = async event => {
  event.preventDefault();
  const next = Object.fromEntries(Object.keys(defaults).map(id => [id, get(id).value.trim()]));
  try {
    apiURL(next.endpoint);
    if (!next.model) throw new Error('请填写模型名称。');
    if (next.endpoint !== config.endpoint &&
        !confirm('将原文发送到 ' + new URL(next.endpoint).origin + ' 进行翻译？')) return;
    await extension.storage.local.set(next);
    config = next;
    status('设置已保存。');
  } catch (error) {
    status(error.message);
  }
};

get('translation').onsubmit = async event => {
  event.preventDefault();
  const text = get('source').value.trim();
  if (!text || get('translate').disabled) return;
  get('translate').disabled = true;
  get('copy').disabled = true;
  get('output').value = '';
  status('翻译中…');
  try {
    get('output').value = await translate(config, text, get('target').value);
    get('copy').disabled = false;
    status('');
  } catch (error) {
    status(error.message);
  } finally {
    get('translate').disabled = false;
  }
};

get('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(get('output').value);
    status('已复制。');
  } catch {
    get('output').select();
    status('请手动复制选中的译文。');
  }
};
