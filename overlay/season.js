// The look for a time of year, over the usual one: "none" (the usual pink) or "noel" (Christmas). Christmas
// comes with the snow globe, chosen under "Kiểu hũ" on the control page (data/effects.json, jarStyle
// "snowglobe"); ?season=noel / ?season=none (or ?theme=snowglobe) in the address wins.
// Loaded first on every overlay page, in <head>, so the page is dressed before anything is drawn: it puts a
// class on <html> (xmas.css styles only under html.xmas) and sets window.SEASON / window.XMAS for the scripts.
// The usual look stays exactly as it was; every Christmas change is guarded by that class or flag.
(() => {
  const SEASONS = ["none", "noel"];
  const params = new URLSearchParams(location.search);
  const theme = params.get("theme");
  const asked = params.get("season") ?? (theme ? (theme === "snowglobe" ? "noel" : "none") : null);
  const seasonOf = style => (style === "snowglobe" ? "noel" : "none");
  let season = "none";
  if (asked) {
    season = SEASONS.includes(asked) ? asked : "none";
  } else {
    try {
      // One quick request to this same server, waited for, so the page never starts in the wrong look.
      const request = new XMLHttpRequest();
      request.open("GET", "/api/effects", false);
      request.send();
      season = seasonOf(JSON.parse(request.responseText)?.jarStyle);
    } catch { /* the usual look */ }
  }
  window.SEASON = season;
  window.XMAS = season === "noel";
  if (window.XMAS) document.documentElement.classList.add("xmas");

  // Switched on the control page: the page starts over in the new look. A ?season / ?theme in the address stays.
  if (asked) return;
  addEventListener("DOMContentLoaded", () => {
    if (!window.io) return;
    const socket = window.io();
    socket.on("effects", settings => {
      if (settings?.jarStyle && seasonOf(settings.jarStyle) !== season) location.reload();
    });
  });
})();
