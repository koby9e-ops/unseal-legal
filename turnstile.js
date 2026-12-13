'use strict';
/* unseal Turnstile widget page (hosted on unseal-legal Pages).
 * Site key is PUBLIC by design (ships in the app bundle); the secret
 * key never leaves Cloudflare/Supabase. Hardcoded here on purpose:
 * a ?sitekey= parameter would let anyone point this page at their
 * own widget. Token goes only to the app via the React Native
 * WebView bridge — never to a parent frame (S19-2: a wildcard
 * target would hand the token to any page framing this one), never in a
 * URL, log, or storage. Outside the app WebView this page refuses
 * to render at all: no bridge, no solve, no token to leak. */
var SITE_KEY = '0x4AAAAAAGtD8pMPo5cfIzp6';
var widgetId = null;
function send(msg) {
  if (window.ReactNativeWebView) {
    window.ReactNativeWebView.postMessage(JSON.stringify(msg));
  }
}
function render() {
  if (!window.ReactNativeWebView) return; // refuse outside the app
  if (!window.turnstile || widgetId !== null) return;
  widgetId = window.turnstile.render('#w', {
    sitekey: SITE_KEY,
    theme: 'light',
    size: 'flexible',
    callback: function (token) { send({ type: 'token', token: token }); },
    'error-callback': function () { send({ type: 'error' }); },
    'expired-callback': function () { send({ type: 'expired' }); },
    'timeout-callback': function () { send({ type: 'error' }); }
  });
}
/* App calls this after a consumed/error/expired attempt: single-use. */
window.__unsealTurnstileReset = function () {
  if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId);
};
if (window.ReactNativeWebView) {
  var tries = 0;
  var timer = setInterval(function () {
    render();
    if (widgetId !== null || ++tries > 100) {
      clearInterval(timer);
      if (widgetId === null) send({ type: 'error' });
    }
  }, 100);
}
