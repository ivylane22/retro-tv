/* AdSense loader. Runs only when: the page was built with an ad client (ads enabled + page monetizable),
   the visitor granted advertising consent, and ad slots exist on the page. Requests non-personalised ads.
   A slot stays hidden until AdSense reports it filled, so empty slots never leave gaps in the layout. */
{
  const client = window.RBTV && window.RBTV.ads && window.RBTV.ads.client;
  let loaded = false;

  function start() {
    if (loaded || !client || !window.RBTV.hasConsent || !window.RBTV.hasConsent("ads")) return;
    const slots = document.querySelectorAll("aside.ad ins.adsbygoogle");
    if (!slots.length) return;
    loaded = true;
    window.adsbygoogle = window.adsbygoogle || [];
    window.adsbygoogle.requestNonPersonalizedAds = 1;
    const s = document.createElement("script");
    s.async = true;
    s.crossOrigin = "anonymous";
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(client);
    document.head.appendChild(s);

    slots.forEach((ins) => {
      const box = ins.closest("aside.ad");
      try { window.adsbygoogle.push({}); } catch (e) {}
      /* reveal once filled; count a view only when a filled ad is at least half on screen for the first time */
      const mo = new MutationObserver(() => {
        if (ins.getAttribute("data-ad-status") === "filled") { box.hidden = false; mo.disconnect(); watch(box); }
      });
      mo.observe(ins, { attributes: true, attributeFilter: ["data-ad-status"] });
    });
  }

  function watch(box) {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting && en.intersectionRatio >= 0.5) {
          window.rbtvTrack && window.rbtvTrack("ad_slot_view", { slot: box.dataset.slot });
          io.disconnect();
        }
      });
    }, { threshold: 0.5 });
    io.observe(box);
  }

  document.addEventListener("rbtv:consent", start);
  if (window.RBTV && window.RBTV.choice) start();
}
