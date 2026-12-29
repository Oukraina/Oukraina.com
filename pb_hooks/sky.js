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

module.exports = { act };