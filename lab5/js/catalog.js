const REFRESH_INTERVAL = 5 * 60 * 1000;
const MAX_RATING = 5;

const CACHE_KEY = 'topFilms';

const tableBody = document.querySelector('.data-table__body');
const statusLine = document.querySelector('.data-table__status');

let hasData = false;
let isLoading = false;

function setStatus(text, state) {
  statusLine.textContent = text;
  statusLine.className = `data-table__status data-table__status--${state}`;
}

function createCell(...modifiers) {
  const cell = document.createElement('td');
  cell.className = ['data-table__td', ...modifiers.map((m) => `data-table__td--${m}`)].join(' ');
  return cell;
}

function createFilmRow(film) {
  const row = document.createElement('tr');
  row.className = 'data-table__row';

  const titleCell = createCell('left');
  const poster = document.createElement('img');
  poster.className = 'data-table__poster';
  poster.src = `../images/${film.poster}`;
  poster.alt = `Постер: ${film.title}`;
  titleCell.append(poster, film.title);

  const ratingCell = createCell('center', 'rating');
  const rating = Math.min(Math.max(Number(film.rating) || 0, 0), MAX_RATING);
  ratingCell.textContent = '★'.repeat(rating);
  ratingCell.title = `${rating} из ${MAX_RATING}`;

  const yearCell = createCell('right');
  yearCell.textContent = film.year;

  row.append(titleCell, ratingCell, yearCell);
  return row;
}

function showMessage(text, withRetryButton = false) {
  const row = document.createElement('tr');
  const cell = createCell('message');
  cell.colSpan = 3;

  const message = document.createElement('p');
  message.className = 'data-table__message-text';
  message.textContent = text;
  cell.append(message);

  if (withRetryButton) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'button button--light';
    retry.textContent = 'Повторить';
    retry.addEventListener('click', loadTopFilms);
    cell.append(retry);
  }

  row.append(cell);
  tableBody.replaceChildren(row);
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function showFilms(films, savedAt) {
  tableBody.replaceChildren(...films.map(createFilmRow));
  hasData = true;
  setStatus(
      `Обновлено в ${formatTime(savedAt)}, следующее обновление в ${formatTime(savedAt + REFRESH_INTERVAL)}`,
      'ok'
  );
}

function saveCache(films, savedAt) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ films, savedAt }));
  } catch {
  }
}

function readCache() {
  try {
    const cache = JSON.parse(sessionStorage.getItem(CACHE_KEY));
    return Array.isArray(cache?.films) && typeof cache.savedAt === 'number' ? cache : null;
  } catch {
    return null;
  }
}

async function loadTopFilms() {
  if (isLoading) {
    return;
  }
  isLoading = true;
  setStatus('Обновляем данные…', 'loading');

  try {
    const films = await requestJson('/top-films');

    if (!Array.isArray(films) || films.length === 0) {
      throw new Error('Сервер прислал пустой список');
    }

    const savedAt = Date.now();
    showFilms(films, savedAt);
    saveCache(films, savedAt);
  } catch (error) {
    console.error('Не удалось загрузить топ месяца:', error);

    if (hasData) {
      setStatus(`Не удалось обновить: ${error.message}. Показаны прошлые данные`, 'error');
    } else {
      showMessage(`Не удалось загрузить топ месяца: ${error.message}`, true);
      setStatus('Нет связи с сервером', 'error');
    }
  } finally {
    isLoading = false;
  }
}

function start() {
  const cache = readCache();
  const age = cache ? Date.now() - cache.savedAt : Infinity;

  if (age < REFRESH_INTERVAL) {
    showFilms(cache.films, cache.savedAt);
    setTimeout(() => {
      loadTopFilms();
      setInterval(loadTopFilms, REFRESH_INTERVAL);
    }, REFRESH_INTERVAL - age);
  } else {
    loadTopFilms();
    setInterval(loadTopFilms, REFRESH_INTERVAL);
  }
}

start();