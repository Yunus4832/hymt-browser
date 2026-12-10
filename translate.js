export const defaults = {
  endpoint: 'http://127.0.0.1:8000/v1',
  model: 'tencent/Hy-MT2-1.8B-GGUF',
  key: 'local-hymt2',
};

export function apiURL(endpoint) {
  const url = new URL(endpoint);
  if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(url.hostname) ||
      url.username || url.password || url.search || url.hash) {
    throw new Error('API 地址必须是本机 HTTP 地址，例如 http://127.0.0.1:8000/v1。');
  }
  url.pathname = url.pathname.replace(/\/+$/, '') + '/chat/completions';
  return url;
}

export async function translate(config, text, target, source = '') {
  const url = apiURL(config.endpoint);
  const headers = { 'Content-Type': 'application/json' };
  if (config.key) headers.Authorization = 'Bearer ' + config.key;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(120000),
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: '你是一个专注、准确、自然的翻译引擎。' },
          { role: 'user', content: '请将以下文本' + (source ? '从' + source : '') + '翻译为' + target + '。只输出译文。\n\n' + text },
        ],
        temperature: 0.3,
        top_p: 0.6,
        max_tokens: 1024,
      }),
    });
  } catch (error) {
    throw new Error(error.name === 'TimeoutError' ? '翻译超时。' : '无法连接本地服务，请检查容器和 API 地址。');
  }
  if (!response.ok) {
    throw new Error('本地服务返回 HTTP ' + response.status +
      (response.status === 401 ? '，请检查 API 密钥。' : response.status === 503 ? '，模型可能还在加载。' : '。'));
  }
  const data = await response.json();
  const result = data.choices?.[0]?.message?.content;
  if (typeof result !== 'string' || !result.trim()) throw new Error('本地服务未返回译文。');
  return result.trim();
}
