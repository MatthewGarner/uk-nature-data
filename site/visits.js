/* Counts a visit to a page with Vercel Web Analytics, and works the off switch in the page footer.
   Only the page's address is sent. Anything after ? or # is dropped before it leaves the browser.
   Nothing loads on previews or local copies, or for anyone who has switched it off or whose browser sends Global Privacy Control. */
(() => {
  const KEY = 'mg:visits';
  const off = () => { try { return localStorage.getItem(KEY) === 'off' } catch { return false } };
  const asked = navigator.globalPrivacyControl === true;

  const box = document.querySelector('[data-visits]');
  if (box) {
    const button = box.querySelector('button'), status = box.querySelector('[role=status]');
    const show = () => {
      status.textContent = asked ? 'Your browser asks sites not to track you, so your visits here are not counted.' : off() ? 'Your visits here are not counted.' : 'Your visits here are counted.';
      button.textContent = off() ? 'Count my visits' : 'Don’t count my visits'; button.hidden = asked;
    };
    button.addEventListener('click', () => { try { if (off()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, 'off') } catch { status.textContent = 'This browser is blocking storage, so the choice could not be saved.'; return } show() });
    show();
  }

  if (location.hostname !== 'nature.matthewgarner.me' || asked || off()) return;
  const va = window.va = (...a) => (window.vaq ||= []).push(a);
  va('beforeSend', event => off() ? null : { ...event, url: location.origin + location.pathname });
  va('pageview', { path: location.pathname });
  const script = document.createElement('script');
  script.src = '/_vercel/insights/script.js';
  script.dataset.disableAutoTrack = '1';
  document.head.append(script);
})();
