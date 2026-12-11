export const defaults = {
  endpoint: '',
  model: '',
  key: '',
  systemPrompt: 'Translate faithfully and naturally. Preserve formatting. Output only the translation.',
};

export function apiURL(endpoint) {
  if (!endpoint) throw new Error('请先在服务设置中填写 API 地址。');
  const url = URL.parse(endpoint);
  if (!url || !['http:', 'https:'].includes(url.protocol) ||
      url.username || url.password || url.search || url.hash) {
    throw new Error('请输入 HTTP 或 HTTPS API 基础地址，不含凭据、查询或片段。');
  }
  url.pathname = url.pathname.replace(/\/+$/, '') + '/chat/completions';
  return url;
}

export async function translate(config, text, target, source = '') {
  const url = apiURL(config.endpoint);
  if (!config.model) throw new Error('请先在服务设置中填写模型名称。');
  const headers = { 'Content-Type': 'application/json' };
  if (config.key) headers.Authorization = 'Bearer ' + config.key;
  const messages = [];
  const systemPrompt = config.systemPrompt ?? defaults.systemPrompt;
  if (systemPrompt.trim()) messages.push({ role: 'system', content: systemPrompt });
  messages.push({
    role: 'user',
    content: 'Translate the following text ' + (source ? 'from ' + source + ' ' : '') +
      'to ' + target + '. Output only the translation.\n\n' + text,
  });
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(120000),
      body: JSON.stringify({
        model: config.model,
        messages,
      }),
    });
  } catch (error) {
    throw new Error(error.name === 'TimeoutError' ? '翻译超时。' : '无法连接翻译服务，请检查 API 地址和网络。');
  }
  if (!response.ok) {
    throw new Error('翻译服务返回 HTTP ' + response.status +
      (response.status === 401 ? '，请检查 API 密钥。' : response.status === 503 ? '，模型可能还在加载。' : '。'));
  }
  const data = await response.json();
  const result = data.choices?.[0]?.message?.content;
  if (typeof result !== 'string' || !result.trim()) throw new Error('翻译服务未返回译文。');
  return result.trim();
}
