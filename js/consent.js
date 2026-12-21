(function () {
  "use strict";

  var STORAGE_KEY = "gazasafes_consent";
  // Raise this when the purpose of consent changes, so earlier approvals are
  // asked again. Version 2 added Google Ads.
  var CONSENT_VERSION = 2;

  function getStored() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setStored(accepted) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ accepted: accepted, version: CONSENT_VERSION, ts: new Date().toISOString() }));
    } catch (e) {
      // storage blocked (private mode, cookies disabled) — consent choice
      // just won't persist across reloads, banner will ask again next visit
    }
  }

  function isAccepted() {
    var stored = getStored();
    return !!(stored && stored.accepted === true && stored.version === CONSENT_VERSION);
  }

  function hasDecided() {
    var stored = getStored();
    if (!stored) return false;
    // A refusal still stands; only an approval of older wording is asked again.
    return stored.accepted !== true || stored.version === CONSENT_VERSION;
  }

  function dispatchChange(accepted) {
    document.dispatchEvent(new CustomEvent("gazasafes:consent-changed", { detail: { accepted: accepted } }));
  }

  function removeBanner() {
    var existing = document.getElementById("gazasafes-consent-banner");
    if (existing) existing.remove();
  }

  function buildBanner() {
    removeBanner();
    var banner = document.createElement("div");
    banner.id = "gazasafes-consent-banner";
    banner.className = "consent-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Persetujuan penggunaan data kunjungan");

    var text = document.createElement("p");
    text.className = "consent-text";
    text.textContent =
      "Kami mencatat halaman yang Anda kunjungi dan tombol yang Anda klik untuk analitik internal. Kami juga memakai tag Google Ads untuk mengukur hasil iklan, sehingga Google menerima data kunjungan dan dapat menyimpan cookie di perangkat Anda. Keduanya hanya aktif jika Anda memilih Terima.";
    banner.appendChild(text);

    var link = document.createElement("a");
    link.href = "privacy.html";
    link.className = "consent-link";
    link.textContent = "Pelajari selengkapnya";
    banner.appendChild(link);

    var actions = document.createElement("div");
    actions.className = "consent-actions";

    var declineBtn = document.createElement("button");
    declineBtn.type = "button";
    declineBtn.className = "btn-secondary btn-small consent-decline";
    declineBtn.textContent = "Tolak";

    var acceptBtn = document.createElement("button");
    acceptBtn.type = "button";
    acceptBtn.className = "btn-primary btn-small consent-accept";
    acceptBtn.textContent = "Terima";

    actions.appendChild(declineBtn);
    actions.appendChild(acceptBtn);
    banner.appendChild(actions);

    document.body.appendChild(banner);

    acceptBtn.addEventListener("click", function () {
      setStored(true);
      removeBanner();
      dispatchChange(true);
    });
    declineBtn.addEventListener("click", function () {
      setStored(false);
      removeBanner();
      dispatchChange(false);
    });
  }

  function init() {
    document.addEventListener("click", function (e) {
      var link = e.target.closest(".cookie-settings-link");
      if (link) {
        e.preventDefault();
        buildBanner();
      }
    });

    if (hasDecided()) return;
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", buildBanner);
    } else {
      buildBanner();
    }
  }

  // Exposed for a "cookie settings" link in the footer, and for the
  // tracking snippet to check consent before sending anything.
  window.GazaSafesConsent = {
    isAccepted: isAccepted,
    hasDecided: hasDecided,
    openSettings: buildBanner,
  };

  init();
})();
