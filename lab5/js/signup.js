const BUTTON_RESET_DELAY = 2000;
const LINE_EXTRA_WIDTH = 30;

class SignUpData {
  constructor(login, email, password, agreement) {
    this.login = login;
    this.email = email;
    this.password = password;
    this.agreement = agreement;
    this.createdAt = new Date();
  }

  get maskedPassword() {
    return '*'.repeat(this.password.length);
  }

  printToConsole() {
    const css = getComputedStyle(document.documentElement);
    const purple = css.getPropertyValue('--purple').trim();
    const dark = css.getPropertyValue('--black-dark').trim();

    const rows = [
      ['Логин', this.login],
      ['E-mail', this.email],
      ['Пароль', this.maskedPassword],
      ['Согласие на обработку', this.agreement ? 'да' : 'нет'],
      ['Дата отправки', this.createdAt.toLocaleString('ru-RU')],
    ];

    const width = Math.max(...rows.map(([name]) => name.length));
    const line = '─'.repeat(width + LINE_EXTRA_WIDTH);
    const body = rows
        .map(([name, value]) => `  ${name.padEnd(width)} │ ${value}`)
        .join('\n');

    console.log(
        `%c Frame %c Новая регистрация\n${line}\n${body}\n${line}`,
        `background: ${purple}; color: ${dark}; font-weight: bold; border-radius: 4px; padding: 2px 6px;`,
        `color: ${purple}; font-weight: bold;`
    );
  }
}


const form = document.getElementById('signup-form');
const button = form.querySelector('.form__submit');
const note = form.querySelector('.form__note');
const buttonText = button.textContent;

const fields = Array.from(form.querySelectorAll('input'));
const textFields = fields.filter((field) => field.type !== 'checkbox');

textFields.forEach((field) => {
  const hint = document.getElementById(`${field.name}-hint`);
  hint.dataset.default = hint.textContent;
});

function validateField(field) {
  const isValid = field.validity.valid;
  field.setAttribute('aria-invalid', String(!isValid));

  if (field.type === 'checkbox') {
    field.classList.toggle('form__checkbox-input--invalid', !isValid);
    return isValid;
  }

  field.classList.toggle('form__input--invalid', !isValid);
  field.classList.toggle('form__input--valid', isValid);

  const error = field.validity.patternMismatch ? field.title : field.validationMessage;
  const hint = document.getElementById(`${field.name}-hint`);
  hint.textContent = isValid ? 'Подходит' : error;
  hint.classList.toggle('form__hint--error', !isValid);
  hint.classList.toggle('form__hint--success', isValid);

  return isValid;
}

function resetField(field) {
  field.removeAttribute('aria-invalid');

  if (field.type === 'checkbox') {
    field.classList.remove('form__checkbox-input--invalid');
    return;
  }

  field.classList.remove('form__input--invalid', 'form__input--valid');
  const hint = document.getElementById(`${field.name}-hint`);
  hint.textContent = hint.dataset.default;
  hint.classList.remove('form__hint--error', 'form__hint--success');
}

form.addEventListener('input', (event) => {
  if (fields.includes(event.target)) {
    validateField(event.target);
  }
  note.textContent = '';
});

form.addEventListener('focusout', (event) => {
  const field = event.target;
  if (textFields.includes(field)) {
    validateField(field);
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const results = fields.map(validateField);
  if (results.includes(false)) {
    fields[results.indexOf(false)].focus();
    note.textContent = 'Исправьте отмеченные поля';
    return;
  }

  const user = new SignUpData(
      form.elements.login.value.trim(),
      form.elements.email.value.trim(),
      form.elements.password.value,
      form.elements.agreement.checked
  );

  user.printToConsole();

  button.textContent = 'Отправка…';
  button.disabled = true;

  try {
    const answer = await requestJson('/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user),
    });

    console.log('Ответ сервера:', answer);

    button.textContent = 'Готово!';
    form.reset();
    fields.forEach(resetField);
  } catch (error) {
    button.textContent = buttonText;
    button.disabled = false;
    note.textContent = error.message;
    return;
  }

  setTimeout(() => {
    button.textContent = buttonText;
    button.disabled = false;
  }, BUTTON_RESET_DELAY);
});