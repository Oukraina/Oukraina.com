// pb_hooks/swallow.js: the swallow's whole errand.
// Needs a secret named ANTHROPIC_API_KEY in the environment (fly secrets set ...).

const SOURCE = "agent"

// два зарезервовані місця в небі: ранковий і вечірній вогник
const SPOTS = {
  morning: { x: 0.5, y: -0.25 },
  evening: { x: -0.5, y: -0.25 },
}
const JITTER_R = 0.06
const MODEL = "claude-haiku-5-5"

const SYSTEM = `ти — ластівка .Oukraina в точці geo: 50.5, 30.5. які чутки в небі протягом 12 годин, до 135 символів`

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
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1500,
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `*.O (${part})`,
        },
      ],
    }),
    timeout: 60,
  })
  log("api answered " + res.statusCode + " after " + (Date.now() - started) + " ms")
  if (res.statusCode !== 200) {
    fail("api said " + res.statusCode + " " + JSON.stringify(res.json || res.raw).slice(0, 300))
    return ""
  }
  if (!res.json || !Array.isArray(res.json.content)) {
    fail("non-JSON response from API: " + String(res.raw).slice(0, 300))
    return ""
  }
  const blocks = res.json.content.filter((b) => b.type === "text")
  if (!blocks.length) {
    fail("no text block in the answer")
    return ""
  }
  return String(blocks[blocks.length - 1].text || "")
}

function jitteredSpot(spot) {
  const angle = Math.random() * Math.PI * 2
  const dist = Math.sqrt(Math.random()) * JITTER_R
  return {
    x: Number((spot.x + Math.cos(angle) * dist).toFixed(4)),
    y: Number((spot.y + Math.sin(angle) * dist).toFixed(4)),
  }
}

module.exports = {
  run: (part) => {
    try {
      log("start, part = " + part)

      const raw = ask(part)
      const body = raw.replace(/\s+/g, " ").replace(/^["«“]|["»”]$/g, "").trim()
      if (!body) return fail("empty text from model")

      const col = $app.findCollectionByNameOrId("gossips")
      const pos = jitteredSpot(SPOTS[part])
      const prefix = part === "morning" ? "☼ " : "☾ "
      const fullText = Array.from(prefix + body).slice(0, 140).join("")
      const hue = Math.floor(Math.random() * 361)

      const r = new Record(col)
      r.set("text", fullText)
      r.set("hue", hue)
      r.set("source", SOURCE)
      r.set("x", pos.x)
      r.set("y", pos.y)
      $app.save(r)
      log("saved " + r.id + " at (" + pos.x + ", " + pos.y + ") hue=" + hue + ": " + r.getString("text"))
      log("done")
    } catch (e) {
      fail("fell: " + e)
    }
  },
}
