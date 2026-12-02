// Santa's golden present to catch, as a part of live.html (catch.html): which gift catches it and how long is
// left, then who caught it and what they won, or that it flew away. The sleigh on the jar's page (xmas.js) asks
// the server for a round; the server (server/src/xmas.js) says how it goes. Its look is one of STYLES, set on the
// layout page; each is drawn at a size of its own (catch.css) and scaled to fit the part's box.
(() => {
  if (!window.XMAS) return;
  const STYLES = ["strip", "card", "ticket", "badge", "column", "text"];
  const params = new URLSearchParams(location.search);
  const preview = params.has("preview");
  const panel = document.getElementById("catch");
  const WON_MS = 9000, MISSED_MS = 4000;
  const safe = text => String(text ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const picture = (url, name) => (/^https?:\/\//i.test(url ?? "") ? `<img class="${name}" src="${safe(url)}" alt="" referrerpolicy="no-referrer">` : "");

  const fit = () => {
    const scale = Math.min(innerWidth / (panel.offsetWidth || 1), innerHeight / (panel.offsetHeight || 1));
    panel.style.transform = `translate(-50%, -50%) scale(${scale})`;
  };
  addEventListener("resize", fit);
  function setStyle(style) {
    panel.dataset.style = STYLES.includes(style) ? style : "strip";
    fit();
  }
  addEventListener("message", event => {
    if (event.origin === location.origin && event.data?.type === "style") setStyle(event.data.style);
  });

  // A plain present in two colours.
  const GOLD = `<svg class="gold" viewBox="-16 -20 32 36" aria-hidden="true">
      <path class="lid" d="M-3 -10 C-16 -24 -18 -8 -3 -10 M3 -10 C16 -24 18 -8 3 -10" style="fill:none;stroke:var(--gold);stroke-width:3"/>
      <rect class="lid" x="-15" y="-10" width="30" height="8" rx="2"/>
      <rect class="side" x="-13" y="0" width="26" height="15" rx="2"/>
      <rect class="ribbon" x="-2.5" y="-10" width="5" height="25"/>
    </svg>`;
  // The rewards end in a little picture, left out here.
  const words = text => safe(String(text ?? "").replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "").trim());
  let round = null, ticker = 0, hideTimer = 0;
  function show(state, html) {
    clearInterval(ticker);
    clearTimeout(hideTimer);
    panel.dataset.state = state;
    panel.classList.remove("hurry");
    panel.innerHTML = html;
    panel.hidden = false;
    fit();
    if (!preview) panel.firstElementChild?.animate([{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "scale(1)" }], { duration: 450, easing: "cubic-bezier(.2,1.5,.4,1)" });
  }
  function hideIn(ms) {
    hideTimer = setTimeout(() => { panel.hidden = true; panel.replaceChildren(); }, ms);
  }
  function open(next) {
    if (round?.id === next.id) return;
    round = next;
    const gift = next.gift ?? {}, seconds = next.seconds ?? 20;
    show("open", `<div class="box">${GOLD}<div class="body">
        <div class="title">Hộp quà ông già Noel</div>
        <div class="how"><span>Tặng</span> <b>${Number(next.price)} xu</b> <span>đầu tiên để mở quà!</span></div>
        <div class="which">${safe(gift.name ? `${gift.name} hoặc quà ${next.price} xu bất kỳ` : "")}</div>
        <div class="clock"><i></i><span></span></div>
      </div></div>`);
    const tick = () => {
      const left = preview ? seconds * 0.7 : Math.max(0, (next.endsAt - Date.now()) / 1000);
      panel.style.setProperty("--left", Math.min(1, left / seconds).toFixed(4));
      panel.querySelector(".clock span").textContent = Math.ceil(left);
      panel.classList.toggle("hurry", left < 6);
      // The server says when it flies away; if that never comes (it stopped), the card still goes.
      if (left <= 0 && !preview) { clearInterval(ticker); hideIn(3000); }
    };
    tick();
    if (!preview) ticker = setInterval(tick, 100);
  }
  function won({ id, user, reward }) {
    if (round?.id !== id) return;
    show("won", `<div class="box"><div class="body">
        <div class="title">Mở được quà!</div>
        <div class="who">${picture(user?.avatar, "face")}<b>${safe(user?.nickname)}</b></div>
        <div class="reward">${words(reward)}</div>
      </div></div>`);
    hideIn(WON_MS);
  }
  function missed({ id }) {
    if (round?.id !== id) return;
    show("missed", `<div class="box"><div class="body">
        <div class="title">Hộp quà bay mất rồi</div>
        <div class="reward">Lần sau nhanh tay nha!</div>
      </div></div>`);
    hideIn(MISSED_MS);
  }

  // Switched off on the control page while it was out.
  function off({ id }) {
    if (round?.id !== id) return;
    clearInterval(ticker);
    hideIn(0);
  }

  setStyle(params.get("style"));
  if (preview) {
    open({ id: "preview", price: 10, seconds: 60, gift: { name: "Quà thử", image: "" } });
    return;
  }
  io().on("xmas-catch", event => ({ open, won, missed, off })[event?.state]?.(event));
})();
