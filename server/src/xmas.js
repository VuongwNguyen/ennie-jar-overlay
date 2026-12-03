// The Christmas interactions (the snow globe jar, overlay/xmas.js):
// - comments: one that mentions Christmas sends up a sky lantern with the person's name ("xmas-chat", kind
//   "noel"); one that wishes Ennie something ("chúc", "merry christmas") does too, and Ennie thanks them out loud
//   (kind "wish");
// - likes: passed on, a few at a time, as snow falling into the globe, with the live's total of likes, which
//   lights up the tree outside one tier at a time ("xmas-like");
// - Santa's rounds: every few minutes (settings) while a Christmas overlay is open, his sleigh flies past ("xmas-sleigh") and
//   drops his golden present; when the next one is goes to the overlays ("xmas-next"), which count down to it;
// - catching that present: the first
//   person to send a gift of the price it shows, within the time set, catches it and wins a little treat
//   ("xmas-catch"). The prices are real ones gifts have, from 1 to 100 coins.
const FIRST_MS = 6000;
const DROP_MS = 2700;             // into the flight, when the present is dropped
const FORGET_MS = 60 * 1000;      // a reload shorter than this keeps the rounds as they were
const CATCH_GAP_MS = 60 * 1000;   // a new present at most once a minute, however many overlays ask
const PRICES = [1, 5, 10, 15, 20, 30, 99, 100];
const LIKE_SEND_MS = 400;
const REWARDS = [
  "Ennie gửi bạn một lời chúc Giáng sinh thật to trên live 🎄",
  "Ennie nhảy một điệu Jingle Bells tặng bạn 💃",
  "Bạn được Ennie gọi tên cảm ơn ba lần 💖",
  "Bạn được chọn một bài hát Noel để Ennie hát ✨",
  "Ennie đội sừng tuần lộc vẫy tay chào bạn 🦌",
  "Bạn được Ennie thả tim cả phòng tặng bạn ❤️",
  "Một điều ước Noel của bạn được Ennie đọc to trên live ⭐",
  "Ennie kể một câu chuyện Giáng sinh ngắn tặng bạn 📖"
];

// Without accents and in lower case, for finding words whichever way they are typed.
const plain = text => String(text ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase();
const WISH = /\bchuc\b|merry|xmas|happy\s*(new\s*year|christmas)|giang\s*sinh\s*vui|noel\s*vui/;
// Whole words only ("trong gia đình" is not "ông già"), and not the snowflake, which people have in their names.
const NOEL = /\bnoel\b|\bgiang\s*sinh\b|christmas|\bx-?mas\b|\bmerry\b|\bong\s+gia\s+(noel|tuyet)\b|\btuan\s*loc\b|🎄|🎅|🤶|⛄|🦌/u;

export function createXmas({ app, io, catalog, settings = () => ({}) }) {
  // From data/effects.json (index.js): the golden present on or off, how long it waits, and how often Santa comes.
  const goldenOn = () => settings().golden !== false;
  const catchSeconds = () => settings().goldenSeconds ?? 60;
  const everyMs = () => (settings().goldenEvery ?? 5) * 60_000;
  let likes = 0, likeTotal = 0, likeTimer = null;
  let round = null, lastRound = 0, roundTimer = null;
  const publicUser = user => ({ id: user.id, nickname: user.nickname, avatar: user.avatar || "" });
  // Paused while "Cá Sấu Cắn" is on (index.js): no rounds, no countdown, comments and likes not passed on, and
  // the pages hold their own Christmas moments ("xmas-paused"). The welcome and the team heart go on as usual.
  let paused = false;

  function onChat(user, text) {
    const words = String(text ?? "").slice(0, 200);
    const seen = plain(words);
    const kind = WISH.test(seen) ? "wish" : NOEL.test(seen) || NOEL.test(words) ? "noel" : null;
    if (kind) io.emit("xmas-chat", { user: publicUser(user), text: words.slice(0, 80), kind });
  }

  // Likes come in bursts; sent on together, a few times a second.
  function onLike(count, total) {
    likes += Math.max(1, Math.min(100, Number(count) || 1));
    if (Number(total) > 0) likeTotal = Number(total);
    likeTimer ??= setTimeout(() => {
      likeTimer = null;
      io.emit("xmas-like", { count: likes, total: likeTotal });
      likes = 0;
    }, LIKE_SEND_MS);
  }

  // The gift shown on the present for a price: one TikTok has a picture of, preferring a short name.
  function giftFor(price) {
    const gifts = catalog.list().filter(gift => gift.coins === price && gift.image);
    gifts.sort((a, b) => a.name.length - b.name.length);
    return gifts[0] ? { name: gifts[0].name, image: gifts[0].image } : null;
  }

  function openRound() {
    const now = Date.now();
    if (!goldenOn() || round || now - lastRound < CATCH_GAP_MS) return;
    const prices = PRICES.filter(price => giftFor(price));
    if (!prices.length) return;
    const price = prices[Math.floor(Math.random() * prices.length)];
    round = { id: now.toString(36), price, gift: giftFor(price), seconds: catchSeconds(), endsAt: now + catchSeconds() * 1000 };
    lastRound = now;
    clearTimeout(testTimer);
    testRound = null;
    io.emit("xmas-catch", { state: "open", ...round });
    roundTimer = setTimeout(() => {
      if (!round) return;
      io.emit("xmas-catch", { state: "missed", id: round.id, price: round.price });
      round = null;
    }, catchSeconds() * 1000);
  }

  // Santa's rounds. They start a moment after the first overlay opens, and go on through reloads.
  const watching = new Set();
  let nextAt = 0, nextTimer = null, forgetTimer = null;
  // Nothing to count down to while the golden present is switched off.
  const next = () => ({ at: (goldenOn() && nextAt) || null, every: everyMs(), now: Date.now() });
  // Switched on or off on the control page: a present that is out goes at once, and nobody wins it. A new time
  // between rounds, or the present switched on again, starts the countdown from its full time; a new waiting time
  // counts from the next present.
  function goldenChanged(restart) {
    if (restart && nextAt) schedule(everyMs());
    if (!goldenOn() && round) {
      clearTimeout(roundTimer);
      io.emit("xmas-catch", { state: "off", id: round.id });
      round = null;
    }
    // A test one that is out goes too.
    if (!goldenOn() && testRound) {
      clearTimeout(testTimer);
      io.emit("xmas-catch", { state: "off", id: testRound.id });
      testRound = null;
    }
    io.emit("xmas-next", next());
  }
  function schedule(ms) {
    clearTimeout(nextTimer);
    nextAt = Date.now() + ms;
    nextTimer = setTimeout(fly, ms);
    io.emit("xmas-next", next());
  }
  function fly() {
    if (paused) return;
    io.emit("xmas-sleigh");
    setTimeout(openRound, DROP_MS);
    schedule(everyMs());
  }
  function watch(socket) {
    clearTimeout(forgetTimer);
    watching.add(socket.id);
    if (!nextAt && !paused) schedule(FIRST_MS);
  }
  // Paused or going again. Paused: a present that is out goes at once (nobody wins it) and the countdown stops;
  // going again, the countdown starts from its full time if a Christmas page is open.
  function setPaused(value) {
    paused = value === true;
    if (paused) {
      clearTimeout(nextTimer);
      nextAt = 0;
      if (round) { clearTimeout(roundTimer); io.emit("xmas-catch", { state: "off", id: round.id }); round = null; }
      if (testRound) { clearTimeout(testTimer); io.emit("xmas-catch", { state: "off", id: testRound.id }); testRound = null; }
      io.emit("xmas-next", next());
    } else if (watching.size) {
      schedule(everyMs());
    }
    io.emit("xmas-paused", { paused });
  }
  function unwatch(socket) {
    if (!watching.delete(socket.id) || watching.size) return;
    clearTimeout(forgetTimer);
    forgetTimer = setTimeout(() => {
      clearTimeout(nextTimer);
      nextAt = 0;
      io.emit("xmas-next", next());
    }, FORGET_MS);
  }

  // A gift that has been credited (index.js handleGift): the first one of the right price catches the present.
  function onGift(event) {
    if (!round || Date.now() > round.endsAt || event.gift.diamondCount !== round.price) return;
    clearTimeout(roundTimer);
    const reward = REWARDS[Math.floor(Math.random() * REWARDS.length)];
    io.emit("xmas-catch", { state: "won", id: round.id, price: round.price, gift: round.gift, user: publicUser(event.user), reward });
    round = null;
  }

  // "Thử tính năng Noel" on the control page: sends one of the Christmas features to the overlays. A test golden
  // present is only for show: real gifts do not count for it, and it never takes the place of a real one.
  let testRound = null, testTimer = null;
  function openTest() {
    const price = PRICES[Math.floor(Math.random() * PRICES.length)], now = Date.now();
    testRound = { id: `test-${now.toString(36)}`, price, gift: giftFor(price), seconds: catchSeconds(), endsAt: now + catchSeconds() * 1000 };
    io.emit("xmas-catch", { state: "open", ...testRound });
    clearTimeout(testTimer);
    testTimer = setTimeout(() => endTest("missed"), catchSeconds() * 1000);
  }
  function endTest(state) {
    clearTimeout(testTimer);
    if (!testRound) return;
    const { id, price, gift } = testRound;
    testRound = null;
    io.emit("xmas-catch", state === "won"
      ? { state, id, price, gift, user: { id: "test", nickname: "Người thử", avatar: "" }, reward: REWARDS[Math.floor(Math.random() * REWARDS.length)] }
      : { state, id, price });
  }
  const TESTS = {
    noel: name => io.emit("xmas-chat", { user: { id: "test", nickname: name, avatar: "" }, text: "noel vui", kind: "noel" }),
    wish: name => io.emit("xmas-chat", { user: { id: `test-${Date.now()}`, nickname: name, avatar: "" }, text: "chúc Ennie giáng sinh vui vẻ", kind: "wish" }),
    like: () => io.emit("xmas-like", { count: 8, total: 0 }),
    catch: () => openTest(),
    "catch-won": () => { if (!testRound) openTest(); clearTimeout(testTimer); testTimer = setTimeout(() => endTest("won"), 1500); },
    "catch-missed": () => { if (!testRound) openTest(); clearTimeout(testTimer); testTimer = setTimeout(() => endTest("missed"), 1500); }
  };
  // The countdown from ten, then the sleigh and a test present; after it the real countdown again.
  TESTS.next = () => {
    io.emit("xmas-next", { at: Date.now() + 10_000, every: everyMs(), now: Date.now() });
    setTimeout(() => {
      io.emit("xmas-test", { what: "sleigh" });
      io.emit("xmas-next", next());
      setTimeout(() => { if (!round) openTest(); }, DROP_MS);
    }, 10_000);
  };
  for (const what of ["sleigh", "tree", "pile", "elves", "globe"]) TESTS[what] = () => io.emit("xmas-test", { what });
  app.post("/api/xmas/test", (req, res) => {
    const what = String(req.body?.what ?? "");
    if (!Object.hasOwn(TESTS, what)) return res.status(400).json({ error: "Không có tính năng này" });
    if ((what === "next" || what.startsWith("catch")) && round) return res.status(409).json({ error: "Đang có hộp quà thật, đợi xong rồi thử" });
    TESTS[what](String(req.body?.nickname ?? "").trim().slice(0, 40) || "Người thử");
    res.json({ ok: true });
  });

  // For trying it out from a script.
  app.post("/api/simulate/chat", (req, res) => {
    const nickname = String(req.body?.nickname ?? "").trim().slice(0, 40) || "Người xem";
    onChat({ id: `sim-${nickname}`, nickname, avatar: "" }, req.body?.text);
    res.json({ ok: true });
  });
  app.post("/api/simulate/like", (req, res) => {
    onLike(req.body?.count, req.body?.total);
    res.json({ ok: true });
  });

  return {
    onUser(user, source, extra) {
      if (paused) return;
      if (source === "chat") onChat(user, extra?.text);
      else if (source === "like") onLike(extra?.count, extra?.total);
    },
    onGift: event => { if (!paused) onGift(event); },
    goldenChanged,
    setPaused,
    greet(socket) {
      socket.on("xmas-hello", () => watch(socket));
      socket.on("disconnect", () => unwatch(socket));
      socket.emit("xmas-paused", { paused });
      socket.emit("xmas-next", next());
      if (round) socket.emit("xmas-catch", { state: "open", ...round });
    }
  };
}
