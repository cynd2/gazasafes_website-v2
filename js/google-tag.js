(function () {
  "use strict";

  var TAG_ID = "AW-11178858833";
  var CONVERSION = TAG_ID + "/q81qCPbSwtEdENGyv9Ip";
  var WHATSAPP_LINK = 'a[href*="wa.me/6281252828089"]';

  var loaded = false;

  function hasConsent() {
    return !!(window.GazaSafesConsent && window.GazaSafesConsent.isAccepted());
  }

  function gtag() {
    window.dataLayer.push(arguments);
  }

  function consentState(value) {
    return { ad_storage: value, ad_user_data: value, ad_personalization: value, analytics_storage: value };
  }

  // Nothing is requested from Google until the visitor has accepted.
  function load() {
    if (loaded || !hasConsent()) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    gtag("consent", "default", consentState("granted"));
    gtag("js", new Date());
    gtag("config", TAG_ID);

    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + TAG_ID;
    document.head.appendChild(script);
  }

  document.addEventListener("click", function (e) {
    if (!loaded || !hasConsent() || !e.target.closest(WHATSAPP_LINK)) return;
    gtag("event", "whatsapp_click");
    gtag("event", "conversion", { send_to: CONVERSION });
  });

  document.addEventListener("gazasafes:consent-changed", function (e) {
    var accepted = !!(e.detail && e.detail.accepted);
    if (loaded) gtag("consent", "update", consentState(accepted ? "granted" : "denied"));
    else load();
  });

  load();
})();
