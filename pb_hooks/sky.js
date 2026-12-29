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

function act() {
  try {
    log("acting...");
    const p = spot(), reply = ask(p);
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

function shape() {
  try {
    const p = spot(), text = form();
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

/* bass-maker: a ♪ rumor, two bars low in D minor pentatonic, leaving the high voice free to sing. No API call */
const LOW = ["D,,", "F,,", "G,,", "A,,", "C,", "D,"];
const CELLS = [[3, 1], [2, -1, 1], [1, 1, 2], [-1, 1, 2], [4], [1, -1, 1, 1], [3, -1]];  // eighths, each cell is four; minus is a rest
const WARM = [0, 10, 20, 345];                                                           // red, the prism's colour of bass

function riff() {
  let at = 0;
  const cell = () => pick(CELLS).map(d => {
    if (d < 0) return "z" + (d < -1 ? -d : "");
    const note = LOW[at] + (d > 1 ? d : "");
    at = Math.max(0, Math.min(LOW.length - 1, at + pick([-2, -1, 0, 1, 1, 2])));
    return note;
  }).join(" ");
  const a = (at = 0, cell()), b = cell(), c = (at = 0, a), d = cell();   // the hook comes back, the answer changes
  return `♪ |: ${a} ${b} | ${c} ${d} :|`;
}

function tune() {
  try {
    const p = spot(), text = riff();
    const r = new Record($app.findCollectionByNameOrId("gossips"));
    r.set("text", text);
    r.set("hue", pick(WARM));
    r.set("source", "agent");
    r.set("x", +p.lng);
    r.set("y", +p.lat);
    $app.save(r);
    log("tuned: " + text);
  } catch (e) { log("tune fell: " + e); }
}

module.exports = { act, shape, tune };