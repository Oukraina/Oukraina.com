// pb_hooks/swallow.js: the swallow's whole errand.
// Needs a secret named ANTHROPIC_API_KEY in the environment (fly secrets set ...).

const SOURCE = "agent"

// два зарезервовані місця в небі: ранковий і вечірній вогник
const SPOTS = {
  morning: { x: 0.5, y: -0.25 },
  evening: { x: -0.5, y: -0.25 },
}
const MODEL = "claude-haiku-5-5"

const SYSTEM = `переглянь що там у світі для .Oukraina, відповідай лише JSON: [{"text":"","hue":"0-360"}].`


// console.log -> fly logs, $app.logger() -> PocketBase dashboard
function log(msg) {
  try { console.log("swallow: " + msg) } catch (e) {}
  try { $app.logger().info("swallow: " + msg) } catch (e) {}
}

function fail(msg) {
  try { console.log("swallow ERROR: " + msg) } catch (e) {}
  try { $app.logger().error("swallow: " + msg) } catch (e) {}
}


function ask(part) {
  const key = $os.getenv("ANTHROPIC_API_KEY")
  log("asking " + MODEL + " (" + part + "), key " + (key ? "present, length " + key.length : "MISSING"))
  const started = Date.now()
  const res = $http.send({
    url: "https://api.anthropic.com/v1/messages",
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": $os.getenv("ANTHROPIC_API_KEY"),
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 3000,
      system: SYSTEM,
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 1 }],
      messages: [
        {
          role: "user",
          content: "*.O",
        },
      ],
    }),
    timeout: 120,
  })
  log("api answered " + res.statusCode + " after " + (Date.now() - started) + " ms")
  if (res.statusCode !== 200) {
    fail("api said " + res.statusCode + " " + JSON.stringify(res.json || res.raw).slice(0, 300))
    return []
  }
  log("stop_reason " + res.json.stop_reason + ", usage " + JSON.stringify(res.json.usage))
  log("blocks " + res.json.content.map((b) => b.type).join(", "))
  res.json.content.forEach((b, i) => {
    if (b.type === "text") log("text[" + i + "] " + String(b.text).slice(0, 300))
    if (b.type === "web_search_tool_result") log("search[" + i + "] " + JSON.stringify(b.content).slice(0, 200))
  })
  const blocks = res.json.content.filter((b) => b.type === "text")
  if (!blocks.length) {
    fail("no text block in the answer")
    return []
  }
  const last = blocks[blocks.length - 1].text
  const m = last.match(/\[[\s\S]*\]/)
  if (!m) {
    fail("no JSON in the answer, it said: " + last.slice(0, 300))
    return []
  }
  try {
    return JSON.parse(m[0])
  } catch (e) {
    fail("could not read its own answer: " + m[0].slice(0, 300))
    return []
  }
}

function clamp(n, lo, hi) {
  n = Number(n)
  if (isNaN(n)) n = (lo + hi) / 2
  return Math.min(hi, Math.max(lo, n))
}

module.exports = {
  run: (part) => {
    try {
      log("start, part = " + part)
      const items = ask(part).slice(0, 1)
      log("items " + JSON.stringify(items).slice(0, 300))
      const col = $app.findCollectionByNameOrId("gossips")

      items.forEach((g) => {
        if (!g || !g.text) return fail("item without text: " + JSON.stringify(g))
        const spot = SPOTS[part]
        const r = new Record(col)
        // мітка для GUI: знак перед текстом, ранок ☼ або вечір ☾
        r.set("text", (part === "morning" ? "☼ " : "☾ ") + String(g.text).trim())
        r.set("hue", clamp(g.hue, 0, 360))
        r.set("source", SOURCE)
        r.set("x", spot.x)
        r.set("y", spot.y)
        $app.save(r)
        log("saved " + r.id + ": " + r.getString("text"))
      })
      log("done")
    } catch (e) {
      fail("fell: " + e)
    }
  },
}