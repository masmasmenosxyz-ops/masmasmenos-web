// Google Analytics: carga solo si la persona elige Yes en el panel de cookies (js/panel.js).
// Es la misma propiedad que usa la landing. Fuera de masmasmenos.com no mide, para no contar los previews ni localhost.
const MEASUREMENT_ID = 'G-ZSB0ES5SCW';
const HOSTS = ['masmasmenos.com', 'www.masmasmenos.com'];

let loaded = false;

function gtag() { window.dataLayer.push(arguments); } // gtag.js necesita el objeto arguments, no un array

function start() {
  window[`ga-disable-${MEASUREMENT_ID}`] = false;
  if (loaded) {
    gtag('consent', 'update', { analytics_storage: 'granted' });
    return;
  }
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  gtag('consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  });
  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID);

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.append(script);
}

function stop() {
  window[`ga-disable-${MEASUREMENT_ID}`] = true;
  if (loaded) gtag('consent', 'update', { analytics_storage: 'denied' });
  clearCookies();
}

function clearCookies() {
  const names = document.cookie.split(';').map((part) => part.trim().split('=')[0]).filter((name) => /^_ga(_|$)/.test(name));
  const parts = location.hostname.split('.');
  const domains = ['', ...parts.map((_, i) => `; Domain=${parts.slice(i).join('.')}`)];
  names.forEach((name) => domains.forEach((domain) => { document.cookie = `${name}=; Max-Age=0; Path=/${domain}`; }));
}

// value: 'granted', 'denied' o null (todavía sin respuesta: no se carga nada)
export function applyConsent(value) {
  if (!HOSTS.includes(location.hostname)) return;
  if (value === 'granted') start();
  if (value === 'denied') stop();
}
