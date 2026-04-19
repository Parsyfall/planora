import { redirectIfAuthenticated, setToken } from "./auth.js";

redirectIfAuthenticated();

const state = {
  mode: 'login',
  apiBaseUrl: `${window.location.origin}/api`
};

const elements = {
  title: document.getElementById('title'),
  subtitle: document.getElementById('subtitle'),
  loginMode: document.getElementById('loginMode'),
  signupMode: document.getElementById('signupMode'),
  modeSlider: document.getElementById('modeSlider'),
  authForm: document.getElementById('authForm'),
  nameRow: document.getElementById('nameRow'),
  phoneField: document.getElementById('phoneField'),
  roleField: document.getElementById('roleField'),
  submitButton: document.getElementById('submitButton'),
  submitLabel: document.getElementById('submitLabel'),
  status: document.getElementById('status'),
};

// Password toggle
const pwToggle = document.getElementById('pwToggle');
const passwordInput = document.getElementById('password');
if (pwToggle && passwordInput) {
  pwToggle.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    pwToggle.setAttribute('aria-label', isHidden ? 'Ascunde parola' : 'Arată parola');
  });
}

function setMode(mode) {
  state.mode = mode;
  const isSignup = mode === 'signup';

  elements.title.textContent = isSignup ? 'Creează cont' : 'Bine ai revenit';
  elements.subtitle.textContent = isSignup
    ? 'Completează datele pentru a crea contul tău Planora.'
    : 'Conectează-te la contul tău Planora.';

  elements.loginMode.classList.toggle('active', !isSignup);
  elements.signupMode.classList.toggle('active', isSignup);

  if (elements.modeSlider) {
    elements.modeSlider.classList.toggle('right', isSignup);
  }

  elements.nameRow.classList.toggle('hidden', !isSignup);
  elements.phoneField.classList.toggle('hidden', !isSignup);
  elements.roleField.classList.toggle('hidden', !isSignup);

  elements.submitLabel.textContent = isSignup ? 'Creează cont' : 'Conectează-te';
}

function setStatus(message, type = '') {
  elements.status.textContent = message;
  elements.status.className = `status ${type}`.trim();
}

function readForm() {
  const formData = new FormData(elements.authForm);
  return Object.fromEntries(formData.entries());
}

function validatePayload(payload) {
  if (!payload.email || !payload.password) {
    return 'Email și parolă sunt obligatorii.';
  }
  if (state.mode === 'signup') {
    if (!payload.firstName || !payload.lastName) {
      return 'Prenumele și numele sunt obligatorii la înregistrare.';
    }
    if (payload.password.length < 8) {
      return 'Parola trebuie să aibă minimum 8 caractere.';
    }
  }
  return '';
}

async function submitAuth(event) {
  event.preventDefault();
  const payload = readForm();
  const validationError = validatePayload(payload);

  if (validationError) {
    setStatus(validationError, 'error');
    return;
  }

  const endpoint = state.mode === 'signup' ? '/auth/register' : '/auth/login';
  const requestBody = state.mode === 'signup'
    ? payload
    : { email: payload.email, password: payload.password };

  setStatus('Se trimite cererea...', '');
  elements.submitButton.disabled = true;

  try {
    const response = await fetch(`${state.apiBaseUrl}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json().catch(() => ({ message: 'Răspuns invalid de la server.' }));

    if (!response.ok) {
      setStatus(data.message || 'Cererea a eșuat.', 'error');
      elements.submitButton.disabled = false;
      return;
    }

    if (data.token) {
      setToken(data.token);
      setStatus(state.mode === 'signup' ? 'Cont creat! Redirecționare...' : 'Autentificat! Redirecționare...', 'success');
      setTimeout(() => window.location.href = "/dashboard.html", 1500);
    } else {
      setStatus(state.mode === 'signup' ? 'Cont creat cu succes.' : 'Autentificare reușită.', 'success');
      elements.submitButton.disabled = false;
    }

  } catch (error) {
    setStatus('Backend-ul nu răspunde. Încearcă din nou.', 'error');
    elements.submitButton.disabled = false;
  }
}

elements.loginMode.addEventListener('click', () => setMode('login'));
elements.signupMode.addEventListener('click', () => setMode('signup'));
elements.authForm.addEventListener('submit', submitAuth);

setMode('login');
