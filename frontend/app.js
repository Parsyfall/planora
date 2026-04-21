import { API, setToken, redirectIfAuthenticated, fetchJson } from './auth.js';

redirectIfAuthenticated();

const state = { mode: 'login' };

const elements = {
  authForm: document.getElementById('authForm'),
  loginMode: document.getElementById('loginMode'),
  signupMode: document.getElementById('signupMode'),
  modeSlider: document.getElementById('modeSlider'),
  title: document.getElementById('title'),
  subtitle: document.getElementById('subtitle'),
  nameRow: document.getElementById('nameRow'),
  phoneField: document.getElementById('phoneField'),
  roleField: document.getElementById('roleField'),
  passwordHint: document.getElementById('passwordHint'),
  submitButton: document.getElementById('submitButton'),
  submitLabel: document.getElementById('submitLabel'),
  status: document.getElementById('status'),
  firstName: document.getElementById('firstName'),
  lastName: document.getElementById('lastName'),
  email: document.getElementById('email'),
  phone: document.getElementById('phone'),
  password: document.getElementById('password')
};

function setStatus(message, type = 'neutral') {
  if (!elements.status) return;
  elements.status.textContent = message;
  elements.status.className = `status status--${type}`;
}

function setMode(mode) {
  state.mode = mode;
  const isSignup = mode === 'signup';

  elements.loginMode?.classList.toggle('active', !isSignup);
  elements.signupMode?.classList.toggle('active', isSignup);
  elements.modeSlider?.classList.toggle('right', isSignup);
  elements.nameRow?.classList.toggle('hidden', !isSignup);
  elements.phoneField?.classList.toggle('hidden', !isSignup);
  elements.roleField?.classList.toggle('hidden', !isSignup);

  if (elements.title) elements.title.textContent = isSignup ? 'Creează un cont nou' : 'Bine ai revenit';
  if (elements.subtitle) elements.subtitle.textContent = isSignup
    ? 'Completează datele și începe să organizezi sau să participi la evenimente.'
    : 'Autentifică-te pentru a vedea invitațiile și evenimentele tale.';
  if (elements.submitLabel) elements.submitLabel.textContent = isSignup ? 'Creează cont' : 'Conectează-te';
  if (elements.passwordHint) elements.passwordHint.textContent = isSignup
    ? 'Folosește minimum 8 caractere.'
    : 'Introdu parola asociată contului tău.';

  setStatus(isSignup ? 'Completează toate câmpurile obligatorii.' : 'Introdu emailul și parola.', 'neutral');
}

function collectPayload() {
  const form = new FormData(elements.authForm);
  const payload = Object.fromEntries(form.entries());

  Object.keys(payload).forEach((key) => {
    if (typeof payload[key] === 'string') {
      payload[key] = payload[key].trim();
    }
  });

  return payload;
}

function validatePayload(payload) {
  if (!payload.email) return 'Emailul este obligatoriu.';
  if (!payload.password) return 'Parola este obligatorie.';

  if (state.mode === 'signup') {
    if (!payload.firstName) return 'Prenumele este obligatoriu.';
    if (!payload.lastName) return 'Numele este obligatoriu.';
    if (payload.password.length < 8) return 'Parola trebuie să aibă cel puțin 8 caractere.';
  }

  return '';
}

async function handleSubmit(event) {
  event.preventDefault();

  const payload = collectPayload();
  const error = validatePayload(payload);
  if (error) {
    setStatus(error, 'error');
    return;
  }

  const isSignup = state.mode === 'signup';
  const endpoint = isSignup ? '/auth/register' : '/auth/login';
  const body = isSignup
    ? payload
    : { email: payload.email, password: payload.password };

  if (elements.submitButton) elements.submitButton.disabled = true;
  setStatus(isSignup ? 'Se creează contul...' : 'Se verifică datele...', 'loading');

  try {
    const data = await fetchJson(`${API}${endpoint}`, {
      method: 'POST',
      body: JSON.stringify(body)
    });

    const token = data?.token || data?.accessToken;
    if (!token) {
      throw new Error('Serverul nu a returnat token-ul de autentificare.');
    }

    setToken(token);
    setStatus(isSignup ? 'Cont creat cu succes. Redirecționare...' : 'Autentificare reușită. Redirecționare...', 'success');
    window.setTimeout(() => {
      window.location.href = '/dashboard.html';
    }, 500);
  } catch (err) {
    setStatus(err.message || 'A apărut o eroare neașteptată.', 'error');
    if (elements.submitButton) elements.submitButton.disabled = false;
  }
}

elements.loginMode?.addEventListener('click', () => setMode('login'));
elements.signupMode?.addEventListener('click', () => setMode('signup'));
elements.authForm?.addEventListener('submit', handleSubmit);

setMode('login');
