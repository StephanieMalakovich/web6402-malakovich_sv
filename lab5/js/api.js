const API_URL = 'http://localhost:8000';

const REQUEST_TIMEOUT = 8000;

async function requestJson(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
  } catch (error) {
    if (error.name === 'TimeoutError') {
      throw new Error('Сервер не отвечает');
    }
    throw new Error('Сервер недоступен');
  }

  if (!response.ok) {
    throw new Error(`Ошибка сервера: ${response.status}`);
  }

  try {
    const json = await response.json();
    return json.data;
  } catch {
    throw new Error('Неверный ответ сервера');
  }
}
