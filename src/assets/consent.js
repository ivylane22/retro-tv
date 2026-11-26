/* Consent manager. Stores {v, analytics, ads, at} in localStorage, updates Google Consent Mode,
   and fires a 'rbtv:consent' event that analytics.js and ads.js listen for. Nothing loads before a choice. */
{
  const cfg = (window.RBTV && window.RBTV.consent) || { version: 1, key: "rbtv-consent" };
  const box = document.getElementById("consent");
  const form = document.getElementById("consent-form");
  const read = () => { try { const v = JSON.parse(localStorage.getItem(cfg.key)); return v && v.v === cfg.version ? v : null; } catch (e) { return null; } };
  const write = (c) => { try { localStorage.setItem(cfg.key, JSON.stringify(c)); } catch (e) {} };

  function apply(c) {
    gtag("consent", "update", {
      analytics_storage: c.analytics ? "granted" : "denied",
      ad_storage: c.ads ? "granted" : "denied",
      ad_user_data: c.ads ? "granted" : "denied",
      ad_personalization: "denied", /* non-personalised ads only; change deliberately if you add a personalisation option */
    });
    window.RBTV.choice = c;
    document.dispatchEvent(new CustomEvent("rbtv:consent", { detail: c }));
  }
  function choose(analytics, ads) {
    const c = { v: cfg.version, analytics: !!analytics, ads: !!ads, at: new Date().toISOString().slice(0, 10) };
    write(c); apply(c); close();
  }
  function open() {
    if (!box) return;
    const c = read() || { analytics: false, ads: false };
    if (form) { form.analytics && (form.analytics.checked = c.analytics); form.ads && (form.ads.checked = c.ads); }
    box.hidden = false;
    const first = box.querySelector("button");
    first && first.focus({ preventScroll: true });
  }
  function close() { if (box) box.hidden = true; }

  window.RBTV.openConsent = open;
  window.RBTV.hasConsent = (k) => !!(window.RBTV.choice && window.RBTV.choice[k]);

  box && box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-consent]"); if (!b) return;
    const act = b.dataset.consent;
    if (act === "accept") choose(true, true);
    else if (act === "reject") choose(false, false);
    else choose(form && form.analytics && form.analytics.checked, form && form.ads && form.ads.checked);
  });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-open-consent]")) open(); });

  const saved = read();
  if (saved) apply(saved); else open();
}
