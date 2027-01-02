/* the travelling troupe: lives by the visit, one town every half hour */
const { TOWNS, log, pick, post, rn, spot } = require(`${__hooks}/lib.js`);
const { shape } = require(`${__hooks}/residents/shape.js`);

const MOODS = ["playful", "cozy", "weird", "sleepy", "witty", "dreamy", "cheeky"];

const SHAPES = [                     // how the rumor is told, so they don't all sound alike
  "a plain statement of fact", "a question to the neighbours", "a tiny overheard line of dialogue",
  "a small notice pinned on a door", "a first-person sighting", "a friendly tip to a passer-by",
  "an exclamation", "something an animal or object did, starting with its name",
  "a time of day, then what happens then",
];

const prompt = p => `Write one ${pick(MOODS)} fictional micro-rumor (чутка) for a map pin at ${p.lat}, ${p.lng}, in Ukrainian. Invent a harmless, whimsical everyday detail. Shape it as ${pick(SHAPES)}. No alarms, no surnames, under 55 chars.`;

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
    act(near());   // the rumor last: it waits on the API
  } catch (e) { log("visit fell: " + e); }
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

module.exports = { visit };
