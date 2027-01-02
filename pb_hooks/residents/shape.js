/* resident: wordless 0.Oo stars */
const { log, pick, rn, spot } = require(`${__hooks}/lib.js`);

/* shape-maker: a star with no words, written in 0.Oo, from the same circle. No API call */
const HUES = [45, 198, 272, 155, 332, 22, 215];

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

module.exports = { shape };
