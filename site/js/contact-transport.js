// Envío del formulario de contacto a Formspree. Es el mismo formulario que usa la beta (contact-config.js).
// El endpoint es público, no es un secreto. Los envíos desde localhost y desde los previews son reales.
const FORM_ENDPOINT = 'https://formspree.io/f/mzezednb';
const TIMEOUT_MS = 20000;

// Resuelve si Formspree aceptó el mensaje y rechaza si falló.
export async function sendMessage({ email, message }) {
  const response = await fetch(FORM_ENDPOINT, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, message }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`form ${response.status}`);
  const result = await response.json();
  if (result.ok !== true && result.success !== true) throw new Error('form rejected');
}
