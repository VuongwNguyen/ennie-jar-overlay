// Where the countdown to Santa's next round (surprise.html) goes on live.html: along the jar's wall on the golden
// present's side of the stage, level with the present; above it (or under it, at the top of the stage) when the
// present reaches that wall itself. Null when the present or its countdown is hidden.
window.placeSurprise = (layers, stage) => {
  const w = 48, h = 250, gap = 12;
  const of = id => layers.find(layer => layer.id === id);
  const jar = of("jar"), present = of("catch");
  if (!jar || !present || present.visible === false || present.countdown === false) return null;
  const side = present.x + present.w / 2 > stage.w / 2 ? "right" : "left";
  const x = side === "right" ? (jar.wallRight ?? jar.x + jar.w) - w : jar.wallLeft ?? jar.x;
  let y = present.y + (present.h - h) / 2;
  if (present.x < x + w + gap && present.x + present.w > x - gap) {
    y = present.y - gap - h;
    if (y < 0) y = present.y + present.h + gap;
  }
  return { id: "surprise", x: Math.round(x), y: Math.round(Math.max(0, Math.min(stage.h - h, y))), w, h, side };
};
