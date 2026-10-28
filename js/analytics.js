(function () {
  "use strict";

  // TODO: replace <PI_IP> once the Raspberry Pi (planmode.md §6b) is set up
  // and reachable, e.g. "http://192.168.1.42:8787/v1/events" for a LAN
  // address, or the router's forwarded public IP if it's reachable from the
  // internet. This is plain HTTP — if gazasafes.com itself is ever served
  // over HTTPS, browsers will block this as mixed content and it needs to
  // become HTTPS too (a TLS reverse proxy per §6b, not optional at that point).
  var ENDPOINT = "http://<PI_IP>:8787/v1/events";
  // Production site key — must match SITE_KEYS in the deployed ingestion
  // API's environment (backend/ingestion-api/.env on the Pi), NOT the
  // "gazasafes-web-dev" value used in local docker-compose testing.
  var SITE_KEY = "gazasafes-web-xI7XjkNQEfwY";

  var SESSION_KEY = "gazasafes_session_id";

  function getSessionId() {
    try {
      var id = localStorage.getItem(SESSION_KEY);
      if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem(SESSION_KEY, id);
      }
      return id;
    } catch (e) {
      // storage blocked — still track this pageload, just without
      // cross-page session stitching on the client side
      return crypto.randomUUID();
    }
  }

  function send(fields) {
    if (!window.GazaSafesConsent || !window.GazaSafesConsent.isAccepted()) return;

    var payload = Object.assign(
      {
        session_id: getSessionId(),
        client_timestamp: new Date().toISOString(),
        referrer: document.referrer || "",
        page_url: location.pathname + location.search,
        site_key: SITE_KEY,
      },
      fields,
    );

    var body = JSON.stringify(payload);
    // navigator.sendBeacon cannot set a Content-Type header directly, but a
    // Blob with an explicit type does carry through — the ingestion API
    // accepts both application/json and the sendBeacon-default text/plain.
    var blob = new Blob([body], { type: "application/json" });

    if (navigator.sendBeacon) {
      navigator.sendBeacon(ENDPOINT, blob);
    } else {
      // Fallback for browsers without sendBeacon — keepalive lets it
      // survive a page unload the same way sendBeacon does.
      fetch(ENDPOINT, { method: "POST", body: blob, keepalive: true }).catch(function () {});
    }
  }

  function trackPageview() {
    send({ event_type: "pageview" });
  }

  function trackClick(target) {
    send({ event_type: "click", target: target });
  }

  // Event delegation: any element with data-track="<label>" gets its
  // clicks counted, no per-element listener wiring needed.
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-track]");
    if (el) trackClick(el.getAttribute("data-track"));
  });

  var firedPageview = false;
  function firePageviewOnce() {
    if (firedPageview) return;
    firedPageview = true;
    trackPageview();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", firePageviewOnce);
  } else {
    firePageviewOnce();
  }

  // If the visitor accepts consent AFTER the page already loaded (banner
  // was still up at DOMContentLoaded), fire the pageview retroactively.
  document.addEventListener("gazasafes:consent-changed", function (e) {
    if (e.detail && e.detail.accepted) firePageviewOnce();
  });

  window.GazaSafesAnalytics = { trackPageview: trackPageview, trackClick: trackClick };
})();
