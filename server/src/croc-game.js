// "Khủng Long Cắn", played by comment, in one of three modes the streamer picks when opening a game:
// - survival: viewers comment "!choi" (or "!join") to take one of 5 places, first come first in; Ennie starts the
//   game herself once there are at least 2 (no clock for joining). The players are shuffled, and each round one of the crocodile's 6 teeth is drawn as the
//   dangerous one. In turn, each player still in comments "!1" to "!6" to press a tooth no one has pressed this
//   round, within TURN_SECONDS. A safe tooth: they stay in. The dangerous one: the crocodile bites, they are out,
//   and the round ends at once. A player who lets the time run out only misses the turn. When everyone still in
//   has had a turn and nobody was bitten, the teeth are reset for a new round. The last one left wins.
// - duel: two viewers take turns on one jaw until one of them is bitten, who loses. Letting the time run out, the
//   crocodile presses a tooth for them at random, so nobody can win by waiting.
// - idol: one viewer against Ennie. Turns as in a duel; Ennie says her tooth and it is pressed for her on the
//   control page, with no clock. If Ennie is bitten she does a dare, drawn when the game opens from the jar
//   game's list (getDares) and shown from the start.
//   In these two, joining works differently: whoever comments "!choi" goes on a list of who wants to play
//   (the queue, shown on the overlay), Ennie picks the players from it on the control page (two for a duel, one
//   to take her on), and starts the game herself when she is ready.
// This server is the only place that knows the dangerous tooth: what is sent to the overlay (croc.html) never
// carries it, and the overlay only shows what happened. "!help" shows the rules on the overlay.
import path from "node:path";
import { randomInt, randomUUID } from "node:crypto";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";

// CROC_TURN_SECONDS shortens the turns, for tests only.
export const CROC = {
  maxPlayers: 5, minPlayers: 2, teeth: 6,
  turnSeconds: Number(process.env.CROC_TURN_SECONDS) || 15
};
// The modes: how many viewers play (players), and how many it takes to start (min).
export const MODES = {
  survival: { name: "Sinh tồn", players: CROC.maxPlayers, min: CROC.minPlayers },
  duel: { name: "Đấu 1-1", players: 2, min: 2 },
  idol: { name: "Thách đấu Ennie", players: 1, min: 1 }
};
// Ennie, as a player in the idol mode, with her picture from the overlay.
const IDOL = { id: "idol", nickname: "Ennie", avatar: "/models/ennie.png", idol: true };
// How long the overlay is given to show what happened before the game goes on, in milliseconds.
const PAUSE = { safe: 1800, timeout: 1600, bitten: 3600, roundEnd: 2400, roundStart: 1800 };
// The most who can be on the list of who wants to play face to face.
const MAX_QUEUE = 100;
// A viewer's commands are read at most this often (spam), and TikTok's message ids are remembered this many
// times back, so a message sent twice is read once.
const COMMAND_GAP_MS = 800, REMEMBERED_IDS = 1000;
const SAMPLE_DARE = "Hát một đoạn bài do người thắng chọn";

// The command in a comment: "join", "help", a tooth number, or null. Accents and spaces are forgiven
// ("!chơi", "! 3"), and only the first word counts.
export function parseCommand(text) {
  const word = String(text ?? "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d").replace(/^!\s+/, "!").split(/\s+/)[0];
  if (word === "!choi" || word === "!join") return { type: "join" };
  if (word === "!help") return { type: "help" };
  const tooth = /^!([1-9])$/.exec(word);
  if (tooth && Number(tooth[1]) <= CROC.teeth) return { type: "tooth", tooth: Number(tooth[1]) };
  return null;
}

// onSwitch(on): called when the game is switched on or off, and once it has loaded, so the rest can make way
// (index.js: the jar game is switched off and Christmas pauses; only one game at a time).
// getDares(): the dares Ennie may owe (the jar game's list), for the idol mode.
export function createCrocGame({ app, io, dataDir, onSwitch, getDares = () => [] }) {
  // phase: idle (nothing open), joining, turn (waiting for a tooth), pause (showing what happened), over.
  let game = fresh();
  let timer = null;
  // Folded to one side of the overlay while waiting (the guide, or joining), so it covers less of the stream:
  // set on the control page, it unfolds by itself when the game begins or the game is switched off.
  let folded = false;
  const seenIds = new Set(), lastCommand = new Map();

  // On or off, as the switch on the control page sets it, kept in data/croc-game.json (off for a new install).
  // Off: no game, nothing on the overlay, and comments are not read as commands.
  const file = path.join(dataDir, "croc-game.json");
  let on = false;
  async function load() {
    try { on = JSON.parse(await readFile(file, "utf8"))?.on === true; } catch { on = false; }
    await onSwitch?.(on);
  }
  async function save() {
    await mkdir(dataDir, { recursive: true });
    await writeFile(`${file}.tmp`, JSON.stringify({ on }, null, 2), "utf8");
    await rename(`${file}.tmp`, file);
  }
  async function setOn(value) {
    const was = on;
    on = value === true;
    if (!on) { folded = false; stop(); }
    else send(null);
    await save();
    if (on !== was) await onSwitch?.(on);
  }
  // Switched off from outside (the other game switched on).
  const turnOff = () => (on ? setOn(false) : undefined);

  function fresh(mode = "survival") {
    return {
      id: null, mode, phase: "idle", round: 0, players: [], queue: [], order: [], current: null, acted: new Set(), picked: new Set(),
      danger: 0, joinEndsAt: 0, turnEndsAt: 0, last: null, winner: null, loser: null, dare: "", endedAt: 0
    };
  }
  const later = (ms, fn) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  const playerOf = id => game.players.find(player => player.id === id);
  const alive = () => game.order.filter(id => playerOf(id)?.status === "alive");
  const versus = () => game.mode !== "survival";
  const mode = () => MODES[game.mode];

  // What the overlay and the control page may know: never the dangerous tooth.
  function publicState() {
    return {
      on, folded, id: game.id, mode: game.mode, modes: MODES, phase: game.phase, round: game.round, now: Date.now(),
      config: { ...CROC, maxPlayers: mode().players, minPlayers: mode().min },
      players: game.players.map(({ id, nickname, avatar, status, outRound, safe, idol }) => ({ id, nickname, avatar, status, outRound, safe, idol: !!idol })),
      // Face to face, while joining: who wants to play, and whether Ennie has picked them (chosen).
      queue: game.queue.map(({ id, nickname, avatar }) => ({ id, nickname, avatar, chosen: !!playerOf(id) })),
      order: game.order, current: game.current, acted: [...game.acted], picked: [...game.picked],
      joinEndsAt: game.joinEndsAt, turnEndsAt: game.turnEndsAt, last: game.last, winner: game.winner, loser: game.loser,
      dare: game.dare, endedAt: game.endedAt
    };
  }
  // event: what just happened, for the overlay to play (opened, joined, queued, chosen, roundStart, turn, safe, bitten, timeout,
  // roundEnd, winner, noWinner, cancelled, stopped, help, rejected).
  const send = event => io.emit("croc", { ...publicState(), event: event ?? null });

  // ---------- Joining ----------
  function start(chosen = "survival") {
    if (game.phase !== "idle" && game.phase !== "over") return false;
    clearTimeout(timer);
    game = fresh(MODES[chosen] ? chosen : "survival");
    game.id = randomUUID();
    game.phase = "joining";
    // No clock for joining in any mode: Ennie starts the game when she is ready.
    game.joinEndsAt = 0;
    // Against Ennie: her place is taken from the start, and the dare she owes if bitten is drawn now.
    if (game.mode === "idol") {
      game.players.push({ ...IDOL, status: "alive", joinedAt: Date.now(), turns: 0, safe: 0, outRound: null });
      const dares = getDares().filter(Boolean);
      game.dare = dares.length ? dares[randomInt(dares.length)] : SAMPLE_DARE;
    }
    send({ type: "opened" });
    return true;
  }
  const viewers = () => game.players.filter(player => !player.idol);
  const asPlayer = user => ({ id: user.id, nickname: user.nickname, avatar: user.avatar, status: "alive", joinedAt: Date.now(), turns: 0, safe: 0, outRound: null });
  function join(user) {
    if (game.phase !== "joining") return;
    // Face to face: onto the list Ennie picks from.
    if (versus()) {
      if (game.queue.some(entry => entry.id === user.id)) return;
      if (game.queue.length >= MAX_QUEUE) return send({ type: "rejected", reason: "full", nickname: user.nickname });
      game.queue.push({ id: user.id, nickname: user.nickname, avatar: user.avatar });
      return send({ type: "queued", playerId: user.id });
    }
    if (playerOf(user.id)) return;
    if (viewers().length >= mode().players) return send({ type: "rejected", reason: "full", nickname: user.nickname });
    const player = asPlayer(user);
    game.players.push(player);
    send({ type: "joined", playerId: player.id });
  }
  // Face to face: Ennie picks someone from the list to play, or puts them back (pick again). No more than the
  // mode's places; picking someone when they are full puts back the one picked first.
  function choose(id) {
    if (game.phase !== "joining" || !versus()) return { error: "Chỉ chọn người được khi đang đăng ký đối kháng" };
    const entry = game.queue.find(item => item.id === id);
    if (!entry) return { error: "Không có người này trong danh sách" };
    if (playerOf(id)) {
      game.players = game.players.filter(player => player.id !== id);
      send({ type: "chosen", playerId: id, chosen: false });
      return {};
    }
    if (viewers().length >= mode().players) game.players = game.players.filter(player => player.idol || player.id !== viewers()[0].id);
    game.players.push(asPlayer(entry));
    send({ type: "chosen", playerId: id, chosen: true });
    return {};
  }
  // Another mode while joining: the joining under way is called off and a new one opens in the mode chosen,
  // with everyone who had commented "!choi" already in it, so nobody has to again: on the list face to face
  // (Ennie picks afresh), the first ones as players in survival.
  function changeMode(chosen) {
    if (game.phase !== "joining") return { error: "Chỉ đổi chế độ được khi đang đăng ký" };
    if (!MODES[chosen]) return { error: "Không có chế độ này" };
    if (chosen === game.mode) return {};
    const signedUp = (versus() ? game.queue : viewers()).map(({ id, nickname, avatar }) => ({ id, nickname, avatar }));
    game.phase = "idle";
    start(chosen);
    if (versus()) game.queue = signedUp.slice(0, MAX_QUEUE);
    else for (const entry of signedUp.slice(0, mode().players)) game.players.push(asPlayer(entry));
    send({ type: "modeChanged" });
    return {};
  }
  // Ennie starts the game: in survival once at least 2 are in, face to face once she has picked its players.
  function begin() {
    if (game.phase !== "joining") return { error: "Chưa mở đăng ký" };
    if (!versus() && viewers().length < mode().min) return { error: `Cần ít nhất ${mode().min} người gõ !choi` };
    if (versus() && viewers().length !== mode().players) return { error: game.mode === "idol" ? "Chọn 1 người thách đấu trước" : "Chọn đủ 2 người trước" };
    closeJoining();
    return {};
  }
  function closeJoining() {
    if (game.phase !== "joining") return;
    // The game is on: the whole dinosaur shows (croc.js), whether it was folded or not; folded is kept, so once
    // the game is over and its result has been seen, it goes back to how it was.
    if (viewers().length < mode().min) {
      game.phase = "over";
      game.endedAt = Date.now();
      return send({ type: "cancelled", reason: "notEnough" });
    }
    // The order of play, shuffled (Fisher-Yates with the crypto generator).
    const order = game.players.map(player => player.id);
    for (let i = order.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    game.order = order;
    startRound();
  }

  // ---------- Rounds and turns ----------
  function startRound() {
    game.round += 1;
    // From the second round, whoever went first goes last, so the first turn moves round.
    if (game.round > 1) game.order = [...game.order.slice(1), game.order[0]];
    game.picked = new Set();
    game.acted = new Set();
    game.danger = randomInt(1, CROC.teeth + 1);
    game.current = null;
    game.last = null;
    game.phase = "pause";
    send({ type: "roundStart" });
    later(PAUSE.roundStart, nextTurn);
  }
  function nextTurn() {
    let next;
    if (versus()) {
      // Face to face: the two take turns on the same jaw until one is bitten.
      next = game.current ? game.order.find(id => id !== game.current) : game.order[0];
    } else {
      next = alive().find(id => !game.acted.has(id));
      if (!next) {
        // Everyone still in has had a turn and nobody was bitten: the teeth are reset for a new round.
        game.current = null;
        game.phase = "pause";
        send({ type: "roundEnd" });
        return later(PAUSE.roundEnd, startRound);
      }
    }
    game.current = next;
    game.phase = "turn";
    // Ennie has no clock: she says her tooth and it is pressed for her on the control page.
    if (playerOf(next)?.idol) {
      game.turnEndsAt = 0;
      clearTimeout(timer);
    } else {
      game.turnEndsAt = Date.now() + CROC.turnSeconds * 1000;
      later(CROC.turnSeconds * 1000, timeOut);
    }
    send({ type: "turn", playerId: next });
  }
  function timeOut() {
    if (game.phase !== "turn") return;
    const id = game.current;
    // Face to face, the crocodile presses a tooth for whoever let the time run out, so nobody wins by waiting.
    if (versus()) {
      const free = [];
      for (let n = 1; n <= CROC.teeth; n++) if (!game.picked.has(n)) free.push(n);
      return press(playerOf(id), free[randomInt(free.length)], true);
    }
    game.acted.add(id);
    game.last = { playerId: id, tooth: null, result: "timeout" };
    game.phase = "pause";
    send({ type: "timeout", playerId: id });
    later(PAUSE.timeout, nextTurn);
  }
  // A tooth pressed: only by the player whose turn it is, only one not pressed yet this round, and only once.
  // auto: pressed by the crocodile for a player whose time ran out (face to face).
  function press(user, tooth, auto = false) {
    if (game.phase !== "turn" || user?.id !== game.current) return;
    if (game.picked.has(tooth)) return send({ type: "rejected", reason: "taken", tooth, nickname: user.nickname });
    clearTimeout(timer);
    const player = playerOf(user.id);
    game.picked.add(tooth);
    game.acted.add(player.id);
    player.turns += 1;
    game.phase = "pause";
    if (tooth === game.danger) {
      player.status = "out";
      player.outRound = game.round;
      game.last = { playerId: player.id, tooth, result: "bitten", auto };
      send({ type: "bitten", playerId: player.id, tooth, auto });
      return later(PAUSE.bitten, afterBite);
    }
    player.safe += 1;
    game.last = { playerId: player.id, tooth, result: "safe", auto };
    send({ type: "safe", playerId: player.id, tooth, auto });
    later(PAUSE.safe, nextTurn);
  }
  // Someone was bitten: the round ends at once. The last one left wins; otherwise a new round. Face to face,
  // whoever was bitten loses and the other wins.
  function afterBite() {
    const left = alive();
    if (left.length === 1) return finish(left[0]);
    if (left.length === 0) return finish(null);
    startRound();
  }
  function finish(winnerId) {
    clearTimeout(timer);
    game.phase = "over";
    game.current = null;
    game.winner = winnerId;
    game.loser = game.players.find(player => player.status === "out" && player.outRound === game.round)?.id ?? null;
    game.endedAt = Date.now();
    send({ type: winnerId ? "winner" : "noWinner", playerId: winnerId });
  }
  // Stopped from the control page: the game is called off and the overlay goes back to the guide.
  function stop() {
    clearTimeout(timer);
    game = fresh(game.mode);
    send({ type: "stopped" });
  }

  // ---------- Comments ----------
  // A comment from TikTok (or the control page's test box). msgId: TikTok's id for it, to read it only once.
  function onComment(user, text, msgId = "") {
    if (!on || !user?.id) return;
    const command = parseCommand(text);
    if (!command) return;
    if (msgId) {
      if (seenIds.has(msgId)) return;
      seenIds.add(msgId);
      if (seenIds.size > REMEMBERED_IDS) seenIds.delete(seenIds.values().next().value);
    }
    // One command per viewer every COMMAND_GAP_MS; the rest is spam.
    const now = Date.now();
    if (now - (lastCommand.get(user.id) ?? 0) < COMMAND_GAP_MS) return;
    lastCommand.set(user.id, now);
    if (lastCommand.size > 2000) lastCommand.clear();
    // Nobody can play as Ennie by comment.
    if (String(user.id) === IDOL.id) return;
    const who = { id: String(user.id), nickname: String(user.nickname || "Người xem").slice(0, 40), avatar: /^https?:\/\//i.test(user.avatar ?? "") ? user.avatar : "" };
    if (command.type === "join") return join(who);
    if (command.type === "help") return game.phase === "idle" ? undefined : send({ type: "help" });
    if (command.type === "tooth") return press(who, command.tooth);
  }

  // ---------- The control page ----------
  app.get("/api/croc", (_req, res) => res.json(publicState()));
  // The switch: { on: true | false }. Turned off, a game under way stops.
  app.post("/api/croc/settings", async (req, res) => {
    await setOn(req.body?.on === true);
    res.json(publicState());
  });
  // Opening a game, in a mode ({ mode: "survival" | "duel" | "idol" }), turns the game on, as starting a round
  // does for the jar game.
  app.post("/api/croc/start", async (req, res) => {
    if (game.phase !== "idle" && game.phase !== "over") return res.status(409).json({ error: "Đang có ván, dừng ván trước đã." });
    if (!on) await setOn(true);
    start(String(req.body?.mode ?? "survival"));
    res.json(publicState());
  });
  app.post("/api/croc/stop", (_req, res) => {
    stop();
    res.json(publicState());
  });
  // Folding the overlay to one side while waiting (or once a game is over) ({ folded: true | false }).
  app.post("/api/croc/fold", (req, res) => {
    if (!on) return res.status(409).json({ error: "Game đang tắt" });
    if (game.phase !== "idle" && game.phase !== "joining" && game.phase !== "over") return res.status(409).json({ error: "Đang chơi thì không thu gọn được" });
    folded = req.body?.folded === true;
    send({ type: folded ? "folded" : "unfolded" });
    res.json(publicState());
  });
  // Face to face: picking someone from the list ({ id }), picking at random, and starting the game.
  app.post("/api/croc/choose", (req, res) => {
    const result = choose(String(req.body?.id ?? ""));
    if (result.error) return res.status(409).json(result);
    res.json(publicState());
  });
  app.post("/api/croc/choose-random", (_req, res) => {
    if (game.phase !== "joining" || !versus()) return res.status(409).json({ error: "Chưa mở đăng ký đối kháng" });
    const waiting = game.queue.filter(entry => !playerOf(entry.id));
    // A fresh pick: whoever was picked goes back first.
    game.players = game.players.filter(player => player.idol);
    const picks = [];
    const pool = [...game.queue];
    while (picks.length < mode().players && pool.length) picks.push(...pool.splice(randomInt(pool.length), 1));
    if (picks.length < mode().players) return res.status(409).json({ error: `Mới có ${game.queue.length} người đăng ký` });
    for (const entry of picks) game.players.push(asPlayer(entry));
    send({ type: "chosen", playerId: picks[0].id, chosen: true, random: true, waiting: waiting.length });
    res.json(publicState());
  });
  // Another mode while joining ({ mode }).
  app.post("/api/croc/mode", (req, res) => {
    const result = changeMode(String(req.body?.mode ?? ""));
    if (result.error) return res.status(409).json(result);
    res.json(publicState());
  });
  app.post("/api/croc/begin", (_req, res) => {
    const result = begin();
    if (result.error) return res.status(409).json(result);
    res.json(publicState());
  });
  // Ennie's tooth, pressed for her on the control page when it is her turn against a viewer.
  app.post("/api/croc/idol", (req, res) => {
    const tooth = Math.round(Number(req.body?.tooth));
    if (!(tooth >= 1 && tooth <= CROC.teeth)) return res.status(400).json({ error: "Răng từ 1 đến 6" });
    if (game.mode !== "idol" || game.phase !== "turn" || game.current !== IDOL.id) return res.status(409).json({ error: "Chưa tới lượt Ennie" });
    if (game.picked.has(tooth)) return res.status(409).json({ error: `Răng ${tooth} đã được chọn` });
    press(playerOf(IDOL.id), tooth);
    res.json(publicState());
  });
  // The dangerous tooth, for Ennie on the control page only (asked for, never broadcast, so it can never reach the
  // overlay): in survival and 1-1, where she only runs the game. Against her, she must not know it.
  app.get("/api/croc/danger", (_req, res) => {
    if (game.mode === "idol") return res.status(403).json({ error: "Thách đấu Ennie thì không xem được" });
    const playing = game.phase === "turn" || game.phase === "pause";
    res.json({ tooth: playing ? game.danger : null, round: game.round });
  });
  // A tooth pressed on the control page for whoever's turn it is: a viewer who said it out loud, or whose comment
  // did not come through, as if they had typed it.
  app.post("/api/croc/press", (req, res) => {
    const tooth = Math.round(Number(req.body?.tooth));
    if (!(tooth >= 1 && tooth <= CROC.teeth)) return res.status(400).json({ error: "Răng từ 1 đến 6" });
    if (game.phase !== "turn" || !game.current) return res.status(409).json({ error: "Chưa tới lượt ai chọn" });
    if (game.picked.has(tooth)) return res.status(409).json({ error: `Răng ${tooth} đã được chọn` });
    press(playerOf(game.current), tooth);
    res.json(publicState());
  });
  // A pretend comment (the mock adapter): from a name typed on the control page, read like a real one.
  app.post("/api/croc/comment", (req, res) => {
    const nickname = String(req.body?.nickname ?? "").trim().slice(0, 40) || "Người thử";
    onComment({ id: `test-${nickname}`, nickname }, String(req.body?.text ?? ""), String(req.body?.msgId ?? ""));
    res.json(publicState());
  });

  // What a page that has just connected needs.
  const greet = socket => socket.emit("croc", { ...publicState(), event: null });

  // For tests: the dangerous tooth of the round under way, never sent anywhere.
  const secretDanger = () => game.danger;
  return { load, onComment, greet, start, stop, turnOff, isOn: () => on, state: publicState, secretDanger };
}
