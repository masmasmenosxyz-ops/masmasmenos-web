// Formulario del panel de contacto: validación y estados hasta Send. No guarda lo que se escribe.
import { closePanel } from './panel.js';
import { sendMessage } from './contact-transport.js';

// PENDIENTE: cuánto se ve "Sent" antes de que el panel se cierre solo (lo define Rocío).
// Con null no se cierra solo.
const SENT_CLOSE_MS = null;

const LABELS = { idle: 'Send', sending: 'Sending...', sent: 'Sent', error: 'Try again' };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;

const form = document.querySelector('[data-contact-form]');
const panel = form.closest('[data-panel]');
const { email, message, privacy } = form.elements;
const send = form.querySelector('[data-contact-send]');
const label = form.querySelector('[data-contact-label]');
const emailError = form.querySelector('[data-contact-email-error]');
const failure = form.querySelector('[data-contact-failure]');
const sent = form.querySelector('[data-contact-sent]');

let state = 'idle';

const emailOk = () => email.validity.valid && EMAIL.test(email.value.trim());
const complete = () => emailOk() && message.value.trim() !== '' && privacy.checked;

function showEmailError(show) {
  if (show) email.setAttribute('aria-invalid', 'true');
  else email.removeAttribute('aria-invalid');
  emailError.textContent = show ? 'whoops! Invalid email' : '';
}

function updateSend() {
  send.disabled = state === 'sending' || state === 'sent' || !complete();
}

function setState(next) {
  state = next;
  form.dataset.state = next;
  label.textContent = LABELS[next];
  form.querySelectorAll('[data-contact-icon]').forEach((i) => { i.toggleAttribute('hidden', i.dataset.contactIcon !== next); });
  [email, message, privacy].forEach((el) => { el.disabled = next === 'sending' || next === 'sent'; });
  failure.innerHTML = next === 'error'
    ? 'Couldn’t send your message.<br><span>Try again, or write to masmasmenos.xyz@gmail.com.</span>' : '';
  sent.innerHTML = next === 'sent'
    ? '<p><strong>Message sent. Thanks.</strong></p><p>We’ll reply to your email as soon as possible.</p>' : '';
  updateSend();
}

// El error aparece solo al salir del campo, y se va cuando el email pasa a válido o queda vacío
email.addEventListener('blur', () => showEmailError(email.value.trim() !== '' && !emailOk()));
email.addEventListener('input', () => {
  if (email.value.trim() === '' || emailOk()) showEmailError(false);
});
form.addEventListener('input', updateSend);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (state === 'sending' || state === 'sent' || !complete()) return;
  const data = { email: email.value.trim(), message: message.value.trim() };
  setState('sending');
  try {
    await sendMessage(data);
  } catch {
    setState('error');
    return;
  }
  setState('sent');
  if (SENT_CLOSE_MS !== null) setTimeout(() => closePanel(panel), SENT_CLOSE_MS);
});

setState('idle'); // el navegador puede restaurar los campos al recargar
