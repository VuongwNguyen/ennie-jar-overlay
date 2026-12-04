// "Khủng Long Cắn" on screen (croc.html). The server (server/src/croc-game.js) sends the game as it changes, with
// what just happened (event); this page draws it and plays the moment: a tooth going down, the crocodile winking
// at a safe one or snapping shut on the dangerous one, the clock, who is in and who was bitten, and the winner.
// It never knows which tooth is dangerous until someone presses it.
(() => {
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const root = $("croc"), panel = $("panel");

  // Drawn at 720 x 960 and scaled to whatever box the layout gives it.
  const fit = () => document.documentElement.style.setProperty("--fit", Math.min(innerWidth / 720, innerHeight / 960));
  fit();
  addEventListener("resize", fit);

  const fmt = n => Number(n || 0).toLocaleString("vi-VN");
  // A round picture, or the first letter when there is none or it does not load (TikTok's links expire).
  // Ennie, when she plays, has her own picture from this server (models/ennie.png).
  function avatar(person, box = document.createElement("span")) {
    box.className = person?.idol ? "avatar idol" : "avatar";
    box.replaceChildren();
    const letter = () => { box.replaceChildren(); box.textContent = [...String(person?.nickname ?? "")][0]?.toUpperCase() || "🦖"; };
    if (/^(https?:\/\/|\/)/i.test(person?.avatar ?? "")) {
      const img = new Image();
      img.referrerPolicy = "no-referrer";
      img.alt = "";
      img.onerror = letter;
      img.src = person.avatar;
      box.append(img);
    } else {
      letter();
    }
    return box;
  }

  // ---------- Sounds (the Web Audio makings of sfx.js), at full volume ----------
  const kit = window.sfxKit;
  if (params.has("preview")) kit?.setVolume(0); else kit?.setVolume(1);
  const sounds = kit ? (() => {
    const { play, limited, tone, bell, noise, click, note } = kit;
    const brass = (t, semis, length, peak = 0.04) => {
      for (const detune of [-7, 7]) tone(t, note(semis), length, { type: "sawtooth", peak, attack: 0.012, detune });
      tone(t, note(semis) * 2, length, { type: "triangle", peak: peak * 0.8, attack: 0.012 });
    };
    const drum = (t, peak = 0.55) => {
      tone(t, 130, 0.35, { peak, to: 42, roomy: 0.4 });
      noise(t, 0.16, { type: "lowpass", from: 1800, to: 200, peak: peak * 0.35, attack: 0.002, roomy: 0.4 });
    };
    return {
      // The game opening for players: a quick fanfare.
      open: play(t => [[0, 0], [0.1, 4], [0.2, 7], [0.34, 12]].forEach(([at, s], i) => brass(t + at, s, i === 3 ? 0.7 : 0.12))),
      // Someone joining: a bright pop.
      join: limited(150, t => { bell(t, note(12), 0.4, 0.09); bell(t + 0.07, note(19), 0.5, 0.08); }),
      // A new round: two drum hits and a chord.
      round: play(t => { drum(t); drum(t + 0.18, 0.7); for (const s of [0, 4, 7]) tone(t + 0.18, note(s - 12), 0.9, { type: "triangle", peak: 0.05 }); }),
      // Someone's turn: a chime.
      turn: play(t => { bell(t, note(7), 0.5, 0.08); bell(t + 0.1, note(12), 0.6, 0.07); }),
      // The last seconds of a turn or of joining.
      tick: play((t, last) => tone(t, last ? 1175 : 880, 0.08, { type: "sine", peak: 0.28, attack: 0.002, roomy: 0.1 })),
      // A tooth pressed down.
      press: play(t => { click(t, 1400, 0.35); tone(t, 200, 0.14, { peak: 0.35, to: 110, roomy: 0.2 }); }),
      // A safe tooth: a rising "phew" of bells.
      safe: play(t => [0, 4, 7, 12, 16].forEach((s, i) => bell(t + i * 0.07, note(s), 0.7, 0.08))),
      // The bite: a snap, a deep thump, a crunch, then a sad slide down.
      bite: play(t => {
        noise(t, 0.1, { type: "highpass", from: 5000, to: 2500, peak: 0.55, attack: 0.001, roomy: 0.2 });
        tone(t, 140, 0.55, { peak: 0.95, to: 38, roomy: 0.3 });
        noise(t + 0.02, 0.5, { type: "lowpass", from: 1600, to: 120, peak: 0.6, attack: 0.002 });
        for (let i = 0; i < 6; i++) click(t + 0.04 + i * 0.035, 900 + i * 150, 0.2);
        tone(t + 0.6, note(-5), 0.9, { type: "triangle", peak: 0.1, to: note(-17) });
      }),
      // Time up for a turn: a "womp womp".
      timeout: play(t => { tone(t, note(-17), 0.3, { type: "triangle", peak: 0.12 }); tone(t + 0.32, note(-19), 0.6, { type: "triangle", peak: 0.12, to: note(-21) }); }),
      // A round where everyone was safe: a cheerful run.
      roundEnd: play(t => [0, 2, 4, 7, 9, 12].forEach((s, i) => bell(t + i * 0.06, note(s + 12), 0.4, 0.06))),
      // The winner: a fanfare with bells raining.
      win: play(t => {
        [[0, 0], [0.13, 4], [0.26, 7], [0.42, 12], [0.55, 7], [0.68, 12], [0.84, 16]].forEach(([at, s], i) => brass(t + at, s, i === 6 ? 1.4 : 0.14));
        for (let i = 0; i < 14; i++) bell(t + 0.9 + i * 0.12, note([0, 4, 7, 12, 16, 19, 24][i % 7] + 12), 0.6, 0.04);
      }),
      // No game (too few players) or no survivor: a falling sigh.
      sad: play(t => { for (const [at, s] of [[0, -5], [0.25, -7], [0.5, -10]]) tone(t + at, note(s - 12), 0.4, { type: "triangle", peak: 0.1 }); }),
      // A command that cannot be taken (a tooth already pressed, no places left).
      no: limited(400, t => tone(t, 220, 0.16, { type: "square", peak: 0.05, roomy: 0.2 }))
    };
  })() : {};
  const sound = (name, ...args) => { try { sounds[name]?.(...args); } catch { /* a sound never stops the game */ } };

  // ---------- The crocodile's teeth ----------
  // Six teeth along the lower jaw's rim (the mouth is an ellipse: centre 360,262, half-width 262, half-height 70).
  const TEETH = 6, teeth = [];
  (function buildTeeth() {
    const svgNs = "http://www.w3.org/2000/svg";
    const make = (tag, attrs) => { const el = document.createElementNS(svgNs, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); return el; };
    for (let n = 1; n <= TEETH; n++) {
      const x = 150 + (n - 1) * 84;
      const base = 262 + 70 * Math.sqrt(Math.max(0, 1 - ((x - 360) / 262) ** 2)) - 6;
      const g = make("g", { class: "tooth", "data-n": n });
      g.append(make("path", { class: "shape", d: `M${x - 28} ${base} Q${x - 24} ${base - 42} ${x} ${base - 56} Q${x + 24} ${base - 42} ${x + 28} ${base} Z`, "stroke-linejoin": "round" }));
      const mark = (cls, text) => { const t = make("text", { class: `tooth-mark ${cls}`, x, y: base - 24 }); t.textContent = text; return t; };
      g.append(mark("ok", "✓"), mark("bad", "✗"));
      teeth.push(g);
      $("teeth").append(g);
      // Its number on the jaw below.
      $("teeth").append(make("circle", { class: "num-dot", cx: x, cy: base + 46, r: 21 }));
      const label = make("text", { class: "num", x, y: base + 47 });
      label.textContent = n;
      $("teeth").append(label);
    }
  })();

  // ---------- Drawing the game ----------
  let game = null, offset = 0, lastTick = 0;
  const playerOf = id => game?.players.find(player => player.id === id);
  function drawTeeth() {
    const picked = new Set(game?.picked ?? []);
    const bitten = game?.last?.result === "bitten" ? game.last.tooth : 0;
    teeth.forEach((tooth, i) => {
      const n = i + 1;
      tooth.classList.toggle("pressed", picked.has(n));
      tooth.classList.toggle("safe", picked.has(n) && n !== bitten);
      tooth.classList.toggle("bitten", n === bitten);
    });
  }
  // The game's mode: survival, duel (two viewers) or idol (a viewer against Ennie).
  const versus = () => game?.mode === "duel" || game?.mode === "idol";
  function drawPlayers(enterId) {
    const box = $("players");
    box.replaceChildren();
    const joining = game.phase === "joining";
    const ids = joining || !game.order.length ? game.players.map(player => player.id) : game.order;
    const cards = [];
    for (const id of ids) {
      const player = playerOf(id);
      if (!player) continue;
      const card = document.createElement("div");
      card.className = player.idol ? "player idol" : "player";
      if (id === enterId) card.classList.add("enter");
      const name = document.createElement("b");
      name.textContent = player.nickname;
      const note = document.createElement("small");
      if (player.status === "out") { card.classList.add("out"); note.textContent = versus() ? "Bị cắn" : `Bị cắn · vòng ${player.outRound}`; }
      else if (game.phase === "over" && id === game.winner) note.textContent = "🏆 Thắng";
      else if (joining) note.textContent = player.idol ? "Chờ người thách đấu" : versus() ? "Được chọn ✓" : "Đã vào";
      else if (id === game.current && game.phase === "turn") { card.classList.add("now"); note.textContent = "Đang chọn…"; }
      else if (!versus() && game.acted.includes(id)) { card.classList.add("done"); note.textContent = "Đã đi"; }
      else note.textContent = "Chờ lượt";
      card.append(avatar(player), name, note);
      cards.push(card);
    }
    // While joining, the places still free: up to five in survival, two in a duel, one against Ennie.
    if (joining) {
      const viewers = game.players.filter(player => !player.idol).length;
      for (let i = viewers; i < (game.config?.maxPlayers ?? 5); i++) {
        const card = document.createElement("div");
        card.className = "player empty";
        // Face to face, the places Ennie has still to fill; in survival, the places still free.
        card.className = versus() ? "player empty waiting" : "player empty";
        card.innerHTML = versus() ? "<span>🤔</span><small>Ennie đang chọn…</small>" : "<span>🦖</span><small>Còn trống</small>";
        cards.push(card);
      }
    }
    // Face to face: the two cards with "VS" between them.
    if (versus() && cards.length === 2) {
      const vs = document.createElement("div");
      vs.className = "vs";
      vs.textContent = "VS";
      cards.splice(1, 0, vs);
    }
    box.append(...cards);
  }
  // Face to face, while joining: everyone who commented !choi, the ones Ennie picked lit up with a tick. As many
  // as fit, then how many more.
  const QUEUE_SHOWN = 14;
  function drawQueue(newId) {
    const box = $("joinQueue");
    box.replaceChildren();
    const queue = versus() && game.phase === "joining" ? game.queue ?? [] : [];
    for (const entry of queue.slice(0, QUEUE_SHOWN)) {
      const chip = document.createElement("span");
      chip.className = entry.chosen ? "chosen" : "";
      if (entry.id === newId) chip.classList.add("new");
      const face = document.createElement("i");
      if (/^(https?:\/\/|\/)/i.test(entry.avatar ?? "")) {
        const img = new Image();
        img.referrerPolicy = "no-referrer";
        img.alt = "";
        img.onerror = () => { face.textContent = [...entry.nickname][0]?.toUpperCase() ?? "?"; };
        img.src = entry.avatar;
        face.append(img);
      } else {
        face.textContent = [...entry.nickname][0]?.toUpperCase() ?? "?";
      }
      const label = document.createElement("em");
      label.textContent = entry.chosen ? `✓ ${entry.nickname}` : entry.nickname;
      chip.append(face, label);
      box.append(chip);
    }
    if (queue.length > QUEUE_SHOWN) {
      const more = document.createElement("span");
      more.className = "more";
      more.textContent = `+${queue.length - QUEUE_SHOWN} người`;
      box.append(more);
    }
  }
  // What a mode is called on the overlay, and the rules !help shows for it (the guide shows all three).
  const MODE_TAG = { survival: "", duel: "⚔️ Đấu 1-1", idol: "🐶 Thách đấu Ennie" };
  const RULES = {
    guide: [
      "Khi Ennie mở ván, gõ <code>!choi</code> để tham gia.",
      "Tới lượt mình thì gõ <code>!1</code> đến <code>!6</code> để chọn 1 chiếc răng chưa ai chọn.",
      "Mỗi hàm có 1 răng bị gài: chọn trúng là bị khủng long cắn! 😱",
      "3 chế độ: 🦖 Sinh tồn (tối đa 5 người) · ⚔️ Đấu 1-1 · 🐶 Thách đấu Ennie (Ennie thua thì trả kèo)."
    ],
    survival: [
      "Gõ <code>!choi</code> để giành 1 trong 5 suất.",
      "Tới lượt mình thì gõ <code>!1</code> đến <code>!6</code> để nhổ 1 chiếc răng chưa ai chọn.",
      "Mỗi vòng có 1 răng bị gài: chọn trúng là khủng long cắn, bị loại! 😱",
      "Không chọn trong 15 giây thì mất lượt. Người sống sót cuối cùng thắng! 🏆"
    ],
    duel: [
      "Gõ <code>!choi</code> để đăng ký, Ennie chọn 2 người vào đấu.",
      "Hai bên thay phiên gõ <code>!1</code> đến <code>!6</code> trên cùng một hàm răng.",
      "Ai chọn trúng răng bị gài là bị cắn, thua! 😱",
      "Không chọn trong 15 giây thì khủng long chọn giùm một răng bất kỳ."
    ],
    idol: [
      "Gõ <code>!choi</code> để xin thách đấu, Ennie chọn 1 người.",
      "Thay phiên với Ennie, gõ <code>!1</code> đến <code>!6</code> để chọn răng.",
      "Ai chọn trúng răng bị gài là bị cắn, thua! 😱",
      "Ennie bị cắn thì phải làm kèo đã bốc từ đầu ván! 🎯"
    ]
  };
  let rulesFor = "";
  function drawRules(kind) {
    if (rulesFor === kind) return;
    rulesFor = kind;
    $("rules").innerHTML = RULES[kind].map((line, i) => `<div>${i + 1}. ${line}</div>`).join("");
  }
  function drawTurn() {
    const showing = game.current && (game.phase === "turn" || game.phase === "pause");
    $("turn").classList.toggle("on", !!showing);
    if (!showing) return;
    const player = playerOf(game.current);
    avatar(player, $("turnAvatar"));
    $("turnName").textContent = player?.nickname ?? "";
    // While the moment plays, the card says what they chose instead of counting down. Ennie's turn has no clock.
    const result = game.phase === "pause" && game.last?.playerId === game.current ? game.last : null;
    $("turn").classList.toggle("result", !!result);
    $("turn").classList.toggle("noclock", !!player?.idol);
    const auto = result?.auto ? " (khủng long chọn giùm)" : "";
    $("turnLabel").textContent = result ? "Vừa chọn" : "Đến lượt";
    $("turnHint").textContent = !result ? (player?.idol ? "Ennie đang chọn răng… 🤔" : "Gõ !1 đến !6 để chọn răng")
      : result.result === "bitten" ? `Răng ${result.tooth} · bị cắn 😱${auto}`
      : result.result === "safe" ? `Răng ${result.tooth} · an toàn ✅${auto}`
      : "Hết giờ · mất lượt ⏰";
  }
  // Folded while waiting: the card at the part's left edge says what to type and how many are in. Folded before the
  // game, it showed in full while played; once over, the result stays a while, then it folds back.
  const RESULT_SHOW_MS = 10_000;
  let foldBackTimer = 0, toldFolded = false;
  function drawMini() {
    clearTimeout(foldBackTimer);
    let resultSeen = false;
    if (game.phase === "over" && game.folded) {
      const left = (game.endedAt || 0) + RESULT_SHOW_MS - (Date.now() + offset);
      resultSeen = left <= 0;
      if (!resultSeen) foldBackTimer = setTimeout(drawMini, left + 50);
    }
    const folded = game.on !== false && !!game.folded && (game.phase === "idle" || game.phase === "joining" || resultSeen);
    root.classList.toggle("folded", folded);
    document.body.classList.toggle("folded", folded);
    // Inside live.html: it moves this part against the edge of the screen while folded (and says which edge).
    if (folded !== toldFolded && window.parent !== window) {
      toldFolded = folded;
      try { window.parent.postMessage({ type: "croc-folded", folded }, location.origin); } catch { /* not in live.html */ }
    }
    if (game.phase === "idle" || game.phase === "over") {
      $("miniTitle").textContent = "Khủng Long Cắn";
      $("miniLine").textContent = "Chờ Ennie mở ván nha!";
      return;
    }
    const queued = game.queue?.length ?? 0;
    $("miniTitle").innerHTML = "Gõ <code>!choi</code> để chơi";
    $("miniLine").innerHTML = game.mode === "idol" ? `Thách đấu Ennie · <em>${queued}</em> người đăng ký`
      : game.mode === "duel" ? `Đấu 1-1 · <em>${queued}</em> người đăng ký`
      : `<em>${game.players.length}/${game.config?.maxPlayers ?? 5}</em> người · chờ Ennie bắt đầu`;
  }
  function draw(enterId) {
    // Switched on with no game open yet: the crocodile and how to play, until Ennie opens one. Switched off:
    // nothing on screen.
    root.classList.toggle("on", game.on !== false);
    root.classList.toggle("guiding", game.on !== false && game.phase === "idle");
    root.classList.toggle("joining", game.phase === "joining");
    root.classList.toggle("over", game.phase === "over");
    for (const mode of ["survival", "duel", "idol"]) root.classList.toggle(`mode-${mode}`, game.mode === mode && game.phase !== "idle");
    // The mode in the corner (the round number in survival).
    $("round").textContent = game.phase === "idle" ? "" : versus() ? MODE_TAG[game.mode]
      : game.round && game.phase !== "joining" ? `Vòng ${game.round}` : "";
    // Joining: what to type, and how many places there are.
    $("joinTitle").innerHTML = game.mode === "idol" ? "Gõ <code>!choi</code> để xin thách đấu Ennie"
      : game.mode === "duel" ? "Gõ <code>!choi</code> để đăng ký đấu 1-1" : "Gõ <code>!choi</code> để tham gia";
    drawQueue(enterId);
    const queued = game.queue?.length ?? 0;
    $("joinPlaces").textContent = game.mode === "idol" ? `Ennie sẽ chọn 1 người thách đấu · ${queued} người đã đăng ký`
      : game.mode === "duel" ? `Ennie sẽ chọn 2 người · ${queued} người đã đăng ký`
      : `${game.players.length}/${game.config?.maxPlayers ?? 5} người đã vào · chờ Ennie bắt đầu`;
    // Against Ennie: the dare she owes if she is bitten, on show the whole game.
    $("dareLine").textContent = game.mode === "idol" && game.dare ? `🎯 Ennie bị cắn thì phải: ${game.dare}` : "";
    drawRules(game.phase === "idle" ? "guide" : game.mode in RULES ? game.mode : "survival");
    drawMini();
    drawTeeth();
    drawPlayers(enterId);
    drawTurn();
    tick();
  }

  // The seconds left for a turn, in a ring, the last five ticking. (Joining has no clock: Ennie starts the game.)
  function tick() {
    if (!game) return;
    const now = Date.now() + offset;
    let left = 0, total = 0;
    if (game.phase === "turn") {
      // Ennie's turn: no clock.
      if (!game.turnEndsAt) return;
      total = game.config?.turnSeconds ?? 15;
      // The layout page's made-up game: the clock stays still.
      if (params.has("preview")) { $("turnLeft").textContent = 9; $("ringLeft").style.strokeDashoffset = 245 * 0.4; return; }
      left = Math.max(0, Math.ceil((game.turnEndsAt - now) / 1000));
      $("turnLeft").textContent = left;
      $("ringLeft").style.strokeDashoffset = 245 * (1 - Math.max(0, game.turnEndsAt - now) / (total * 1000));
      $("ring").classList.toggle("hurry", left <= 5);
    } else {
      return;
    }
    if (left >= 1 && left <= 5 && left !== lastTick) { lastTick = left; sound("tick", left <= 2); }
    if (left > 5) lastTick = 0;
  }
  setInterval(tick, 250);

  // ---------- The moments ----------
  function banner(kind, text, small, ms = 1800) {
    const el = document.createElement("div");
    el.className = `banner ${kind}`;
    el.textContent = text;
    if (small) { const s = document.createElement("small"); s.textContent = small; el.append(s); }
    panel.append(el);
    setTimeout(() => el.remove(), ms);
  }
  const replay = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };
  function blinkNow() { replay($("eyes"), "blink"); }
  setInterval(() => { if (Math.random() < 0.5) blinkNow(); }, 3200);

  function endScreen() {
    const end = $("end");
    end.replaceChildren();
    const add = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text != null) el.textContent = text; end.append(el); return el; };
    const confetti = () => {
      for (let i = 0; i < 40; i++) {
        const piece = document.createElement("span");
        piece.className = "confetti";
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.background = ["#5fb85f", "#ffd86f", "#ff6fb1", "#fff", "#2f7d3a"][i % 5];
        piece.style.animationDuration = `${2.4 + Math.random() * 2}s`;
        piece.style.animationDelay = `${Math.random() * 1.2}s`;
        piece.style.setProperty("--sway", `${(Math.random() - 0.5) * 120}px`);
        piece.style.setProperty("--spin", `${(Math.random() - 0.5) * 900}deg`);
        end.append(piece);
      }
    };
    const winner = playerOf(game.winner), loser = playerOf(game.loser);
    // Against Ennie: she won, or she was bitten and owes the dare.
    if (game.mode === "idol" && winner) {
      if (winner.idol) {
        add("div", "trophy", "😎");
        end.append(avatar(winner));
        add("h1", "", "Ennie thắng!");
        add("p", "", `${loser?.nickname ?? "Người thách đấu"} bị khủng long cắn rồi 😜`);
      } else {
        add("div", "trophy", "😱🦖");
        end.append(avatar(winner));
        add("h1", "", "Ennie bị cắn!");
        add("div", "name", `${winner.nickname} thắng Ennie`);
        add("p", "dare", `🎯 Ennie phải: ${game.dare}`);
        confetti();
      }
      return;
    }
    // A duel: the winner, and who was bitten.
    if (game.mode === "duel" && winner) {
      add("div", "trophy", "🏆");
      end.append(avatar(winner));
      add("h1", "", "Thắng đấu 1-1!");
      add("div", "name", winner.nickname);
      add("p", "", `${loser?.nickname ?? "Đối thủ"} bị khủng long cắn 🦖`);
      confetti();
      return;
    }
    if (winner) {
      add("div", "trophy", "🏆");
      end.append(avatar(winner));
      add("h1", "", "Người sống sót!");
      add("div", "name", winner?.nickname ?? "");
      add("p", "", `Thoát khỏi hàm khủng long qua ${fmt(game.round)} vòng 🦖`);
      for (let i = 0; i < 40; i++) {
        const piece = document.createElement("span");
        piece.className = "confetti";
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.background = ["#5fb85f", "#ffd86f", "#ff6fb1", "#fff", "#2f7d3a"][i % 5];
        piece.style.animationDuration = `${2.4 + Math.random() * 2}s`;
        piece.style.animationDelay = `${Math.random() * 1.2}s`;
        piece.style.setProperty("--sway", `${(Math.random() - 0.5) * 120}px`);
        piece.style.setProperty("--spin", `${(Math.random() - 0.5) * 900}deg`);
        end.append(piece);
      }
    } else if (!game.round) {
      add("div", "trophy", "🦖💤");
      add("h1", "", game.mode === "idol" ? "Chưa ai thách đấu" : "Chưa đủ người chơi");
      add("p", "", game.mode === "idol" ? "Chưa có ai gõ !choi để thách đấu Ennie. Ennie mở ván khác nha!"
        : `Cần ${game.mode === "duel" ? "2" : `ít nhất ${game.config?.minPlayers ?? 2}`} người gõ !choi. Ennie mở ván khác nha!`);
    } else {
      add("div", "trophy", "😱");
      add("h1", "", "Không ai sống sót!");
      add("p", "", "Khủng long thắng ván này rồi 🦖");
    }
  }

  let helpTimer = 0;
  function play(event) {
    const who = event?.playerId ? playerOf(event.playerId)?.nickname ?? "" : "";
    const upper = $("upper"), eyes = $("eyes");
    switch (event?.type) {
      case "opened": sound("open"); break;
      case "joined": case "queued": sound("join"); if (root.classList.contains("folded")) replay($("mini"), "bump"); break;
      case "chosen": if (event.chosen) sound("turn"); break;
      case "roundStart":
        upper.classList.remove("bite");
        upper.classList.add("idle");
        eyes.classList.remove("angry");
        banner("round", versus() ? "Bắt đầu! ⚔️" : `Vòng ${game.round}`, "Một chiếc răng đã bị gài! 🤫");
        sound("round");
        break;
      case "turn": sound("turn"); break;
      case "safe":
        sound("press");
        setTimeout(() => { sound("safe"); replay(eyes, "wink"); banner("safe", "An toàn! 😮‍💨", event.auto ? `Khủng long chọn giùm ${who}` : `${who} thoát nạn`); }, 280);
        break;
      case "bitten":
        sound("press");
        setTimeout(() => {
          upper.classList.remove("idle");
          upper.classList.add("bite");
          eyes.classList.add("angry");
          replay(panel, "shake");
          sound("bite");
          banner("bitten", "CẮN!! 🦖", versus() ? `${who} thua rồi!` : `${who} bị loại`, 3000);
        }, 300);
        setTimeout(() => { upper.classList.remove("bite"); eyes.classList.remove("angry"); }, 1700);
        break;
      case "timeout": sound("timeout"); banner("timeout", "Hết giờ ⏰", `${who} mất lượt`); break;
      case "roundEnd": sound("roundEnd"); banner("info", "Cả vòng an toàn! 🎉", "Đổi răng gài mới…", 2200); break;
      case "winner": endScreen(); sound("win"); break;
      case "noWinner": case "cancelled": endScreen(); sound("sad"); break;
      case "help":
        clearTimeout(helpTimer);
        $("help").classList.add("on");
        helpTimer = setTimeout(() => $("help").classList.remove("on"), 7000);
        break;
      case "rejected":
        sound("no");
        if (event.reason === "taken") banner("info", `Răng ${event.tooth} đã có người chọn`, "Chọn răng khác nha!", 1500);
        if (event.reason === "full") banner("info", "Đủ người rồi!", "Đợi ván sau nha", 1500);
        break;
      default: break;
    }
  }

  // Which edge of the screen the folded card sits against on live.html (left on its own).
  addEventListener("message", event => {
    if (event.origin === location.origin && event.data?.type === "croc-edge") document.body.dataset.edge = event.data.side === "right" ? "right" : "left";
  });

  function receive(data) {
    if (!data) return;
    if (Number.isFinite(data.now)) offset = data.now - Date.now();
    const event = data.event;
    game = data;
    draw(event?.type === "joined" || event?.type === "queued" || (event?.type === "chosen" && event.chosen) ? event.playerId : null);
    if (game.phase === "over" && !event) endScreen();
    play(event);
  }

  // The layout page shows a made-up game, to see where the part sits.
  if (params.has("preview")) {
    const now = Date.now();
    const players = [["a", "Bé Na"], ["b", "Mèo Mun"], ["c", "Tí Tun"], ["d", "Kem"]].map(([id, nickname]) => ({ id, nickname, avatar: "", status: "alive", outRound: null }));
    players[3].status = "out";
    players[3].outRound = 1;
    receive({ phase: "turn", round: 2, now, config: { maxPlayers: 5, minPlayers: 2, turnSeconds: 15 }, players, order: ["a", "b", "c", "d"], current: "b",
      acted: ["a"], picked: [2, 5], turnEndsAt: now + 9000, joinEndsAt: 0, last: { playerId: "a", tooth: 5, result: "safe" }, winner: null });
    return;
  }

  const socket = io();
  socket.on("croc", receive);
  // "Tải lại overlay" on the control page, when this page is a source of its own (live.html reloads itself).
  socket.on("overlay-reload", () => { if (window.top === window) location.reload(); });
})();
