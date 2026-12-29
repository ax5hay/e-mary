"use strict";

const data = JSON.parse(document.getElementById("atlas").textContent);
const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const TAU = Math.PI * 2;
const STEP_MS = 850;
const PAUSE_MS = 420;
const START = 0;

/** Every star, with its place inside a circle of radius 1 around the start. */
const stars = data.stars.map(([state, x, y, from, by, broken, stuck]) => ({
  state, x: x / 10000, y: y / 10000, from, by, broken, stuck: stuck === 1, ways: [],
}));
for (const [from, to, by] of data.edges) stars[from].ways.push({ to, by });
const wrong = (star) => star.broken.length > 0 || star.stuck;

/** The walk so far, and the moves waiting to be replayed. Each step is { to, by }. */
let walk = [];
let ahead = [];
let playing = false;
let glide = null;
let hovered = -1;
let hinted = -1;
let view = { zoom: 1, x: 0, y: 0 };

const here = () => (walk.length === 0 ? START : walk[walk.length - 1].to);
const plural = (n, noun) => `${n} ${noun}${n === 1 ? "" : "s"}`;

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** The shortest way from the start to a star. */
function wayTo(star) {
  const way = [];
  for (let at = star; at !== START; at = stars[at].from) way.push({ to: at, by: stars[at].by });
  return way.reverse();
}

/** What each dial shows in a state, which is one number with a digit for every dial. */
function readDials(state) {
  let rest = state;
  return data.dials.map((dial) => {
    const value = rest % dial.values.length;
    rest = Math.floor(rest / dial.values.length);
    return value;
  });
}

function troubleOf(star) {
  if (star.broken.length > 0) {
    const names = star.broken.map((rule) => data.rules[rule].name).join(" and ");
    return `This state breaks ${names}.`;
  }
  return star.stuck ? "The flow is stuck here, because nothing else can happen." : "";
}

/** What goes wrong in a move from one star to another that was not wrong already. */
function warningOf(from, to) {
  if (to.broken.some((rule) => !from.broken.includes(rule))) return "breaks a rule";
  return to.stuck ? "gets stuck" : "";
}

/* The story */

function tellStory() {
  document.title = `${data.name} in the observatory`;
  $("name").textContent = data.name;
  $("say").textContent = data.say;
  document.body.classList.toggle("haunted", data.omens.length > 0);
  $("verdict").textContent =
    data.omens.length > 0 ? "Something is hiding here" : data.complete ? "Every rule holds" : "The map is not finished";
  for (const omen of data.omens) {
    const way = wayTo(omen.star);
    const rule = omen.rule < 0 ? null : data.rules[omen.rule];
    const button = make("button", "omen");
    button.append(
      make("span", "name", rule ? rule.name : "the flow gets stuck"),
      make("span", "say", `${rule && rule.say ? `${rule.say} ` : ""}It takes ${plural(way.length, "move")} to get there.`),
    );
    button.addEventListener("click", () => travel(omen.star));
    button.dataset.star = omen.star;
    $("omens").append(button);
  }
  if (data.complete && data.idle.length > 0) {
    const names = data.idle.map((by) => data.moves[by].name).join(", ");
    $("idle").textContent = `Some moves can never happen, which may mean the mirror is mistaken: ${names}.`;
  }
  for (const dial of data.dials) {
    const row = make("div", "dial");
    const values = make("dd");
    values.append(...dial.values.map((value) => make("span", "", value)));
    row.append(make("dt", "", dial.name), values);
    $("dials").append(row);
  }
  $("sky").setAttribute(
    "aria-label",
    `A star map with ${plural(stars.length, "state")}. The panel lists where you are and every move you can make.`,
  );
}

function tellPlace() {
  const star = stars[here()];
  readDials(star.state).forEach((value, dial) => {
    const spans = $("dials").children[dial].lastChild.children;
    for (let i = 0; i < spans.length; i++) spans[i].className = i === value ? "on" : "";
  });
  $("warning").textContent = troubleOf(star);

  const focusInside = $("moves").contains(document.activeElement);
  $("moves").replaceChildren(
    ...star.ways.map((way) => {
      const move = data.moves[way.by];
      const button = make("button", "move");
      const name = make("span", "name", move.name);
      const warning = warningOf(star, stars[way.to]);
      if (warning) name.append(" ", make("span", "warn", warning));
      button.append(name);
      if (move.say) button.append(make("span", "say", move.say));
      button.addEventListener("click", () => choose(way));
      button.addEventListener("pointerenter", () => { hinted = way.to; wake(); });
      button.addEventListener("pointerleave", () => { hinted = -1; wake(); });
      return button;
    }),
  );
  if (!data.complete) $("moves").append(make("p", "", "This map stopped at its limit, so some moves may be missing here."));
  else if (star.ways.length === 0) $("moves").append(make("p", "", "Nothing else can happen from here."));
  if (focusInside) ($("moves").querySelector("button") ?? $("back")).focus();

  for (const button of $("omens").children) {
    button.setAttribute("aria-pressed", String(Number(button.dataset.star) === here()));
  }
  $("restart").disabled = $("back").disabled = walk.length === 0;
  $("next").disabled = $("play").disabled = ahead.length === 0 && !playing;
  $("play").setAttribute("aria-label", playing ? "Pause" : "Play the path");
  $("play-shape").setAttribute("d", playing ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5l11 7-11 7z");
  $("count").textContent = ahead.length > 0
    ? `${walk.length} of ${walk.length + ahead.length} moves`
    : walk.length === 0 ? "at the start" : plural(walk.length, "move");
  const names = walk.map((step) => data.moves[step.by].name);
  history.replaceState(null, "", names.length > 0 ? `#${names.join(",")}` : location.pathname + location.search);
}

/* Walking */

function step(way) {
  const from = here();
  walk.push(way);
  hinted = -1;
  glide = calm.matches ? null : { from, to: way.to, since: performance.now() };
  tellPlace();
  wake();
}

function choose(way) {
  playing = false;
  ahead = ahead.length > 0 && ahead[0].by === way.by ? ahead.slice(1) : [];
  step(way);
}

function forward() {
  if (ahead.length > 0) step(ahead.shift());
}

function backward() {
  playing = false;
  glide = null;
  if (walk.length > 0) ahead.unshift(walk.pop());
  tellPlace();
  wake();
}

function restart() {
  playing = false;
  glide = null;
  ahead = [...walk, ...ahead];
  walk = [];
  tellPlace();
  wake();
}

let timer = 0;
function play(on) {
  playing = on;
  clearTimeout(timer);
  const tick = () => {
    if (!playing) return;
    forward();
    if (ahead.length === 0) {
      playing = false;
      tellPlace();
    } else {
      timer = setTimeout(tick, STEP_MS + PAUSE_MS);
    }
  };
  tick();
  tellPlace();
}

function travel(star) {
  walk = [];
  glide = null;
  ahead = wayTo(star);
  if (ahead.length > 0) play(true);
  else play(false);
}

/** Follows the moves named after the # in the address, so a path can be shared as a link. */
function followAddress() {
  let names = [];
  try {
    names = decodeURIComponent(location.hash.slice(1)).split(",").filter(Boolean);
  } catch {
    return false;
  }
  const way = [];
  let at = START;
  for (const name of names) {
    const found = stars[at].ways.find((option) => data.moves[option.by].name === name);
    if (!found) break;
    way.push(found);
    at = found.to;
  }
  walk = way;
  return way.length > 0;
}

/* The sky */

const sky = $("sky");
const pen = sky.getContext("2d");
let size = { width: 0, height: 0, ratio: 1, glass: 1 };
let awake = false;

const threads = new Path2D();
for (const [from, to] of data.edges) bend(threads, stars[from], stars[to], true);

/** Dust behind the glass, the same on every visit. */
const dust = Array.from({ length: 150 }, (_, i) => {
  const spin = i * 2.39996;
  const reach = Math.sqrt((i + 0.5) / 150) * 1.1;
  return { x: Math.cos(spin) * reach, y: Math.sin(spin) * reach, r: 0.4 + ((i * 37) % 10) / 14, a: 0.08 + ((i * 53) % 10) / 70 };
});

function lean(a, b) {
  return { x: (a.x + b.x) * 0.43, y: (a.y + b.y) * 0.43 };
}

function bend(path, a, b, lift) {
  const c = lean(a, b);
  if (lift) path.moveTo(a.x, a.y);
  path.quadraticCurveTo(c.x, c.y, b.x, b.y);
}

function pointOn(a, b, t) {
  const c = lean(a, b);
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

/** A soft light, painted once and stamped wherever it is needed. */
function lamp(red, green, blue) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const brush = canvas.getContext("2d");
  const light = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  light.addColorStop(0, `rgba(${red},${green},${blue},.85)`);
  light.addColorStop(0.25, `rgba(${red},${green},${blue},.32)`);
  light.addColorStop(1, `rgba(${red},${green},${blue},0)`);
  brush.fillStyle = light;
  brush.fillRect(0, 0, 128, 128);
  return canvas;
}
const lamps = { bone: lamp(248, 226, 214), blood: lamp(255, 59, 82), moon: lamp(160, 200, 240) };

function resize() {
  const box = sky.getBoundingClientRect();
  const ratio = Math.min(devicePixelRatio || 1, 2);
  size = { width: box.width, height: box.height, ratio, glass: Math.max(60, Math.min(box.width, box.height - 74) / 2 - (box.width < 600 ? 16 : 34)) };
  sky.width = Math.round(box.width * ratio);
  sky.height = Math.round(box.height * ratio);
  wake();
}

const scale = () => size.glass * 0.87 * view.zoom;
const centre = () => ({ x: size.width / 2 + view.x, y: (size.height - 50) / 2 + view.y });
const place = (p) => ({ x: centre().x + p.x * scale(), y: centre().y + p.y * scale() });
const dot = () => (stars.length <= 80 ? 4.4 : stars.length <= 400 ? 3 : 1.9) * Math.min(1.9, Math.sqrt(view.zoom));

function stamp(light, p, radius, strength) {
  pen.globalAlpha = strength;
  pen.drawImage(light, p.x - radius, p.y - radius, radius * 2, radius * 2);
  pen.globalAlpha = 1;
}

function disc(p, radius, ink) {
  pen.beginPath();
  pen.arc(p.x, p.y, radius, 0, TAU);
  pen.fillStyle = ink;
  pen.fill();
}

function ring(p, radius, ink, width) {
  pen.beginPath();
  pen.arc(p.x, p.y, radius, 0, TAU);
  pen.strokeStyle = ink;
  pen.lineWidth = width;
  pen.stroke();
}

/** Strokes a path given in star coordinates, keeping its line width in pixels. */
function trace(path, ink, width) {
  const c = centre();
  pen.save();
  pen.translate(c.x, c.y);
  pen.scale(scale(), scale());
  pen.strokeStyle = ink;
  pen.lineWidth = width / scale();
  pen.lineCap = "round";
  pen.stroke(path);
  pen.restore();
}

function paintGlass() {
  const haunted = data.omens.length > 0;
  const c = { x: size.width / 2, y: (size.height - 50) / 2 };
  const glass = pen.createRadialGradient(c.x, c.y, 0, c.x, c.y, size.glass);
  glass.addColorStop(0, haunted ? "#560e1a" : "#22344a");
  glass.addColorStop(0.72, haunted ? "#170a10" : "#0f1118");
  glass.addColorStop(1, "#0c0609");
  disc(c, size.glass, glass);
  const rim = pen.createLinearGradient(c.x - size.glass, c.y - size.glass, c.x + size.glass, c.y + size.glass);
  const metal = haunted ? "#c9384a" : "#b9c7d6";
  rim.addColorStop(0, "#f6e9dc");
  rim.addColorStop(0.35, metal);
  rim.addColorStop(0.7, "#3a1a22");
  rim.addColorStop(1, metal);
  ring(c, size.glass, rim, 2.2);
  pen.globalAlpha = 0.55;
  ring(c, size.glass + 8, rim, 0.8);
  pen.globalAlpha = 1;
  pen.beginPath();
  pen.arc(c.x, c.y, size.glass, 0, TAU);
  pen.clip();
}

function paint(now) {
  pen.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
  pen.clearRect(0, 0, size.width, size.height);
  pen.save();
  paintGlass();

  for (const mote of dust) {
    pen.globalAlpha = mote.a;
    disc({ x: size.width / 2 + mote.x * size.glass + view.x * 0.15, y: (size.height - 50) / 2 + mote.y * size.glass + view.y * 0.15 }, mote.r, "#f8ece2");
  }
  pen.globalAlpha = 1;
  const depth = data.depth;
  for (let i = 1; i <= depth && depth <= 60; i++) ring(centre(), (scale() * i) / depth, "rgba(246,233,220,.055)", 1);
  trace(threads, `rgba(233,201,196,${stars.length > 400 ? 0.1 : 0.21})`, 0.9);

  const at = stars[here()];
  const open = new Path2D();
  for (const way of at.ways) bend(open, at, stars[way.to], true);
  if (!glide) trace(open, "rgba(248,236,226,.6)", 1.3);
  if (hinted >= 0) {
    const hint = new Path2D();
    bend(hint, at, stars[hinted], true);
    trace(hint, "#f8ece2", 2.6);
  }

  const radius = dot();
  stars.forEach((star, i) => {
    const p = place(star);
    if (p.x < -40 || p.y < -40 || p.x > size.width + 40 || p.y > size.height + 40) return;
    const twinkle = calm.matches ? 0.9 : 0.72 + 0.28 * Math.sin(now / 1100 + i * 1.7);
    if (wrong(star)) {
      stamp(lamps.blood, p, radius * 6, 0.6 + 0.3 * twinkle);
      disc(p, radius * 1.15, "#ff5468");
    } else {
      if (stars.length <= 400) stamp(lamps.bone, p, radius * 3.4, 0.2 * twinkle);
      pen.globalAlpha = twinkle;
      disc(p, radius, "#f8ece2");
      pen.globalAlpha = 1;
    }
  });

  const omenAhead = wrong(at) || (ahead.length > 0 && wrong(stars[ahead[ahead.length - 1].to]));
  const ink = omenAhead ? "#ff6b7c" : "#f4dcc8";
  const light = omenAhead ? lamps.blood : data.omens.length > 0 ? lamps.bone : lamps.moon;
  const rest = new Path2D();
  let last = at;
  for (const way of ahead) { bend(rest, last, stars[way.to], true); last = stars[way.to]; }
  trace(rest, omenAhead ? "rgba(255,84,104,.34)" : "rgba(248,236,226,.2)", 2);

  let progress = 1;
  if (glide) {
    const t = Math.min(1, (now - glide.since) / STEP_MS);
    progress = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    if (t === 1) glide = null;
  }
  const done = new Path2D();
  let from = stars[START];
  walk.forEach((way, i) => {
    const to = stars[way.to];
    if (i === walk.length - 1 && progress < 1) {
      done.moveTo(from.x, from.y);
      for (let k = 1; k <= 24; k++) { const p = pointOn(from, to, (progress * k) / 24); done.lineTo(p.x, p.y); }
    } else bend(done, from, to, true);
    from = to;
  });
  trace(done, omenAhead ? "rgba(255,59,82,.26)" : "rgba(248,236,226,.16)", 9);
  trace(done, ink, 3);

  ring(place(stars[START]), radius + 6, "rgba(248,236,226,.75)", 1.2);
  const lastWay = walk[walk.length - 1];
  const before = walk.length > 1 ? stars[walk[walk.length - 2].to] : stars[START];
  const spot = place(lastWay && progress < 1 ? pointOn(before, at, progress) : at);
  const beat = calm.matches ? 0.5 : 0.5 + 0.5 * Math.sin(now / 520);
  stamp(light, spot, 34 + beat * 7, 0.95);
  disc(spot, radius + 2.2, "#fffaf6");
  if (progress === 1) ring(spot, radius + 9 + beat * 3, ink, 1.5);
  if (hovered >= 0) ring(place(stars[hovered]), radius + 7, "#f8ece2", 1.3);
  pen.restore();
}

function wake() {
  if (awake) return;
  awake = true;
  requestAnimationFrame(frame);
}

function frame(now) {
  awake = false;
  paint(now);
  if (!calm.matches && !document.hidden) wake();
}

/* Hands */

function starAt(x, y) {
  let best = -1;
  let nearest = 18;
  stars.forEach((star, i) => {
    const p = place(star);
    const far = Math.hypot(p.x - x, p.y - y);
    if (far < nearest) { nearest = far; best = i; }
  });
  return best;
}

function showTip(star, x, y) {
  const tip = $("tip");
  tip.classList.toggle("shown", star >= 0);
  if (star < 0) return;
  const lines = readDials(stars[star].state).map((value, dial) => `${data.dials[dial].name} = ${data.dials[dial].values[value]}`);
  const trouble = troubleOf(stars[star]);
  tip.textContent = [...lines, ...(trouble ? ["", trouble] : [])].join("\n");
  const left = Math.min(x + 18, size.width - tip.offsetWidth - 12);
  const top = Math.min(y + 18, size.height - tip.offsetHeight - 12);
  tip.style.transform = `translate(${Math.max(8, left)}px, ${Math.max(8, top)}px)`;
}

function zoomAt(x, y, factor) {
  const zoom = Math.min(12, Math.max(1, view.zoom * factor));
  const c = centre();
  const by = zoom / view.zoom;
  view = zoom === 1 ? { zoom, x: 0, y: 0 } : { zoom, x: view.x + (x - c.x) * (1 - by), y: view.y + (y - c.y) * (1 - by) };
  wake();
}

const fingers = new Map();
let dragged = 0;
sky.addEventListener("pointerdown", (event) => {
  sky.setPointerCapture(event.pointerId);
  fingers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
  if (fingers.size === 1) dragged = 0;
});
sky.addEventListener("pointermove", (event) => {
  const finger = fingers.get(event.pointerId);
  if (!finger) {
    hovered = starAt(event.offsetX, event.offsetY);
    sky.classList.toggle("over", hovered >= 0);
    showTip(hovered, event.offsetX, event.offsetY);
    wake();
    return;
  }
  const dx = event.offsetX - finger.x;
  const dy = event.offsetY - finger.y;
  if (fingers.size === 2) {
    const other = [...fingers].find(([id]) => id !== event.pointerId)[1];
    const was = Math.hypot(finger.x - other.x, finger.y - other.y);
    const is = Math.hypot(event.offsetX - other.x, event.offsetY - other.y);
    if (was > 0) zoomAt((event.offsetX + other.x) / 2, (event.offsetY + other.y) / 2, is / was);
    dragged = 99;
  } else {
    dragged += Math.hypot(dx, dy);
    if (dragged > 4 && view.zoom > 1) {
      sky.classList.add("dragging");
      view.x += dx;
      view.y += dy;
    }
  }
  finger.x = event.offsetX;
  finger.y = event.offsetY;
  wake();
});
function lift(event) {
  const held = fingers.delete(event.pointerId);
  sky.classList.remove("dragging");
  if (!held || event.type !== "pointerup" || dragged > 4 || fingers.size > 0) return;
  const star = starAt(event.offsetX, event.offsetY);
  if (star >= 0) travel(star);
}
sky.addEventListener("pointerup", lift);
sky.addEventListener("pointercancel", lift);
sky.addEventListener("pointerleave", () => { hovered = -1; showTip(-1); wake(); });
sky.addEventListener("wheel", (event) => {
  event.preventDefault();
  zoomAt(event.offsetX, event.offsetY, Math.exp(-event.deltaY * 0.0022));
}, { passive: false });
sky.addEventListener("dblclick", () => { view = { zoom: 1, x: 0, y: 0 }; wake(); });

$("restart").addEventListener("click", restart);
$("back").addEventListener("click", backward);
$("next").addEventListener("click", () => { playing = false; forward(); });
$("play").addEventListener("click", () => play(!playing));
addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === "ArrowRight") { playing = false; forward(); }
  else if (event.key === "ArrowLeft") backward();
  else if (event.key === "Home") restart();
  else if (event.key === " " && !(event.target instanceof HTMLButtonElement) && (ahead.length > 0 || playing)) play(!playing);
  else return;
  event.preventDefault();
});
addEventListener("hashchange", () => { playing = false; ahead = []; glide = null; if (!followAddress()) walk = []; tellPlace(); wake(); });
document.addEventListener("visibilitychange", wake);
calm.addEventListener("change", wake);
new ResizeObserver(resize).observe(sky);

tellStory();
const shared = followAddress();
if (!shared && data.omens.length > 0) ahead = wayTo(data.omens[0].star);
tellPlace();
resize();
if (!shared && ahead.length > 0 && !calm.matches) setTimeout(() => { if (walk.length === 0 && !playing) play(true); }, 1300);
