// GoatCounter only on the main site (crossover plan R5, 2026-12-05): this Hugo site moves to
// archive.htunteza.com, which must not count; duck_station counts htunteza.com itself.
if (location.hostname === "htunteza.com") {
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.dataset.goatcounter = document.currentScript.dataset.goatcounter;
  s.dataset.goatcounterSettings = '{"allow_local": false}';
  document.head.appendChild(s);
}
