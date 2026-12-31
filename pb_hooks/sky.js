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

const prompt = p => `Write one ${pick(MOODS)} fictional micro-rumor (чутка) for a map pin at ${p.lat}, ${p.lng}, in that place's local language. Invent a harmless, whimsical everyday detail. Shape it as ${pick(SHAPES)}. Never open with "Кажуть" or any "they say" phrase. No alarms, no surnames, under 55 chars.`;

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
const GROOVES = {
  cosmos: { q: 118, chords: ["[DFA]", "[_B,DF]", "[F,A,C]", "[CEG]"], roots: ["D,,", "_B,,", "F,,", "C,"], bars: ["r2 z2 o2 z2", "r3 o r4"], hue: 265 },
  think:  { q: 74, chords: ["[DFAc]", "[G,_B,DF]", "[_B,DFA]", "[A,^CEG]"], roots: ["D,,", "G,,", "_B,,", "A,,"], bars: ["r6 r2", "r4 z2 r2"], hue: 210 },
  latin:  { q: 98, chords: ["[DFA]", "[CEG]", "[_B,DF]", "[A,^CE]"], roots: ["D,,", "C,", "_B,,", "A,,"], bars: ["r3 r3 r2", "z3 r3 r2"], hue: 20 },
  dance:  { q: 88, chords: ["[FAc]", "[DFA]", "[_B,DF]", "[CEG]"], roots: ["F,,", "D,,", "_B,,", "C,"], bars: ["r2 z2 r2 z2", "r3 r r4"], hue: 45 }
};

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
    const p = at || spot(), m = GROOVES[pick(Object.keys(GROOVES))], shape = pick(m.bars);
    const bar = root => shape.replace(/[ro]/g, c => c === "r" ? root : root.replace(",", ""));
    const bass = post(p, `♪ Q:${m.q}|:${m.roots.map(r => bar(r).replace(/ /g, "")).join("|")}:|`, m.hue);
    post({ lng: +p.lng + .004, lat: +p.lat + .003 }, `♪ Q:${m.q}|:${m.chords.map(c => c + "8").join("|")}:|`, m.hue, [bass.id]);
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

module.exports = { act, shape, tune, visit, link, sweep };