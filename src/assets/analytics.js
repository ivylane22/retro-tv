/* GA4, loaded only after analytics consent and only if a measurement ID is configured.
   Events sent before consent are dropped, not queued. No user IDs, no Google signals, no ad personalisation. */
{
  const cfg = (window.RBTV && window.RBTV.ga) || {};
  let loaded = false;
  const EVENT_GROUP = {
    channel_select: "channelSelect", band_change: "channelSelect", guide_open: "channelSelect", tune_in_click: "channelSelect",
    playback_start: "playback", playback_error: "playback", tv_power_on: "playback", tv_power_off: "playback",
    search: "search", favorite_add: "favorites", favorite_remove: "favorites",
    watch_progress: "engagement", fullscreen_enter: "engagement", ad_slot_view: "adSlotViews",
  };

  function load() {
    if (loaded || !cfg.id || !window.RBTV.hasConsent || !window.RBTV.hasConsent("analytics")) return;
    loaded = true;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.id);
    document.head.appendChild(s);
    gtag("js", new Date());
    gtag("config", cfg.id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  }

  window.rbtvTrack = function (name, params) {
    if (!loaded) return;
    const group = EVENT_GROUP[name];
    if (group && cfg.events && cfg.events[group] === false) return;
    const p = Object.assign({}, params);
    if (p.search_term) p.search_term = String(p.search_term).slice(0, cfg.maxSearch || 40);
    gtag("event", name, p);
  };

  document.addEventListener("rbtv:consent", load);
  if (window.RBTV.choice) load();

  /* links and buttons can opt in with data-track="event_name" data-channel="..." */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-track]");
    if (el) window.rbtvTrack(el.dataset.track, el.dataset.channel ? { channel_name: el.dataset.channel } : {});
  });
}
