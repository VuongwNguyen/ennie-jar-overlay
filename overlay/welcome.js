// The welcome frame: a rose gold medallion with the viewer's picture, a banner with their name and
// Ennie's poodle, which bursts in and fades away after a few seconds. It is shown for the viewers picked
// on the control page, when they join the live (the server sends "welcome").
// On the jar overlay (overlay.html) it takes its drawing from welcome.html and sits above the jar, so no
// extra source is needed; overlay.html?welcome shows samples, ?welcome=hold keeps one on screen.
// welcome.html on its own shows the frame in the middle; there the options are ?test and ?test=hold.
(async () => {
  const NS = "http://www.w3.org/2000/svg";
  const $ = id => document.getElementById(id);
  const onJar = Boolean($("jarWrap"));
  const params = new URLSearchParams(location.search);
  // On the single Studio source (live.html) the frame has a part of its own, so the jar leaves it out.
  if (onJar && params.has("nowelcome")) return;
  // ?layer: the frame fills the middle of its page, which is its box on live.html plus a margin around it
  // for the bursts of light (BLEED in live.js). ?preview: a still sample on the layout page, which takes
  // no part in real welcomes.
  const LAYER_BLEED = 0.3;
  const layer = !onJar && params.has("layer");
  const PREVIEW = params.has("preview");
  if (!$("welcome")) {
    try {
      const page = new DOMParser().parseFromString(await (await fetch("/welcome.html")).text(), "text/html");
      document.body.append(document.adoptNode(page.getElementById("welcome")));
    } catch {
      return; // no frame, but the rest of the overlay carries on
    }
  }
  const frame = $("welcome"), art = $("welcomeArt");
  const random = gsap.utils.random;
  const SHOW_SECONDS = 4.8;
  const EXIT_SECONDS = 0.8; // the fade at the end, after SHOW_SECONDS
  const BANNER_AT = 0.85; // when the banner starts to slide out from behind the medallion
  // At Christmas (season.js) the frame is a letter from the North Pole instead (buildXmas).
  const XMAS = Boolean(window.XMAS);
  // The drawing, from the wings to the bow and from the dog's head to the ribbon (see welcome.css); at
  // Christmas the envelope's width, and from the top of the letter to the bottom of the envelope.
  const DRAWING = XMAS ? { width: 440, height: 322 } : { width: 702, height: 304 };

  // How wide the frame is on the jar overlay, as a share of the source's width: 0.6 leaves the streamer's
  // face clear on a 1080x1920 source. overlay.html?welcomesize=0.5 makes it smaller, 0.8 larger.
  const SHARE = Math.min(1, Math.max(0.3, Number(params.get("welcomesize")) || 0.6));

  // At Christmas the letter is drawn a little smaller on the jar overlay and on its own page; on live.html it
  // fills the box set on the layout page, so its size is set there.
  const SIZE = XMAS && !layer ? 0.8 : 1;

  // On its own the frame takes most of the width of the source. On the jar it sits just above the jar
  // and the sticker on its rim, centred over the jar but kept on screen.
  function place() {
    const style = document.documentElement.style;
    if (layer) {
      const inner = 1 + 2 * LAYER_BLEED;
      const fit = SIZE * Math.min(innerWidth / inner / DRAWING.width, innerHeight / inner / DRAWING.height);
      style.setProperty("--fit", fit);
      // The Christmas letter sits at the bottom of its box (just above the jar), not in its middle, to keep
      // clear of the streamer's face when the box is taller than the letter.
      if (XMAS) style.setProperty("--y", `${(innerHeight * (1 - LAYER_BLEED / inner) - (DRAWING.height * fit) / 2).toFixed(1)}px`);
      return;
    }
    if (!onJar) {
      style.setProperty("--fit", SIZE * Math.min((innerWidth * 0.92) / 680, (innerHeight * 0.4) / 300));
      return;
    }
    const jar = $("jarWrap").getBoundingClientRect();
    const sticker = document.querySelector(".ennie-sticker")?.getBoundingClientRect();
    const top = Math.min(jar.top, sticker?.height ? sticker.top : jar.top);
    const margin = 12;
    const fit = Math.max(0.2, SIZE * Math.min((innerWidth * SHARE) / DRAWING.width, (top - 2 * margin) / DRAWING.height));
    const half = (DRAWING.width * fit) / 2;
    const x = Math.min(Math.max(jar.left + jar.width / 2, margin + half), innerWidth - margin - half);
    style.setProperty("--fit", fit);
    style.setProperty("--x", `${x.toFixed(1)}px`);
    style.setProperty("--y", `${(top - margin - (DRAWING.height * fit) / 2).toFixed(1)}px`);
  }
  place();
  addEventListener("resize", place);

  // Pearls around the medallion.
  const pearls = $("wPearls");
  for (let i = 0; i < 30; i++) {
    const angle = (i / 30) * Math.PI * 2;
    const pearl = document.createElementNS(NS, "circle");
    pearl.setAttribute("cx", (Math.cos(angle) * 100).toFixed(1));
    pearl.setAttribute("cy", (Math.sin(angle) * 100).toFixed(1));
    pearl.setAttribute("r", i % 3 ? 4.2 : 5.6);
    pearl.setAttribute("fill", "url(#wPearl)");
    pearls.append(pearl);
  }

  const svgEl = (name, attrs, parent) => {
    const node = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent.append(node);
    return node;
  };
  // Rays of light behind the medallion, alternating long and short.
  const rays = $("wRays");
  for (let i = 0; i < 18; i++) {
    const long = i % 2 === 0, length = long ? 175 : 125, half = long ? 11 : 7;
    svgEl("path", { d: `M${-half} 0 L0 ${-length} L${half} 0Z`, fill: "url(#wRay)", transform: `rotate(${i * 20})` }, rays);
  }
  // Lace scallops along the bottom of the banner.
  const lace = $("wLace");
  for (let x = 228; x <= 620; x += 14) {
    svgEl("path", { d: `M${x - 7} 199 A7 7 0 0 0 ${x + 7} 199`, fill: "#ffffff", stroke: "#ff5fa8", "stroke-width": 1.6 }, lace);
    svgEl("circle", { cx: x, cy: 203, r: 1.6, fill: "#ff3d8a" }, lace);
  }
  // Small diamonds studded along the top edge of the banner, and glitter across it.
  const banner = $("wBanner");
  for (let x = 250; x <= 610; x += 24) {
    if (Math.abs(x - 430) < 20) continue; // the heart jewel sits there
    svgEl("path", { d: `M${x} 102 L${x + 5} 108 L${x} 114 L${x - 5} 108Z`, fill: "#ffffff", stroke: "url(#wGold)", "stroke-width": 1.3 }, banner);
  }
  const glitter = svgEl("g", { id: "wGlitter" }, banner);
  for (let i = 0; i < 46; i++) {
    svgEl("circle", { cx: random(232, 632).toFixed(1), cy: random(118, 192).toFixed(1), r: random(0.8, 2.2).toFixed(1), fill: random(["#ffffff", "#fff3b0", "#ffe0ef"]), opacity: random(0.35, 0.9).toFixed(2) }, glitter);
  }
  // ---------- Christmas: a letter from the North Pole ----------
  // A red envelope with its flap open and a cream letter standing up out of it. On the letter, in hand
  // writing: "Gửi <name>," and a welcome, signed by Ennie; at its top right a postage stamp with the viewer's
  // picture and their title, cancelled with a North Pole postmark. A red wax seal with a gold E on the
  // envelope, holly at its corner, Ennie's poodle (in her scarf) beside it, soft lights and snow crystals
  // behind. The picture, words, badge and dog are moved into it, so they come and go with it.
  let xmas = null;
  const SEAL = { x: 340, y: 262 }; // the wax seal, where the light bursts out as it breaks
  function buildXmas() {
    // Behind: soft out-of-focus lights, and big snow crystals and stars.
    const bokeh = svgEl("svg", { class: "welcome-bokeh", viewBox: "0 0 680 330" }, art);
    bokeh.innerHTML = `<defs><filter id="xwBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs>`;
    const blobs = svgEl("g", { filter: "url(#xwBlur)" }, bokeh);
    const bokehDots = [];
    for (let i = 0; i < 16; i++) {
      bokehDots.push(svgEl("circle", { cx: random(90, 680).toFixed(0), cy: random(10, 320).toFixed(0), r: random(9, 22).toFixed(1), fill: random(["#ffd76a", "#ffb347", "#ff5a64", "#7fe0a0", "#bfe6ff", "#fff3c2"]), opacity: random(0.25, 0.5).toFixed(2) }, blobs));
    }
    const garland = svgEl("svg", { class: "welcome-garland", viewBox: "0 0 680 330" }, art);
    garland.innerHTML = `${flake(98, 70, 22)}${flake(612, 40, 16)}${flake(86, 210, 12)}${flake(640, 300, 14)}
      <g fill="#ffe08a"><path d="M560 24 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z"/><path d="M118 132 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2Z"/><path d="M600 250 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z"/></g>`;

    const sign = document.createElement("div");
    sign.className = "welcome-sign";
    art.append(sign);
    const back = svgEl("svg", { class: "welcome-signart", viewBox: "0 0 680 330" }, sign);
    back.innerHTML = `
      <defs>
        <linearGradient id="xwEnv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d21f2e"/><stop offset="1" stop-color="#7a0a14"/></linearGradient>
        <linearGradient id="xwFlapIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e0a12"/><stop offset="1" stop-color="#9c0f1b"/></linearGradient>
        <linearGradient id="xwPaper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f1e2c4"/></linearGradient>
        <radialGradient id="xwWax" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ff5a64"/><stop offset=".6" stop-color="#b5141f"/><stop offset="1" stop-color="#6e0a12"/></radialGradient>
        <linearGradient id="xwGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".5" stop-color="#f2c94c"/><stop offset="1" stop-color="#a8760a"/></linearGradient>
        <filter id="xwShadow" x="-15%" y="-15%" width="130%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#14060a" flood-opacity=".5"/></filter>
        <mask id="xwPerf" maskUnits="userSpaceOnUse" x="0" y="0" width="104" height="120"><rect width="104" height="120" fill="#fff"/><g fill="#000" class="xw-perf"></g></mask>
      </defs>
      <!-- The envelope's back and its open flap (the flap turns open: see the closed copy in front). -->
      <rect x="120" y="140" width="440" height="170" rx="6" fill="#8e0e18" filter="url(#xwShadow)"/>
      <path class="xw-flap-open" d="M120 140 L340 40 L560 140Z" fill="url(#xwFlapIn)" stroke="#6e0a12" stroke-width="1"/>
      <!-- Tucked in the envelope behind the letter: a sprig of pine and a candy cane. -->
      <g class="xw-sprig xw-tuck" stroke-linecap="round" fill="none">
        <path d="M150 196 C134 150 128 110 118 76" stroke="#6b4423" stroke-width="2.4"/>
        ${Array.from({ length: 26 }, (_, i) => { const t = i / 25, x = 150 - 32 * t - 2 * t * t, y = 196 - 120 * t, side = i % 2 ? 1 : -1, len = 13 - 5 * t;
          return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${(side * len * 0.9).toFixed(1)} ${(-len * 0.45).toFixed(1)}" stroke="${["#1d6a3a", "#2f8a50", "#3c9a62"][i % 3]}" stroke-width="2.6"/>`; }).join("")}
        <circle cx="126" cy="104" r="4" fill="#d8323f" stroke="none"/><circle cx="132" cy="110" r="3.4" fill="#e8424e" stroke="none"/>
      </g>
      <g class="xw-tuck"><g transform="translate(540 214) rotate(14)">
        <path d="M0 0 V-120 C0 -142 26 -142 26 -120 V-110" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>
        <path d="M0 0 V-120 C0 -142 26 -142 26 -120 V-110" fill="none" stroke="#d8323f" stroke-width="10" stroke-dasharray="7 7"/>
        <path d="M-3 -10 V-118" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
      </g></g>`;

    // The letter, in a box that hides whatever of it is still inside the envelope.
    const letterBox = document.createElement("div");
    letterBox.className = "welcome-letterbox";
    sign.append(letterBox);
    const letter = document.createElement("div");
    letter.className = "welcome-letter";
    letterBox.append(letter);
    const paper = svgEl("svg", { class: "welcome-signart", viewBox: "0 0 680 330" }, letter);
    paper.innerHTML = `
      <g filter="url(#xwShadow)"><rect x="150" y="18" width="380" height="250" rx="4" fill="url(#xwPaper)"/></g>
      <path d="M172 92 H508 M172 124 H508 M172 156 H508 M172 188 H508 M172 220 H508" stroke="#e2d2b0" stroke-width="1"/>
      <rect x="158" y="26" width="364" height="234" fill="none" stroke="#c9a45a" stroke-width="1.2" stroke-dasharray="6 4"/>
      <g opacity=".1">${flake(330, 206, 46).replace('stroke="#ffffff"', 'stroke="#b5141f"').replace('stroke-width="1.8"', 'stroke-width="5"')}</g>
      <g fill="none" stroke="url(#xwGold)" stroke-width="1.8" stroke-linecap="round">
        <path d="M162 58 C162 40 172 30 190 30 M168 52 C170 42 176 38 184 37 C190 37 190 43 186 45 C182 47 179 44 181 41"/>
        <path d="M518 230 C518 248 508 258 490 258 M512 236 C510 246 504 250 496 251 C490 251 490 245 494 243 C498 241 501 244 499 247"/>
      </g>
      <!-- Little doodles in the empty corner, as if drawn by hand: a tree, a star, a heart. -->
      <g class="xw-doodles" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M206 250 L216 226 L226 250Z M210 240 L222 240 M216 250 V256" stroke="#2f8a50" stroke-width="2"/>
        <path d="M216 222 l1.6 3.4 3.6 .4 -2.7 2.4 .8 3.6 -3.3 -1.8 -3.3 1.8 .8 -3.6 -2.7 -2.4 3.6 -.4Z" stroke="#e0a420" stroke-width="1.4" fill="#ffd76a"/>
        <path d="M248 238 C248 232 256 232 256 238 C256 232 264 232 264 238 C264 244 256 248 256 250 C256 248 248 244 248 238Z" stroke="#d8323f" stroke-width="1.8"/>
        <path d="M280 236 q6 -8 12 0 q6 8 12 0" stroke="#6fa8dc" stroke-width="1.6"/>
      </g>
      <!-- A round Christmas seal stuck on near the signature. -->
      <g class="xw-sticker" transform="translate(510 206) rotate(-12)">
        <circle r="26" fill="#d8323f"/><circle r="22" fill="none" stroke="url(#xwGold)" stroke-width="2"/>
        <circle r="18" fill="none" stroke="#ffd76a" stroke-opacity=".6" stroke-width="1" stroke-dasharray="2 3"/>
        <path d="M0 -12 l3 6.5 7 .8 -5.2 4.8 1.5 7 -6.3 -3.6 -6.3 3.6 1.5 -7 -5.2 -4.8 7 -.8Z" fill="url(#xwGold)"/>
        <text y="16" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="6.5" font-weight="800" fill="#fff6c8" letter-spacing=".8">MERRY XMAS</text>
      </g>
      <g class="xw-glitter" fill="#f2c94c"></g>`;
    const words = art.querySelector(".welcome-text");
    if (words) {
      letter.append(words);
      words.querySelector(".welcome-hello").textContent = "Gửi";
      words.querySelector(".welcome-sub").innerHTML = '<span class="welcome-line">Chào mừng bạn đã đến</span><span class="welcome-line">với live của Ennie!</span>';
    }
    const signature = document.createElement("div");
    signature.className = "welcome-signature";
    signature.textContent = "— Ennie 🐾";
    letter.append(signature);
    // The stamp: the picture on a white stamp with perforated edges, the title printed under it.
    const stamp = document.createElement("div");
    stamp.className = "welcome-stamp";
    letter.append(stamp);
    const stampArt = svgEl("svg", { class: "welcome-stamp-art", viewBox: "0 0 104 120" }, stamp);
    stampArt.innerHTML = `<rect width="104" height="120" fill="#fffdf6" mask="url(#xwPerf)"/><rect x="8" y="8" width="88" height="88" fill="none" stroke="#b5141f" stroke-width="1.2"/>`;
    const holes = back.querySelector(".xw-perf");
    for (let i = 0; i <= 10; i++) {
      for (const [cx, cy] of [[0, 6 + i * 10.8], [104, 6 + i * 10.8]]) svgEl("circle", { cx, cy: cy.toFixed(1), r: 3.6 }, holes);
    }
    for (let i = 0; i <= 9; i++) {
      for (const [cx, cy] of [[6 + i * 10.2, 0], [6 + i * 10.2, 120]]) svgEl("circle", { cx: cx.toFixed(1), cy, r: 3.6 }, holes);
    }
    stamp.append(...[$("welcomeAvatar"), $("welcomeBadge")].filter(Boolean));
    // The postmark over the stamp's corner: two rings, the place and date, and wavy cancel lines.
    const postmark = svgEl("svg", { class: "welcome-postmark", viewBox: "-36 -36 140 72" }, letter);
    postmark.innerHTML = `<g fill="none" stroke="#1d4f8a" stroke-opacity=".8" stroke-width="2">
        <circle r="30"/><circle r="22"/>
        <path d="M32 -6 C44 -12 54 0 66 -6 C78 -12 88 0 100 -6 M32 4 C44 -2 54 10 66 4 C78 -2 88 10 100 4"/></g>
      <g fill="#1d4f8a" fill-opacity=".85" font-family="Segoe UI, system-ui, sans-serif" font-weight="800" text-anchor="middle">
        <text y="-9" font-size="7.5" letter-spacing="1">NORTH POLE</text><text y="4" font-size="10">25·12</text><text y="15" font-size="7">★ LIVE ★</text></g>`;

    // In front: the envelope's pocket, the flap while it is still closed, the wax seal, holly.
    const front = svgEl("svg", { class: "welcome-signart", viewBox: "0 0 680 330" }, sign);
    front.innerHTML = `
      <path d="M120 170 L340 262 L560 170 L560 304 Q560 310 554 310 L126 310 Q120 310 120 304Z" fill="url(#xwEnv)" filter="url(#xwShadow)"/>
      <path d="M120 310 L300 214 M560 310 L380 214" stroke="#5a0610" stroke-width="2" opacity=".5"/>
      <clipPath id="xwPocket"><path d="M120 170 L340 262 L560 170 L560 304 Q560 310 554 310 L126 310 Q120 310 120 304Z"/></clipPath>
      <g clip-path="url(#xwPocket)">
        <!-- Gold-foil snow crystals printed on the paper. -->
        <g opacity=".55">${flake(170, 280, 9).replace('stroke="#ffffff"', 'stroke="#f2c94c"')}${flake(250, 268, 6).replace('stroke="#ffffff"', 'stroke="#f2c94c"')}${flake(470, 276, 8).replace('stroke="#ffffff"', 'stroke="#f2c94c"')}${flake(530, 236, 6).replace('stroke="#ffffff"', 'stroke="#f2c94c"')}${flake(420, 292, 5).replace('stroke="#ffffff"', 'stroke="#f2c94c"')}</g>
        <!-- Airmail stripes along the edges: red, white and green. -->
        <rect x="120" y="170" width="440" height="140" fill="none" stroke="#ffffff" stroke-width="12"/>
        <rect x="120" y="170" width="440" height="140" fill="none" stroke="#2f8a50" stroke-width="12" stroke-dasharray="14 28"/>
        <rect x="120" y="170" width="440" height="140" fill="none" stroke="#d21f2e" stroke-width="12" stroke-dasharray="14 28" stroke-dashoffset="21"/>
        <!-- The light that runs across the envelope now and then. -->
        <rect class="xw-shine" x="-80" y="150" width="60" height="180" fill="url(#xwShineGrad)" transform="skewX(-20)"/>
      </g>
      <linearGradient id="xwShineGrad" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <!-- An airmail label. -->
      <g transform="translate(400 286) rotate(-4)">
        <rect x="-54" y="-13" width="108" height="26" rx="3" fill="#1d4f8a" stroke="#fff" stroke-width="2"/>
        <text y="4.5" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="10" font-weight="800" fill="#fff" letter-spacing="1.2">✈ THƯ BẮC CỰC</text>
      </g>
      <path d="M126 174 L340 264 L554 174" fill="none" stroke="#ff6a72" stroke-opacity=".35" stroke-width="1.5"/>
      <path class="xw-flap-closed" d="M120 140 L340 240 L560 140Z" fill="url(#xwEnv)" stroke="#6e0a12" stroke-width="1"/>
      <g class="xw-seal" transform="translate(${SEAL.x} ${SEAL.y})">
        <clipPath id="xwSealL"><rect x="-40" y="-40" width="40" height="80"/></clipPath>
        <clipPath id="xwSealR"><rect x="0" y="-40" width="40" height="80"/></clipPath>
        ${["xwSealL", "xwSealR"].map(clip => `<g class="xw-seal-half" clip-path="url(#${clip})" filter="url(#xwShadow)">
          <path d="M0 -26 C10 -28 16 -20 24 -16 C30 -8 26 2 28 10 C24 20 14 22 8 28 C0 30 -8 28 -14 24 C-24 20 -28 10 -26 0 C-28 -10 -22 -18 -14 -24 C-8 -28 -4 -26 0 -26Z" fill="url(#xwWax)"/>
          <circle r="16" fill="none" stroke="#ff8a92" stroke-opacity=".5" stroke-width="2"/>
          <text y="9" text-anchor="middle" font-family="Palatino Linotype, Georgia, serif" font-size="24" font-weight="700" fill="url(#xwGold)">E</text></g>`).join("")}
      </g>
      <!-- A bow of twine with a jingle bell on the envelope's top right corner. -->
      <g class="xw-bell" transform="translate(556 174)">
        <path d="M0 0 C-12 -14 -24 -8 -20 0 C-24 8 -12 12 0 0Z M0 0 C12 -14 24 -8 20 0 C24 8 12 12 0 0Z" fill="#c8a46a" stroke="#7a5a2e" stroke-width="1.2"/>
        <path d="M-2 2 C-6 12 -8 18 -12 24 M2 2 C6 12 8 18 10 26" fill="none" stroke="#c8a46a" stroke-width="2.4" stroke-linecap="round"/>
        <!-- The bell hangs from (0, 4) and swings about that point (welcome.js turns this group). -->
        <g class="xw-bell-ball" transform="translate(0 4)">
          <path d="M0 0 L0 9" stroke="#c8a46a" stroke-width="1.6"/>
          <g transform="translate(0 18)">
            <circle r="9" fill="url(#xwGold)" stroke="#8a5a08" stroke-width="1"/>
            <path d="M-6 2 H6" stroke="#8a5a08" stroke-width="1.4"/><circle cy="4.5" r="1.8" fill="#5a3a08"/>
            <circle cx="-3" cy="-3" r="2" fill="#fff" opacity=".8"/>
          </g>
        </g>
        <circle r="4" fill="#a8844a"/>
      </g>
      <g transform="translate(140 300) scale(1.7)">
        <path d="M-1 2 C-6 -3 -9 -1 -15 -6 C-12 -6 -12 -9 -14 -11 C-9 -9 -6 -11 -4 -8 C-4 -5 -2 -3 -1 2Z" fill="#2f7d4f" stroke="#1d5a36" stroke-width="1"/>
        <path d="M1 2 C6 -2 10 1 16 -3 C13 -4 14 -7 12 -9 C7 -7 5 -9 3 -6 C3 -3 1 -2 1 2Z" fill="#3c9a62" stroke="#1d5a36" stroke-width="1"/>
        <circle cx="-3" cy="3.5" r="3.4" fill="#d8323f" stroke="#7e0d16" stroke-width=".8"/><circle cx="3.5" cy="4" r="3.4" fill="#e8424e" stroke="#7e0d16" stroke-width=".8"/>
        <circle cx="0" cy="-.5" r="3.4" fill="#c4202e" stroke="#7e0d16" stroke-width=".8"/></g>`;
    // Gold glitter scattered on the letter, which twinkles.
    const glitter = paper.querySelector(".xw-glitter");
    for (let i = 0; i < 26; i++) svgEl("circle", { cx: random(160, 520).toFixed(1), cy: random(28, 262).toFixed(1), r: random(0.8, 1.8).toFixed(1), opacity: random(0.3, 0.9).toFixed(2) }, glitter);
    // The quill the words are written with: a golden feather, its nib at the bottom left of its box.
    const quill = svgEl("svg", { class: "welcome-quill", viewBox: "0 0 48 72" }, letter);
    quill.innerHTML = `
      <defs><linearGradient id="xwFeather" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff6d8"/><stop offset=".6" stop-color="#f2c94c"/><stop offset="1" stop-color="#d9a52a"/></linearGradient></defs>
      <path d="M4 68 C10 52 18 30 30 14 C36 6 44 2 46 2 C44 8 42 20 34 32 C26 44 14 56 4 68Z" fill="url(#xwFeather)" stroke="#a8760a" stroke-width="1"/>
      <path d="M4 68 C14 52 26 32 44 4" fill="none" stroke="#8a5a08" stroke-width="1.2"/>
      <path d="M14 52 l8 -2 M18 44 l9 -3 M23 36 l9 -4 M28 28 l8 -4 M20 46 l-5 -6 M25 38 l-5 -7 M30 30 l-4 -7" stroke="#a8760a" stroke-width=".9" opacity=".7"/>
      <path d="M2 70 L6 62 L8 64Z" fill="#3a2410"/>`;
    if ($("welcomeDog")) sign.append($("welcomeDog"), dogScarf());
    return {
      garland, sign, bokeh, bokehDots, letter, stamp, postmark, signature, quill,
      glitter: [...glitter.children], sticker: paper.querySelector(".xw-sticker"), doodles: paper.querySelector(".xw-doodles"),
      tucked: [...back.querySelectorAll(".xw-tuck")], bell: front.querySelector(".xw-bell-ball"), shine: front.querySelector(".xw-shine"),
      flapOpen: back.querySelector(".xw-flap-open"), flapClosed: front.querySelector(".xw-flap-closed"),
      sealHalves: [...front.querySelectorAll(".xw-seal-half")]
    };
  }
  // A six-pointed snow crystal.
  function flake(x, y, r) {
    let d = "";
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, ex = Math.cos(a) * r, ey = Math.sin(a) * r, mx = ex * 0.55, my = ey * 0.55, s = r * 0.32;
      d += `M0 0 L${ex.toFixed(1)} ${ey.toFixed(1)} M${mx.toFixed(1)} ${my.toFixed(1)} l${(Math.cos(a + 0.8) * s).toFixed(1)} ${(Math.sin(a + 0.8) * s).toFixed(1)} M${mx.toFixed(1)} ${my.toFixed(1)} l${(Math.cos(a - 0.8) * s).toFixed(1)} ${(Math.sin(a - 0.8) * s).toFixed(1)} `;
    }
    return `<path transform="translate(${x} ${y})" d="${d}" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>`;
  }
  // The poodle's Christmas scarf: red wool with a white and a green stripe, wrapped over her collar and knotted
  // on her left, a tail with a fringe hanging down. It lies over the video in the same box (welcome.css gives
  // it the class of the video, so it comes and goes with it), in the video's pixels, and follows her collar
  // as she moves (media/welcome_dog_collar.json: where it is in every frame).
  let scarfTrack = null, scarfGroup = null;
  function dogScarf() {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "welcome-dog welcome-dog-scarf");
    svg.setAttribute("viewBox", "0 0 364 450");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.innerHTML = `
      <defs>
        <linearGradient id="wsRed" x1="0" y1="-14" x2="0" y2="16" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f2434f"/><stop offset=".55" stop-color="#cf1f2d"/><stop offset="1" stop-color="#8e0e18"/></linearGradient>
        <pattern id="wsKnit" width="4" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><path d="M0 1.6 l2.4 -1" stroke="#5a000a" stroke-opacity=".3" stroke-width="1"/></pattern>
        <clipPath id="wsWrapClip"><path id="wsWrap" d="M-38 -9 C-24 -2 -10 1 2 1 C14 1 26 -3 36 -11 C40 -6 40 2 36 7 C26 13 14 16 2 16 C-12 16 -26 12 -36 5 C-41 0 -41 -5 -38 -9 Z"/></clipPath>
        <clipPath id="wsTailClip"><path id="wsTail" d="M14 4 C18 16 22 30 26 44 L40 40 C36 26 32 12 30 2 Z"/></clipPath>
      </defs>
      <g class="ws-follow"><g transform="translate(152 224) rotate(-11) scale(1.32)">
        <use href="#wsTail" fill="url(#wsRed)"/>
        <g clip-path="url(#wsTailClip)"><rect x="0" y="0" width="50" height="50" fill="url(#wsKnit)"/>
          <path d="M18 22 L38 16 M21 33 L41 27" stroke="#fff" stroke-width="4"/><path d="M19 27.5 L39 21.5" stroke="#2f8a50" stroke-width="2.4"/></g>
        <use href="#wsTail" fill="none" stroke="#7e0d16" stroke-width="1.2"/>
        <path d="M27 44 l.6 6 M29.4 43.3 l.6 6 M31.8 42.6 l.6 6 M34.2 41.9 l.6 6 M36.6 41.2 l.6 6 M39 40.5 l.6 6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
        <use href="#wsWrap" fill="url(#wsRed)"/>
        <g clip-path="url(#wsWrapClip)"><rect x="-45" y="-15" width="90" height="35" fill="url(#wsKnit)"/>
          <path d="M-40 -2 C-24 6 -10 9 2 9 C14 9 26 5 40 -3" fill="none" stroke="#fff" stroke-width="3.4"/>
          <path d="M-40 3.5 C-24 11.5 -10 14.5 2 14.5 C14 14.5 26 10.5 40 2.5" fill="none" stroke="#2f8a50" stroke-width="1.8"/></g>
        <use href="#wsWrap" fill="none" stroke="#7e0d16" stroke-width="1.2"/>
        <path d="M-30 -4 C-18 2 -6 4 6 4" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
        <path d="M14 2 C14 -4 26 -6 30 0 C33 6 28 12 22 12 C16 12 13 8 14 2 Z" fill="url(#wsRed)" stroke="#7e0d16" stroke-width="1.2"/>
      </g></g>`;
    scarfGroup = svg.querySelector(".ws-follow");
    fetch("/media/welcome_dog_collar.json").then(res => res.json()).then(data => { scarfTrack = data; }).catch(() => {});
    return svg;
  }
  // Moves the scarf to where the collar is in the frame the video is showing.
  function followCollar() {
    if (!scarfTrack || !scarfGroup || !dog) return;
    const frames = scarfTrack.frames;
    const at = Math.max(0, Math.min(frames.length - 1, dog.currentTime * scarfTrack.fps));
    const i = Math.floor(at), j = Math.min(frames.length - 1, i + 1), f = at - i;
    const dx = frames[i][0] + (frames[j][0] - frames[i][0]) * f, dy = frames[i][1] + (frames[j][1] - frames[i][1]) * f;
    scarfGroup.setAttribute("transform", `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
  }
  if (XMAS) xmas = buildXmas();
  // A bow tied at the right end of the banner.
  const bow = svgEl("g", { transform: "translate(648 106) rotate(12)" }, banner);
  svgEl("path", { d: "M-2 2 C-6 14 -10 22 -16 30 L-8 28 L-4 36 C0 24 2 14 2 4Z M2 2 C6 14 10 22 16 30 L8 28 L4 36 C0 24 -2 14 -2 4Z", fill: "#d62f7c", stroke: "url(#wGold)", "stroke-width": 1 }, bow);
  svgEl("path", { d: "M0 0 C-14 -16 -28 -10 -24 0 C-28 10 -14 14 0 0Z M0 0 C14 -16 28 -10 24 0 C28 10 14 14 0 0Z", fill: "url(#wRibbon)", stroke: "url(#wGold)", "stroke-width": 1.4 }, bow);
  svgEl("circle", { r: 5, fill: "url(#wGold)" }, bow);
  // A strand of pearls hanging under the banner.
  const strand = $("wStrand"), strandLength = strand.getTotalLength(), strandPearls = $("wStrandPearls");
  for (let i = 0; i <= 26; i++) {
    const point = strand.getPointAtLength((i / 26) * strandLength);
    svgEl("circle", { cx: point.x.toFixed(1), cy: point.y.toFixed(1), r: i % 5 === 0 ? 4.6 : 3.4, fill: "url(#wPearl)" }, strandPearls);
  }
  for (const i of [6, 13, 20]) {
    const point = strand.getPointAtLength((i / 26) * strandLength);
    svgEl("use", { href: "#wHeartGem", transform: `translate(${point.x.toFixed(1)} ${(point.y + 9).toFixed(1)}) scale(.55)` }, strandPearls);
  }

  // The poodle waving and winking (media/welcome_dog.webm, keyed out of an AI-made green screen clip): it plays only while
  // the frame is shown, from the start each time, so every welcome opens with the wave.
  const dog = $("welcomeDog");
  dog.addEventListener("error", () => dog.remove());
  function dogPlay() {
    if (dog.readyState < 2) {
      // Still loading (the first welcome after the page opens): start as soon as it can.
      dog.addEventListener("canplay", () => { if (frame.classList.contains("show")) dog.play().catch(() => {}); }, { once: true });
      return;
    }
    dog.currentTime = 0;
    dog.play().catch(() => {});
  }

  // Little four-pointed stars that twinkle around the frame while it is shown.
  const STAR = "M7 0 C7.6 5 9 6.4 14 7 C9 7.6 7.6 9 7 14 C6.4 9 5 7.6 0 7 C5 6.4 6.4 5 7 0Z";
  function sparkle(x, y, size, delay) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 14 14");
    svg.classList.add("welcome-spark");
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", STAR);
    path.setAttribute("fill", random(["#fff8d6", "#ffffff", "#ffd1e6"]));
    svg.append(path);
    art.append(svg);
    gsap.set(svg, { x, y, scale: 0, rotation: random(-30, 30) });
    gsap.timeline({ delay, onComplete: () => svg.remove() })
      // Swells in and out softly, like a twinkle, rather than popping.
      .to(svg, { scale: size, duration: 0.6, ease: "sine.out" })
      .to(svg, { rotation: "+=70", duration: 1.6, ease: "sine.inOut" }, 0)
      .to(svg, { scale: 0, opacity: 0, duration: 0.7, ease: "sine.in" }, 0.9);
  }
  // Big stars that grow and spin slowly behind the frame, then fade, one after another.
  function flare(x, y, delay) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 14 14");
    svg.classList.add("welcome-flare");
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", STAR);
    path.setAttribute("fill", random(["#ffc1dd", "#ffd6ea", "#fff3c4", "#ffffff"]));
    svg.append(path);
    art.prepend(svg); // behind the frame, so the name stays easy to read
    gsap.set(svg, { x, y, scale: 0.1, opacity: 0, rotation: random(-45, 45) });
    gsap.timeline({ delay, onComplete: () => svg.remove() })
      // Kept fainter and smaller than the frame: on stream they sit over the streamer's face.
      .to(svg, { scale: random(0.8, 1.25), opacity: random(0.35, 0.55), duration: 0.9, ease: "power2.out" })
      .to(svg, { rotation: "+=60", duration: 2.2, ease: "none" }, 0)
      .to(svg, { scale: "+=0.3", opacity: 0, duration: 1.1, ease: "power1.in" }, 1.1);
  }
  function flares() {
    // Around the edges of the frame, where they show past it.
    const spots = [[136, 144], [20, 40], [660, 70], [560, 270], [60, 285], [360, 20], [470, 250]];
    spots.forEach(([x, y], i) => flare(x + random(-30, 30), y + random(-30, 30), i * 0.35));
  }

  function sparkles(count, spread) {
    for (let i = 0; i < count; i++) {
      const nearMedallion = Math.random() < 0.45;
      const x = nearMedallion ? 136 + random(-110, 110) : random(220, 660);
      const y = nearMedallion ? 144 + random(-110, 110) : random(90, 220);
      sparkle(x, y, random(0.7, 1.6), random(0, spread));
    }
  }

  // Hearts and petals that burst out when the frame appears, then keep drifting while it is shown.
  // At Christmas (season.js): snowflakes, stars and the odd holly berry.
  const BITS = window.XMAS ? ["❄", "❅", "★", "❆", "✦", "❄"] : ["♥", "♥", "❀", "✿", "♡", "✦"];
  const BIT_COLOURS = window.XMAS ? ["#ffffff", "#dff4ff", "#ffd76a", "#ff5a64", "#ffffff", "#9fe0b4"] : ["#ff5fa8", "#ff8fc4", "#ffc1dd", "#ffd76a", "#ffffff", "#e8549a"];
  function bit(fromX, fromY, burst) {
    const node = document.createElement("span");
    node.className = "welcome-bit";
    node.textContent = random(BITS);
    node.style.color = random(BIT_COLOURS);
    node.style.fontSize = `${random(burst ? 14 : 12, burst ? 30 : 22)}px`;
    art.append(node);
    // A burst floats out and drifts down slowly, like petals on the air; the rest sway as they fall.
    const angle = random(0, Math.PI * 2), distance = burst ? random(60, 170) : 0;
    const duration = burst ? random(1.8, 2.6) : random(3, 4.4);
    gsap.set(node, { x: fromX, y: fromY, scale: 0.4, opacity: 0, rotation: random(-30, 30) });
    const sway = random(18, 34) * (Math.random() < 0.5 ? -1 : 1);
    gsap.timeline({ onComplete: () => node.remove() })
      .to(node, { scale: 1, opacity: 1, duration: 0.5, ease: "sine.out" }, 0)
      .to(node, burst
        ? { x: fromX + Math.cos(angle) * distance, y: fromY + Math.sin(angle) * distance * 0.5 + 50, rotation: random(-90, 90), duration, ease: "power3.out" }
        : { x: fromX + random(-30, 30), y: fromY + random(70, 130), rotation: random(-70, 70), duration, ease: "sine.inOut" }, 0)
      .to(node, { keyframes: { xPercent: [0, sway, -sway * 0.6, 0] }, duration, ease: "sine.inOut" }, 0)
      .to(node, { opacity: 0, duration: duration * 0.45, ease: "sine.in" }, duration * 0.55);
  }

  // The burst when the frame lands: a flash, rings of light rushing out, and confetti thrown up.
  const CONFETTI = window.XMAS ? ["#e0303f", "#2f9a5a", "#ffd056", "#ffffff", "#ff6b74", "#ffe08a", "#dff4ff"] : ["#ff3d8a", "#ff8fc4", "#ffd056", "#ffffff", "#ff6fae", "#ffe08a", "#c084fc"];
  // Confetti, hearts and petals thrown out along the banner as it opens.
  function bannerBurst() {
    for (let i = 0; i < 18; i++) confetti(random(260, 640), 155);
    for (let i = 0; i < 16; i++) bit(random(250, 640), 150, true);
  }
  function confetti(fromX, fromY) {
    const piece = document.createElement("div");
    piece.className = "welcome-confetti";
    piece.style.background = random(CONFETTI);
    art.append(piece);
    // Tossed up gently, then it flutters down, swaying, the way paper does.
    const angle = random(-Math.PI, 0), power = random(110, 280);
    gsap.set(piece, { x: fromX, y: fromY, rotation: random(0, 360), scale: random(0.6, 1.2), opacity: 0 });
    const fall = random(2, 2.8);
    gsap.timeline({ onComplete: () => piece.remove() })
      .to(piece, { opacity: 1, duration: 0.2, ease: "sine.out" }, 0)
      .to(piece, { x: fromX + Math.cos(angle) * power, y: fromY + Math.sin(angle) * power * 0.6, duration: 0.9, ease: "power3.out" }, 0)
      .to(piece, { y: `+=${random(160, 280)}`, rotation: `+=${random(180, 420)}`, rotationX: random(180, 540), duration: fall, ease: "sine.in" }, 0.9)
      .to(piece, { keyframes: { xPercent: [0, 260, -200, 160, 0] }, duration: fall, ease: "sine.inOut" }, 0.9)
      .to(piece, { opacity: 0, duration: 0.8, ease: "sine.in" }, 0.9 + fall - 0.8);
  }
  function boom() {
    const flash = document.createElement("div");
    flash.className = "welcome-flash";
    art.append(flash);
    // A soft bloom of light rather than a flash: it swells and fades out slowly.
    gsap.timeline({ onComplete: () => flash.remove() })
      .fromTo(flash, { scale: 0.4, opacity: 0 }, { scale: 1.4, opacity: 0.6, duration: 0.4, ease: "sine.out" })
      .to(flash, { scale: 2.3, opacity: 0, duration: 0.75, ease: "sine.out" });
    // Two thin ripples of light spreading out like rings on water.
    for (let i = 0; i < 2; i++) {
      const ring = document.createElement("div");
      ring.className = "welcome-ring";
      art.append(ring);
      gsap.fromTo(ring, { scale: 0.5, opacity: 0, borderWidth: 4 }, {
        keyframes: { opacity: [0, 0.8, 0] }, scale: 3 + i * 0.5, borderWidth: 1, duration: 1.5 + i * 0.3, delay: i * 0.25, ease: "power2.out",
        onComplete: () => ring.remove()
      });
    }
    for (let i = 0; i < 16; i++) confetti(136, 144);
    for (let i = 0; i < 26; i++) bit(136, 144, true);
  }

  // Motion that runs only while the frame is shown.
  let loops = [];
  function startLoops() {
    // The sticker on the jar's rim can appear after the frame (just after the page opens): keep clear of it.
    if (onJar) loops.push(gsap.to({}, { duration: 0.5, repeat: -1, onRepeat: place }));
    if (xmas) {
      // The scarf keeps to the poodle's collar as the video plays.
      loops.push(gsap.to({}, { duration: 1, repeat: -1, onUpdate: followCollar }));
      // A light runs across the envelope now and then, and the glitter on the letter twinkles.
      loops.push(gsap.fromTo(xmas.shine, { x: 0 }, { x: 760, duration: 1.1, ease: "sine.inOut", repeat: -1, repeatDelay: 1.8, delay: 1 }));
      loops.push(gsap.to(xmas.glitter, { opacity: () => random(0.1, 1), scale: () => random(0.6, 1.6), transformOrigin: "50% 50%", duration: 0.4, ease: "sine.inOut", stagger: { each: 0.04, repeat: -1, yoyo: true } }));
      // The soft lights behind glow and fade, the whole thing floats a little, and snow drifts down.
      loops.push(gsap.to(xmas.bokehDots, { opacity: () => random(0.15, 0.6), duration: () => random(0.8, 1.6), ease: "sine.inOut", stagger: { each: 0.1, repeat: -1, yoyo: true } }));
      loops.push(gsap.fromTo(art, { yPercent: 0 }, { yPercent: -1.4, duration: 1.9, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.4 }));
      const fall = () => bit(random(80, 680), random(-40, 40), false);
      fall();
      const drift = gsap.delayedCall(0.12, () => { fall(); drift.restart(true); });
      loops.push(drift);
      return;
    }
    loops.push(gsap.to("#wRays", { rotation: 360, svgOrigin: "136 144", duration: 18, ease: "none", repeat: -1 }));
    loops.push(gsap.to("#wDotRing", { rotation: -360, svgOrigin: "0 0", duration: 12, ease: "none", repeat: -1 }));
    // Glitter on the banner twinkles.
    loops.push(gsap.to("#wGlitter circle", { opacity: () => random(0.1, 1), duration: 0.5, ease: "sine.inOut", stagger: { each: 0.03, repeat: -1, yoyo: true } }));
    loops.push(gsap.fromTo("#wAura", { opacity: 0.6, scale: 0.95, svgOrigin: "136 144" }, { opacity: 1, scale: 1.05, svgOrigin: "136 144", duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    // The whole frame floats gently up and down while it is shown, as if hanging in the air. yPercent, so it
    // does not fight the entrance and exit, which move y.
    loops.push(gsap.fromTo(art, { yPercent: 0 }, { yPercent: -1.6, duration: 1.8, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 0.9 }));
    // The medallion sways a touch, around its middle.
    loops.push(gsap.to(".welcome-avatar", { keyframes: { rotation: [0, 2, -2, 0] }, duration: 4.4, ease: "none", repeat: -1, delay: 1.2 }));
    // Butterflies circle the frame, flapping.
    [["#wFly1", 40, 40, 0.9], ["#wFly2", 600, 60, 0.75], ["#wFly3", 330, 250, 0.65]].forEach(([id, x, y, size], i) => {
      gsap.set(id, { x, y, scale: size, transformOrigin: "50% 50%" });
      loops.push(gsap.to(id, { x: `+=${random(60, 120) * (i % 2 ? -1 : 1)}`, y: `+=${random(-40, 30)}`, duration: random(1.6, 2.4), ease: "sine.inOut", yoyo: true, repeat: -1 }));
      loops.push(gsap.fromTo(`${id}`, { scaleX: size }, { scaleX: size * 0.25, duration: 0.14, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    });
    // A steady drift of hearts and petals from above: one timer, reused, so a frame held on screen (the
    // layout page) does not pile up a list of finished timers.
    const fall = () => bit(random(0, 660), random(-30, 60), false);
    fall();
    const drift = gsap.delayedCall(0.12, () => { fall(); drift.restart(true); });
    loops.push(drift);
  }
  function stopLoops() {
    for (const loop of loops) loop.kill();
    loops = [];
  }

  // The jar overlay already has a connection (overlay.js); welcome.html on its own opens one.
  const link = typeof socket !== "undefined" ? socket : io();
  // With this many waiting, each frame plays faster (about 3 seconds instead of 5) so the line moves.
  const CROWD = 3, CROWD_SECONDS = 3;

  let playing = null;
  function show({ key, name, avatar, badge = "KHÁCH QUÝ" }) {
    // Tells the server this person's frame is on screen; only shown frames count towards their limit.
    if (key) link.emit("welcome-shown", key);
    $("welcomeName").textContent = name;
    // On the Christmas letter the name is hand-written on one line: a long one is written smaller.
    if (xmas) {
      const written = $("welcomeName");
      written.style.fontSize = "";
      for (let size = 30; written.scrollWidth > written.clientWidth && size > 15; size -= 1) written.style.fontSize = `${size}px`;
    }
    // A long title ("NHÀ TÀI TRỢ") gets smaller letters, so it stays on the ribbon.
    const ribbon = $("welcomeBadge");
    ribbon.textContent = badge;
    ribbon.style.fontSize = ribbon.style.letterSpacing = "";
    for (let size = 14; ribbon.scrollWidth > ribbon.clientWidth && size > 8; size -= 0.5) {
      ribbon.style.fontSize = `${size}px`;
      ribbon.style.letterSpacing = `${Math.max(0, (size - 10) / 2)}px`;
    }
    const picture = $("welcomeAvatar");
    picture.replaceChildren();
    if (avatar) {
      const img = new Image();
      img.referrerPolicy = "no-referrer";
      img.src = avatar;
      img.onerror = () => { picture.textContent = [...name][0]?.toUpperCase() ?? "♡"; img.remove(); };
      picture.append(img);
    } else {
      picture.textContent = [...name][0]?.toUpperCase() ?? "♡";
    }

    place(); // the jar may have moved or been resized since the page opened
    frame.classList.add("show");
    playing?.kill();
    stopLoops();
    startLoops();
    dogPlay();
    if (xmas) {
      playing = xmasTimeline();
      if (waiting.length >= CROWD) playing.timeScale((SHOW_SECONDS + EXIT_SECONDS) / CROWD_SECONDS);
      return;
    }
    playing = gsap.timeline({ onComplete: () => { stopLoops(); dog.pause?.(); frame.classList.remove("show"); next(); } })
      // Drifts up into place and settles, growing a little as it comes, with a soft overshoot.
      .fromTo(art, { scale: 0.82, rotation: -3, x: 0, y: 34 }, { scale: 1, rotation: 0, y: 0, duration: 1, ease: "back.out(1.3)", transformOrigin: "20% 50%" })
      .fromTo(art, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: "sine.out" }, 0)
      .add(boom, 0.25)
      .fromTo(".welcome-avatar", { scale: 0.55, rotation: -40, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1, ease: "back.out(1.5)" }, 0.12)
      // The medallion settles first; then the banner unfurls from behind it.
      .set(["#wChiffons", ".welcome-dog", ".welcome-text > *"], { opacity: 0 }, 0)
      .fromTo("#wBannerRect", { attr: { width: 0 } }, { attr: { width: 520 }, duration: 0.95, ease: "power2.inOut" }, BANNER_AT - 0.15)
      .add(bannerBurst, BANNER_AT + 0.3)
      .to("#wChiffons", { opacity: 0.9, duration: 1, ease: "sine.inOut" }, BANNER_AT)
      // The words rise softly into place, one after another.
      .fromTo(".welcome-text > *", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.14, ease: "power2.out" }, BANNER_AT + 0.25)
      // The poodle pops up from behind the banner, as if standing up on it.
      .fromTo(".welcome-dog", { y: 40, opacity: 0, scale: 0.9, transformOrigin: "50% 100%" }, { y: 0, opacity: 1, scale: 1, duration: 0.8, ease: "back.out(1.6)" }, BANNER_AT + 0.45)
      .fromTo("#wShineBar", { attr: { x: -120 } }, { attr: { x: 760 }, duration: 1.3, ease: "sine.inOut" }, BANNER_AT + 0.6)
      .fromTo("#wRays", { opacity: 0, scale: 0.4, svgOrigin: "136 144" }, { opacity: 0.85, scale: 1, svgOrigin: "136 144", duration: 1.3, ease: "power2.out" }, 0.25)
      .add(() => sparkles(16, 0.9), 0.3)
      .add(flares, 0.2)
      .add(flares, 2.2)
      .add(() => sparkles(12, 1.6), 1.6)
      .add(() => sparkles(10, 1.2), 3)
      .fromTo("#wShineBar", { attr: { x: -120 } }, { attr: { x: 760 }, duration: 1.4, ease: "sine.inOut" }, 2.6)
      // Leaves softly: the words fade first, then the frame drifts up and dissolves.
      .to(".welcome-text > *, .welcome-dog", { opacity: 0, y: -8, duration: 0.5, stagger: 0.06, ease: "sine.in" }, SHOW_SECONDS - 0.25)
      .to(art, { opacity: 0, y: -26, scale: 0.94, duration: EXIT_SECONDS, ease: "power2.inOut" }, SHOW_SECONDS);
    if (waiting.length >= CROWD) playing.timeScale((SHOW_SECONDS + EXIT_SECONDS) / CROWD_SECONDS);
  }

  // The light that bursts out of the wax seal as it breaks: a bloom, rings, sparks and confetti.
  function sealBurst() {
    const bloom = document.createElement("div");
    bloom.className = "welcome-magic";
    art.append(bloom);
    gsap.timeline({ onComplete: () => bloom.remove() })
      .fromTo(bloom, { scale: 0.2, opacity: 0 }, { scale: 1.2, opacity: 1, duration: 0.22, ease: "power2.out" })
      .to(bloom, { scale: 2.4, opacity: 0, duration: 0.8, ease: "sine.out" });
    for (let i = 0; i < 2; i++) {
      const ring = document.createElement("div");
      ring.className = "welcome-magic-ring";
      art.append(ring);
      gsap.fromTo(ring, { scale: 0.3, opacity: 0.9 }, { scale: 3.6 + i, opacity: 0, duration: 1 + i * 0.3, delay: i * 0.12, ease: "power2.out", onComplete: () => ring.remove() });
    }
    for (let i = 0; i < 22; i++) bit(SEAL.x, SEAL.y, true);
    for (let i = 0; i < 18; i++) confetti(SEAL.x + random(-40, 40), SEAL.y - 10);
    for (let i = 0; i < 8; i++) sparkle(SEAL.x + random(-160, 160), SEAL.y + random(-120, 20), random(0.9, 1.7), random(0, 0.4));
  }
  // The paper plane the letter arrives as: red paper folded into a plane, pointing right.
  let plane = null;
  function paperPlane() {
    if (plane) return plane;
    plane = svgEl("svg", { class: "welcome-plane", viewBox: "-40 -24 80 48" }, art);
    plane.innerHTML = `
      <path d="M38 0 L-36 -20 L-12 0Z" fill="#ff5a64" stroke="#7a0a14" stroke-width="1"/>
      <path d="M38 0 L-36 18 L-12 0Z" fill="#d21f2e" stroke="#7a0a14" stroke-width="1"/>
      <path d="M38 0 L-12 0 L-24 11Z" fill="#8e0e18" stroke="#5a0610" stroke-width="1"/>
      <path d="M38 0 L-36 -20" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>
      <path d="M-30 -14 l6 2 M-30 13 l6 -2" stroke="#ffd76a" stroke-width="1.6" stroke-linecap="round"/>`;
    return plane;
  }
  // Its flight, in the drawing's units: in from the left, a loop-the-loop, and down to where the envelope will be.
  const FLIGHT = [[-150, 260], [40, 190], [180, 80], [290, 36], [345, 100], [300, 160], [220, 120], [230, 50], [330, 30], [420, 100], [400, 190], [340, 225]];
  function flightAt(t) {
    // A smooth curve through the points (Catmull-Rom).
    const n = FLIGHT.length - 1, f = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(f), u = f - i;
    const p = k => FLIGHT[Math.max(0, Math.min(n, k))];
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u * u + (-a + 3 * b - 3 * c2 + d) * u * u * u);
    return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
  }

  // At Christmas the letter arrives: a red paper plane flies in, loops the loop on a trail of stars, and
  // unfolds into the envelope; the wax seal breaks in a burst of light, the flap opens and the letter rises
  // out of it; the stamp is pressed on with a thump and postmarked, the quill writes the words line by line,
  // and the poodle hops up beside it. Leaving, it is sent on: the letter slides back into the envelope, the
  // flap closes, a new seal is pressed on, and the envelope shoots off into the sky on a trail of stars.
  const XSHOW = SHOW_SECONDS + 0.5;
  const ARRIVE = 0.45; // how much later than the envelope's own landing everything starts, for the plane
  function xmasTimeline() {
    const x = xmas, D = ARRIVE;
    const lines = [".welcome-hello", ".welcome-name", ".welcome-line", ".welcome-signature"];
    // Where a line's words are on the letter (in its own, unturned layout), for the quill to follow.
    const wordsOf = node => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect(), own = node.getBoundingClientRect();
      let left = 0, top = 0;
      for (let el = node; el && el !== x.letter; el = el.offsetParent) { left += el.offsetLeft; top += el.offsetTop; }
      const k = (x.letter.getBoundingClientRect().width / 680) || 1; // the letter's scale on screen (it is turned a little)
      return { left, top, width: Math.min(box.width, own.width) / k, height: node.offsetHeight };
    };
    // A line is written: it is uncovered from left to right while the quill moves along it, dropping glints of ink.
    const write = (node, at, duration) => {
      if (!node) return;
      let line = null;
      tl.to(node, { clipPath: "inset(-40% 0% -40% -4%)", duration, ease: "none",
        onStart: () => { line = wordsOf(node); gsap.set(x.quill, { opacity: 1 }); },
        onUpdate() {
          if (!line) { line = wordsOf(node); gsap.set(x.quill, { opacity: 1 }); }
          const p = this.progress();
          const nibX = line.left + line.width * p, nibY = line.top + line.height * 0.8 + Math.sin(p * 40) * 2;
          gsap.set(x.quill, { x: nibX - 2, y: nibY - 70, rotation: Math.sin(p * 30) * 6 });
          if (Math.random() < 0.18) sparkle(nibX, nibY - 4, random(0.4, 0.8), 0);
        } }, at);
    };
    // The bell on the envelope's corner swings about the top of its string.
    const bell = { r: 0 };
    const swingBell = angle => x.bell.setAttribute("transform", `translate(0 4) rotate(${angle.toFixed(1)})`);
    const craft = paperPlane();
    const flight = { t: 0 };
    const fly = () => {
      const [px, py] = flightAt(flight.t), [qx, qy] = flightAt(Math.min(1, flight.t + 0.01));
      gsap.set(craft, { x: px - 45, y: py - 27, rotation: (Math.atan2(qy - py, qx - px) * 180) / Math.PI });
      if (Math.random() < 0.6) sparkle(px + random(-6, 6), py + random(-6, 6), random(0.5, 1.1), 0);
      if (Math.random() < 0.3) bit(px, py, false);
    };
    // Where the envelope is while it flies off (it turns about 340, 225).
    const sendTrail = () => {
      const ex = 340 + gsap.getProperty(x.sign, "x"), ey = 225 + gsap.getProperty(x.sign, "y");
      for (let i = 0; i < 2; i++) sparkle(ex + random(-30, 30), ey + random(-20, 20), random(0.6, 1.3), 0);
      if (Math.random() < 0.5) bit(ex, ey, false);
    };
    const tl = gsap.timeline({ onComplete: () => { stopLoops(); dog.pause?.(); frame.classList.remove("show"); next(); } })
      .set(art, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, yPercent: 0 }, 0)
      .set(x.garland, { opacity: 0 }, 0)
      .set(x.sign, { opacity: 0, x: 0, y: 0, rotation: 0, scale: 1, transformOrigin: "340px 225px" }, 0)
      .set(x.bokeh, { opacity: 0 }, 0)
      .set(x.flapClosed, { scaleY: 1, svgOrigin: "340 140" }, 0)
      .set(x.flapOpen, { scaleY: 0, svgOrigin: "340 140" }, 0)
      .set(x.sealHalves, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 }, 0)
      .set(x.letter, { y: 180, rotation: -3, transformOrigin: "340px 140px", opacity: 0 }, 0)
      .set([x.stamp, x.postmark, ".welcome-dog"], { opacity: 0 }, 0)
      .set(lines, { opacity: 1, y: 0, clipPath: "inset(-40% 100% -40% -4%)" }, 0)
      .set([x.quill, x.sticker, x.doodles], { opacity: 0 }, 0)
      .set(x.tucked, { opacity: 0 }, 0)
      .add(() => swingBell(0), 0)
      // The paper plane flies in, loops the loop, and comes down where the envelope will be.
      .set(craft, { opacity: 1, scale: 1 }, 0)
      .fromTo(flight, { t: 0 }, { t: 1, duration: 0.85, ease: "sine.inOut", onUpdate: fly }, 0)
      .fromTo(x.bokeh, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "sine.out" }, 0.2)
      // It unfolds into the envelope, in a puff of light and snow.
      .to(craft, { scale: 1.8, rotation: 0, opacity: 0, duration: 0.22, ease: "power2.out" }, 0.85)
      .add(() => {
        const puff = document.createElement("div");
        puff.className = "welcome-magic welcome-unfold";
        art.append(puff);
        gsap.timeline({ onComplete: () => puff.remove() })
          .fromTo(puff, { scale: 0.2, opacity: 0 }, { scale: 1, opacity: 0.9, duration: 0.15, ease: "power2.out" })
          .to(puff, { scale: 2, opacity: 0, duration: 0.5, ease: "sine.out" });
        for (let i = 0; i < 18; i++) bit(340, 225, true);
      }, 0.85)
      .fromTo(x.sign, { opacity: 0, scaleX: 0.12, scaleY: 0.35, rotation: -14 }, { opacity: 1, scaleX: 1, scaleY: 1, rotation: 0, duration: 0.4, ease: "back.out(1.9)" }, 0.86)
      .fromTo(x.garland, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "sine.out" }, 0.9)
      // On landing the bell on the corner swings and jingles.
      .fromTo(bell, { r: 0 }, { keyframes: { r: [0, 30, -22, 14, -8, 3, 0] }, duration: 1.2, ease: "none", onUpdate: () => swingBell(bell.r) }, 1.05)
      // The seal breaks in two and falls away, light bursting out; the flap turns open.
      .add(sealBurst, D + 0.85)
      .to(x.sealHalves[0], { x: -30, y: 40, rotation: -55, opacity: 0, duration: 0.5, ease: "power2.in" }, D + 0.85)
      .to(x.sealHalves[1], { x: 30, y: 36, rotation: 50, opacity: 0, duration: 0.5, ease: "power2.in" }, D + 0.85)
      .to(x.flapClosed, { scaleY: 0, duration: 0.14, ease: "power1.in" }, D + 0.91)
      .to(x.flapOpen, { scaleY: 1, duration: 0.18, ease: "power1.out" }, D + 1.05)
      // The letter rises out of the envelope, the pine sprig and the candy cane tucked in it with it.
      .set(x.letter, { opacity: 1 }, D + 1.03)
      .fromTo(x.tucked, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.45, ease: "back.out(1.4)", stagger: 0.08 }, D + 1.13)
      .to(x.letter, { y: -26, duration: 0.5, ease: "back.out(1.15)" }, D + 1.1)
      // Stars and snow pop out of the envelope as the letter comes out.
      .add(() => { for (let i = 0; i < 16; i++) bit(random(220, 460), 190, true); }, D + 1.17)
      // The stamp is pressed on, the letter jolts, and the postmark is struck over it, with a splash of ink.
      .fromTo(x.stamp, { opacity: 0, scale: 1.9, rotation: -12 }, { opacity: 1, scale: 1, rotation: 4, duration: 0.22, ease: "power3.in" }, D + 1.45)
      .to(x.letter, { keyframes: { y: [-26, -22, -27, -26] }, duration: 0.2, ease: "none" }, D + 1.67)
      .add(() => { for (let i = 0; i < 8; i++) sparkle(456 + random(-60, 60), 80 + random(-60, 60), random(0.6, 1.2), 0); }, D + 1.67)
      .fromTo(x.postmark, { opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1, duration: 0.15, ease: "power2.in" }, D + 1.8)
      .add(() => { for (let i = 0; i < 8; i++) confetti(486 + random(-20, 20), 112 + random(-10, 10)); }, D + 1.93)
      // The poodle hops up beside the envelope.
      .fromTo(".welcome-dog", { y: 70, opacity: 0, transformOrigin: "50% 100%" }, { keyframes: [{ y: -20, opacity: 1, duration: 0.35, ease: "power2.out" }, { y: 0, duration: 0.3, ease: "bounce.out" }] }, D + 1.55)
      .add(() => { for (let i = 0; i < 10; i++) sparkle(random(160, 640), random(20, 300), random(0.7, 1.4), random(0, 1.2)); }, D + 2.85);
    // The words write themselves, line by line, as if by hand.
    const [line1, line2] = x.letter.querySelectorAll(".welcome-line");
    write(x.letter.querySelector(".welcome-hello"), D + 1.5, 0.12);
    write($("welcomeName"), D + 1.63, 0.28);
    write(line1, D + 1.93, 0.22);
    write(line2, D + 2.17, 0.2);
    write(x.signature, D + 2.39, 0.16);
    const E = XSHOW;
    tl.to(x.quill, { opacity: 0, y: "-=30", duration: 0.35, ease: "sine.in" }, D + 2.59)
      // Doodles appear in the corner and the Christmas seal is stuck on with a bounce.
      .fromTo(x.doodles, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "sine.out" }, D + 2.55)
      .fromTo(x.sticker, { opacity: 0, scale: 2, rotation: -40 }, { opacity: 1, scale: 1, rotation: -12, duration: 0.4, ease: "back.out(2.2)" }, D + 2.65)
      .add(() => { for (let i = 0; i < 8; i++) sparkle(510 + random(-40, 40), 180 + random(-30, 30), random(0.6, 1.1), 0); }, D + 2.85)
      // Leaving, the letter is sent on: the poodle steps back, the letter slides into the envelope and the
      // flap closes over it, a new seal is pressed on, and the envelope shoots off into the sky.
      .to(".welcome-dog", { opacity: 0, y: 30, duration: 0.3, ease: "sine.in" }, E)
      .to(x.tucked, { opacity: 0, y: 50, duration: 0.35, ease: "power2.in" }, E)
      .to(x.letter, { y: 180, duration: 0.45, ease: "power2.in" }, E)
      .to(x.flapOpen, { scaleY: 0, duration: 0.15, ease: "power1.in" }, E + 0.42)
      .set(x.letter, { opacity: 0 }, E + 0.57)
      .to(x.flapClosed, { scaleY: 1, duration: 0.18, ease: "power1.out" }, E + 0.57)
      .fromTo(x.sealHalves, { x: 0, y: 0, rotation: 0, opacity: 0, scale: 2, svgOrigin: "340 262" }, { opacity: 1, scale: 1, duration: 0.2, ease: "power3.in" }, E + 0.75)
      .add(() => { for (let i = 0; i < 10; i++) sparkle(SEAL.x + random(-40, 40), SEAL.y + random(-30, 30), random(0.6, 1.2), 0); }, E + 0.95)
      .to([x.garland, x.bokeh], { opacity: 0, duration: 0.6, ease: "sine.in" }, E + 0.9)
      .to(x.sign, { keyframes: [{ y: 12, scale: 0.96, duration: 0.12, ease: "sine.out" }, { x: 460, y: -320, rotation: 26, scale: 0.3, duration: 0.7, ease: "power2.in" }], onUpdate: sendTrail }, E + 1.02)
      .to(x.sign, { opacity: 0, duration: 0.25 }, E + 1.55)
      // The trail of stars fades before the frame goes.
      .to({}, { duration: 0.5 });
    return tl;
  }

  // One welcome at a time. The others wait in a queue ordered by rank (1 picked by name, 2 guardian or
  // Super Fan, 3 team heart, 4 gifter level) and, within a rank, by arrival. A full queue lets go of its lowest place, and tells
  // the server, so that person is not counted as welcomed.
  const QUEUE_MAX = 30;
  const waiting = [];
  // True from the moment a welcome is picked until it has faded out, including the short pause before
  // it starts, so several arriving together queue up instead of each starting one of their own.
  let busy = false;
  function next() {
    playing = null;
    const viewer = waiting.shift();
    busy = Boolean(viewer);
    if (viewer) gsap.delayedCall(0.3, () => show(viewer));
  }
  window.welcomeViewer = viewer => {
    if (!viewer?.name) return;
    // A page in the background (a hidden browser tab) cannot play the frame: it would only pile up.
    if (document.hidden) return;
    const rank = viewer.rank ?? 1;
    const at = waiting.findIndex(other => (other.rank ?? 1) > rank);
    waiting.splice(at < 0 ? waiting.length : at, 0, viewer);
    if (waiting.length > QUEUE_MAX) {
      const dropped = waiting.pop();
      if (dropped.key) link.emit("welcome-dropped", dropped.key);
    }
    if (!busy) next();
  };

  if (!PREVIEW) link.on("welcome", viewer => window.welcomeViewer(viewer));
  // "Tải lại overlay" on the control page, for welcome.html as a source of its own (the jar page and
  // live.html reload themselves).
  if (!onJar) link.on("overlay-reload", () => { if (window.top === window) location.reload(); });
  // Lets the server know a page that can show the frame is open (again after any reconnect), but only
  // while it is visible. Hidden, the browser stops its animation, so a frame would never finish and the
  // queue would only grow: the page says goodbye, empties its queue and stops, until it is shown again.
  const hello = () => { if (!document.hidden && !PREVIEW) link.emit("overlay-hello"); };
  link.on("connect", hello);
  if (link.connected) hello();
  document.addEventListener("visibilitychange", () => {
    if (PREVIEW) return;
    if (!document.hidden) return hello();
    link.emit("overlay-bye");
    waiting.length = 0;
    playing?.kill();
    playing = null;
    stopLoops();
    dog.pause?.();
    frame.classList.remove("show");
    busy = false;
  });

  const test = params.get(onJar ? "welcome" : "test");
  // ?welcome=hold (?test=hold on its own) keeps one sample on screen, to see where it sits.
  if (test === "hold") {
    busy = true; // the sample stays; real welcomes wait behind it
    show({ name: "Tên người xem", badge: "KHÁCH QUÝ" });
    playing.seek(XMAS ? 4.2 : 2.4).pause();
  } else if (test !== null) {
    const samples = [
      { name: "🌙 𝑳𝑰𝑳𝒀𝑨 🌙" },
      { name: "Nik2026", badge: "TOP 1" },
      { name: "Trần Chí Hữu" },
      { name: "Khô Bòoo", badge: "HỘ VỆ" }
    ];
    let i = 0;
    const loop = () => { window.welcomeViewer(samples[i++ % samples.length]); gsap.delayedCall(SHOW_SECONDS + 1.2, loop); };
    gsap.delayedCall(0.6, loop);
  }
})();
