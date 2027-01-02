/* the sky: every few minutes, one local rumor (чутка) native to the place LAT, LNG point to. */
const LAT = 50.5, LNG = 30.5, KM = 10;   // each rumor comes from somewhere within KM of here
const MOODS = ["playful", "cozy", "weird", "sleepy", "witty", "dreamy", "cheeky"];
const SHAPES = [                     // how the rumor is told, so they don't all sound alike
  "a plain statement of fact", "a question to the neighbours", "a tiny overheard line of dialogue",
  "a small notice pinned on a door", "a first-person sighting", "a friendly tip to a passer-by",
  "an exclamation", "something an animal or object did, starting with its name",
  "a time of day, then what happens then",
];

/* a random spot in the circle, evenly spread */
function spot() {
  const d = KM * Math.sqrt(Math.random()), t = 2 * Math.PI * Math.random();
  return { lat: (LAT + d * Math.sin(t) / 111).toFixed(3),
           lng: (LNG + d * Math.cos(t) / (111 * Math.cos(LAT * Math.PI / 180))).toFixed(3) };
}

const pick = a => a[Math.floor(Math.random() * a.length)];

const prompt = p => `Write one ${pick(MOODS)} fictional micro-rumor (чутка) for a map pin at ${p.lat}, ${p.lng}, in Ukrainian. Invent a harmless, whimsical everyday detail. Shape it as ${pick(SHAPES)}. No alarms, no surnames, under 55 chars.`;

const log = m => {
  try { console.log("sky: " + m); } catch (e) {}
  try { $app.logger().info("sky: " + m); } catch (e) {}
};

function ask(p) {
  const key = $os.getenv("ANTHROPIC_API_KEY");
  if (!key) return log("no ANTHROPIC_API_KEY");
  const res = $http.send({
    url: $os.getenv("ANTHROPIC_URL") || "https://api.anthropic.com/v1/messages",
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
 body: JSON.stringify({
      model: $os.getenv("SKY_MODEL") || "claude-haiku-4-5-20251001",
      max_tokens: 100,
      system: "Output ONLY the final requested phrase in the target language. Never explain, translate, or think out loud.",
      thinking: { type: "disabled" },
      messages: [{ role: "user", content: prompt(p) }],
    }),
    timeout: 60,
  });
  if (res.statusCode !== 200) return log("api said " + res.statusCode + " " + res.raw);
  return res.json.content.filter(c => c.type === "text").map(c => c.text).join("");
}

function act(at) {
  try {
    log("acting...");
    const p = at || spot(), reply = ask(p);
    if (!reply) return;
    const text = reply.trim().replace(/^["«„]+|["»“]+$/g, "").replace(/\s+/g, " ");
    /* too long means this turn stays quiet */
    if (!text || Array.from(text).length > 64 || /https?:|www\./i.test(text)) {
      return log("dropped (" + Array.from(text).length + "): " + text);
    }

    const r = new Record($app.findCollectionByNameOrId("gossips"));
    r.set("text", text);
    r.set("hue", Math.floor(Math.random() * 360));
    r.set("source", "agent");
    r.set("x", +p.lng);             // the star hangs where its rumor is from
    r.set("y", +p.lat);
    $app.save(r);
    log("saved: " + text);
  } catch (e) { log("fell: " + e); }
}

/* shape-maker: a star with no words, written in 0.Oo, from the same circle. No API call */
const HUES = [45, 198, 272, 155, 332, 22, 215];
const rn = n => Math.floor(Math.random() * n);

/* 0.Oo: every byte as four symbols (no TextEncoder in hooks) */
const enc = w => {
  const u = encodeURIComponent(w);
  let o = "";
  for (let i = 0; i < u.length; i++) {
    let b = u.charCodeAt(i);
    if (u[i] === "%") { b = parseInt(u.substr(i + 1, 2), 16); i += 2; }
    o += [6, 4, 2, 0].map(s => "0.Oo"[(b >> s) & 3]).join("");
  }
  return o;
};

/* a polygon, rings, arcs, or a run of symbols that may hide a word */
const form = () => {
  const k = rn(4);
  if (k === 3) return Math.random() < .5 ? enc(pick(["hum", "echo", "слухай"]))
    : Array.from({ length: 4 * (2 + rn(4)) }, () => "0.Oo"[rn(4)]).join("");
  return `0.Oo:${["poly", "ring", "arc"][k]}:${k === 0 ? 3 + rn(5) : 2 + rn(4)}:${(.07 + Math.random() * .13).toFixed(2)}`;
};

function shape(at) {
  try {
    const p = at || spot(), text = form();
    const r = new Record($app.findCollectionByNameOrId("gossips"));
    r.set("text", text);
    r.set("hue", pick(HUES));
    r.set("source", "agent");
    r.set("x", +p.lng);
    r.set("y", +p.lat);
    $app.save(r);
    log("shaped: " + text);
  } catch (e) { log("shape fell: " + e); }
}

/* mood-maker: two ♪ gossips that belong together, a low bass line and the pads over it, four bars. No API call.
   Each mood: tempo, four chords, their roots, bass bars in eighths (r is the root, o the octave) */
/* a mood is its bass rhythms and a colour; key and chords are drawn anew every time */
const GROOVES = {
  cosmos: { bars: ["r2 z2 o2 z2", "r3 o r4", "z2 r2 z2 o2", "r r o r r r o2", "r6 f2"], hue: 265 },
  think:  { bars: ["r6 r2", "r4 z2 r2", "r8", "r4 f4", "z2 r4 o2"], hue: 210 },
  latin:  { bars: ["r3 r3 r2", "z3 r3 r2", "r3 f3 o2", "r z r2 z f o2", "z3 f z2 r2"], hue: 20 },
  dance:  { bars: ["r2 z2 r2 z2", "r3 r r4", "z r z r z o z r", "r2 o r z r f2", "r3 r3 o2"], hue: 45 }
};
/* chords as steps above the tonic: a capital is a major chord, m a minor one */
const WAYS = ["0m 8 3 10", "0m 10 8 7", "0m 5m 8 7", "0m 3 10 5m", "3 0m 8 10", "0m 0m 8 10", "0m 5 0m 10", "0m 1 0m 10", "8 10 0m 0m", "0m 7m 8 5m"];
const ABC = ["C", "^C", "D", "_E", "E", "F", "^F", "G", "_A", "A", "_B", "B"];
/* a midi number written the ABC way */
const spell = m => m >= 72 ? ABC[m % 12].toLowerCase() : ABC[m % 12] + (m < 48 ? ",," : m < 60 ? "," : "");

function post(p, text, hue, links) {
  const r = new Record($app.findCollectionByNameOrId("gossips"));
  r.set("text", text);
  r.set("hue", hue);
  r.set("source", "agent");
  r.set("x", +(+p.lng).toFixed(3));   // three decimals: no floating tails like .572000000000003
  r.set("y", +(+p.lat).toFixed(3));
  if (links) r.set("links", links);
  $app.save(r);
  log("tuned: " + text);
  return r;
}

function tune(at) {
  try {
    const p = at || spot(), m = GROOVES[pick(Object.keys(GROOVES))], key = rn(12);
    const way = pick(WAYS).split(" ").map(c => ({ pc: (key + parseInt(c, 10)) % 12, minor: c.endsWith("m") }));
    /* one rhythm for three bars, sometimes another to turn the phrase */
    const main = pick(m.bars), turn = pick(m.bars);
    const line = way.map((c, i) => (i === 3 ? turn : main).split(" ").map(t => {
      if (t[0] === "z") return t;
      const low = 36 + c.pc;
      return spell(low + (t[0] === "o" ? 12 : t[0] === "f" ? 7 : 0)) + t.slice(1);
    }).join(""));
    const bass = post(p, `♪ |:${line.join("|")}:|`, m.hue);
    const chords = way.map(c => { const r = 55 + (c.pc + 5) % 12; return "[" + [0, c.minor ? 3 : 4, 7].map(i => spell(r + i)).join("") + "]8"; });
    post({ lng: +p.lng + .004, lat: +p.lat + .003 }, `♪ |:${chords.join("|")}:|`, m.hue, [bass.id]);
  } catch (e) { log("tune fell: " + e); }
}

/* the travelling troupe: one town of the vertep's circle every half hour, so all 25 are visited
   twice within a star's 21 hours. No API call. The list matches TOWNS in index.html */
const TOWNS = [[49.23,28.47],[50.75,25.33],[48.46,35.05],[48.00,37.80],[50.25,28.66],[48.62,22.29],[47.84,35.14],[48.92,24.71],[50.45,30.52],
  [48.51,32.26],[48.57,39.31],[49.84,24.03],[46.98,32.00],[46.48,30.73],[49.59,34.55],[50.62,26.25],[50.91,34.80],[49.55,25.59],[49.99,36.23],
  [46.64,32.62],[49.42,26.99],[49.44,32.06],[48.29,25.94],[51.49,31.29],[44.95,34.10]];

/* a two-bar carol of our own in D minor pentatonic, ending on a long note */
const HIGH = ["A", "c", "d", "f", "g", "a"];
function carol() {
  let at = 2;
  const note = len => { const n = HIGH[at] + len; at = Math.max(0, Math.min(HIGH.length - 1, at + pick([-2, -1, 1, 1, 2]))); return n; };
  const cell = () => pick([[2, 1, 1], [1, 1, 2], [2, 2], [1, 1, 1, 1]]).map(d => note(d > 1 ? d : "")).join(" ");
  const a = cell();
  return `♪ |: ${a} ${cell()} | ${a} ${note(4)} :|`;
}

function visit() {
  try {
    const seen = $app.store().get("town"), turn = typeof seen === "number" ? seen + 1 : Math.floor(Date.now() / 18e5);
    $app.store().set("town", turn);
    const [lat, lng] = TOWNS[turn % TOWNS.length];
    const near = () => ({ lat: (lat + (Math.random() - .5) * .08).toFixed(3), lng: (lng + (Math.random() - .5) * .12).toFixed(3) });
    tune(near());
    post(near(), carol(), pick([200, 222, 272]));
    shape(near());
    paint(near());
    sketch([lat, lng]);
    half([lat, lng]);
    cat([lat, lng]);
    act(near());   // the rumor last: it waits on the API
  } catch (e) { log("visit fell: " + e); }
}

/* cross-links: every centre keeps at least three ↗ stars leading elsewhere. Each run only tops up what is missing.
   NAMES follow the order of TOWNS. One decimal in the address gives a wide view on arrival */
const NAMES = ["Вінниця","Луцьк","Дніпро","Донецьк","Житомир","Ужгород","Запоріжжя","Івано-Франківськ","Київ","Кропивницький","Луганськ","Львів",
  "Миколаїв","Одеса","Полтава","Рівне","Суми","Тернопіль","Харків","Херсон","Хмельницький","Черкаси","Чернівці","Чернігів","Сімферополь"];
const door = i => `@${TOWNS[i][0].toFixed(1)},${TOWNS[i][1].toFixed(1)} ${NAMES[i]}`;

function link() {
  try {
    /* a star lives 21 hours: one older than 20 no longer counts, so its heir comes before it fades */
    const since = new Date(Date.now() - 20 * 36e5).toISOString().replace("T", " ");
    TOWNS.forEach(([lat, lng], i) => {
      const have = $app.findRecordsByFilter("gossips",
        "source = 'agent' && text ~ '@%' && created >= {:since} && x >= {:w} && x <= {:e} && y >= {:s} && y <= {:n}", "", 20, 0,
        { since, w: lng - .1, e: lng + .1, s: lat - .1, n: lat + .1 });
      const to = new Set(have.map(r => r.getString("text")));
      /* always the next one in the circle, so every centre can be reached; the rest by chance */
      let next = (i + 1) % TOWNS.length;
      while (to.size < 3) {
        if (next !== i && !to.has(door(next))) {
          const a = to.size * 2.1 + i;           // three sides of the centre, not on top of each other
          post({ lat: lat + Math.sin(a) * .025, lng: lng + Math.cos(a) * .045 }, door(next), pick([45, 155, 198, 272]));
          to.add(door(next));
        }
        next = rn(TOWNS.length);
      }
    });
  } catch (e) { log("link fell: " + e); }
}

/* self-cleaning: purge all gossips older than @yesterday (24h) for speed and pure ephemerality */
function sweep() {
  try {
    const old = $app.findRecordsByFilter("gossips", "created < @yesterday", "-created", 1000, 0);
    for (const r of old) $app.delete(r);
    if (old.length) log("swept: " + old.length);
  } catch (e) { log("sweep fell: " + e); }
}

/* the sower: a few single signs strewn wide around a town, by the season and the hour. No threads, no API call */
const SEASONS = [["⛄", "❄️", "🎄", "🧣", "🍊"], ["🌷", "🐝", "🌱", "🐦", "🌸"], ["🌻", "🍉", "🦋", "🍒", "⛵"], ["🍁", "🍄", "🌰", "🍎", "☔"]];
const HOURS = { morning: ["🌅", "🐓", "☕"], day: ["🌞", "🎈", "🪁"], evening: ["🌇", "🔥", "🎻"], night: ["🌝", "🦉", "✨"] };

function paint(at) {
  try {
    const p = at || spot(), now = new Date(Date.now() + 2 * 36e5), h = now.getUTCHours();
    const season = SEASONS[Math.floor(((now.getUTCMonth() + 1) % 12) / 3)];
    const hour = HOURS[h < 5 || h >= 22 ? "night" : h < 11 ? "morning" : h < 17 ? "day" : "evening"];
    /* one sign tells the time, two tell the season */
    const first = rn(season.length), signs = [pick(hour), season[first], season[(first + 1 + rn(season.length - 1)) % season.length]];
    signs.forEach((sign, i) => {
      const a = i * 2.1 + Math.random(), r = .5 + Math.random() * .5;
      post({ lat: +p.lat + Math.sin(a) * r * .045, lng: +p.lng + Math.cos(a) * r * .075 }, sign, rn(360));
    });
  } catch (e) { log("paint fell: " + e); }
}

/* the constellation: out past the town's lights, a figure of small signs threaded one to the next */
const BRUSHES = [["✦", "✧", "⋆", "·"], ["❀", "✿", "❁", "✾"], ["❄", "❅", "❆", "∘"], ["☼", "☽", "✺", "°"], ["◇", "◈", "○", "•"]];
/* each figure gives the i-th of n points, about -1..1 both ways */
const FIGURES = {
  seed:  (i, n) => { const r = Math.sqrt((i + 1) / n), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a)]; },
  shell: (i, n) => { const a = i / n * 4 * Math.PI, r = .15 + .85 * i / n; return [r * Math.cos(a), r * Math.sin(a)]; },
  wave:  (i, n) => [2 * i / (n - 1) - 1, .5 * Math.sin(i / (n - 1) * 4 * Math.PI)],
  heart: (i, n) => { const t = i / n * 2 * Math.PI; return [Math.pow(Math.sin(t), 3), (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; },
  bloom: (i, n) => { const a = i / n * 2 * Math.PI, r = .35 + .65 * Math.abs(Math.cos(a * 2.5)); return [r * Math.cos(a), r * Math.sin(a)]; }
};

function sketch(town) {
  try {
    const draw = FIGURES[pick(Object.keys(FIGURES))], brush = pick(BRUSHES), n = 8, start = rn(360), side = Math.random() * 2 * Math.PI;
    const lat = town[0] + Math.sin(side) * .08, lng = town[1] + Math.cos(side) * .12;
    let last = null;
    for (let i = 0; i < n; i++) {
      const [x, y] = draw(i, n);
      last = post({ lat: lat + y * .018, lng: lng + x * .028 }, brush[i % brush.length], (start + i * 28) % 360, last ? [last.id] : null);
    }
  } catch (e) { log("sketch fell: " + e); }
}

/* the half-drawing: the left side of a picture, threaded dot to dot, and a pencil where the rest could go.
   Whoever finds it decides what it was */
const HALVES = [
  /* heart */ (t) => { const a = Math.PI + t * Math.PI; return [Math.pow(Math.sin(a), 3), (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; },
  /* round: a sun, a face, a ball */ (t) => { const a = Math.PI / 2 + t * Math.PI; return [Math.cos(a), Math.sin(a)]; },
  /* wing: a butterfly, a leaf */ (t) => { const a = t * 2 * Math.PI; return [-Math.abs(Math.sin(a)) * (t < .5 ? 1 : .7), Math.cos(a / 2)]; },
  /* peak: a tree, a house, a rocket */ (t) => t < .5 ? [-2 * t, 1 - 2 * t] : [-1 + .8 * (2 * t - 1), -(2 * t - 1)]
];

function half(town) {
  try {
    const draw = pick(HALVES), hue = rn(360), n = 11, side = Math.random() * 2 * Math.PI;
    const lat = town[0] + Math.sin(side) * .045, lng = town[1] + Math.cos(side) * .07;
    const put = (x, y, sign, links) => post({ lat: lat + y * .018, lng: lng + x * .028 }, sign, hue, links);
    let last = null;
    for (let i = 0; i < n; i++) { const [x, y] = draw(i / (n - 1)); last = put(x, y, "○", last ? [last.id] : null); }
    put(.18, 0, "✏️", null);
  } catch (e) { log("half fell: " + e); }
}

/* the cat: one to a town. On every visit it gets up and curls again where the sky is warmest:
   people warm it most, fresh words more than old; painted signs do not warm it at all */
const CAT = "🐈";
function cat(town) {
  try {
    const [lat, lng] = town, since = new Date(Date.now() - 21 * 36e5).toISOString().replace("T", " ");
    const near = $app.findRecordsByFilter("gossips", "created >= {:since} && x >= {:w} && x <= {:e} && y >= {:s} && y <= {:n}", "-created", 300, 0,
      { since, w: lng - .15, e: lng + .15, s: lat - .1, n: lat + .1 });
    const warm = [];
    near.forEach(r => {
      const text = r.getString("text"), human = r.getString("source") !== "agent";
      if (text === CAT) { if (!human) $app.delete(r); return; }   // only its own old self gets up
      if (!human && [...text].length <= 2) return;
      const age = (Date.now() - Date.parse(r.getString("created").replace(" ", "T"))) / (21 * 36e5);
      warm.push({ x: r.getFloat("x"), y: r.getFloat("y"), w: (human ? 5 : 1) * Math.max(.1, 1 - age) });
    });
    let best = null, heat = 0;
    warm.forEach(a => { const h = warm.reduce((v, b) => v + (Math.hypot(a.x - b.x, a.y - b.y) < .012 ? b.w : 0), 0); if (h > heat) { heat = h; best = a; } });
    /* an empty sky: it sleeps by the centre */
    post(best ? { lat: best.y - .003, lng: best.x + .004 } : { lat, lng }, CAT, 30);
  } catch (e) { log("cat fell: " + e); }
}

module.exports = { act, shape, tune, visit, link, sweep, paint, sketch, half, cat };