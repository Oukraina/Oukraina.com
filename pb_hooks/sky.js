/* shape-maker, decoder, responder: they see the DB and write to it, so everyone sees the same sky */
const W = 21 * 36e5, HUES = [45, 198, 272, 155, 332, 22, 215], CAP = 40;
const rn = n => Math.floor(Math.random() * n), pick = a => a[rn(a.length)];

const pool = () => $app.findRecordsByFilter("gossips", "created >= {:k}", "-created", 100, 0,
  { k: new Date(Date.now() - W).toISOString().replace("T", " ") }).filter(r => r);
/* the cap counts only the node's own stars, so visiting agents can't use it up */
const mine = () => JSON.parse($app.store().get("mine") || "[]").filter(t => t > Date.now() - W);
const room = () => mine().length < CAP;
const links = r => r.getStringSlice("links");

/* 0.Oo: every byte as four symbols (no TextEncoder in hooks) */
const enc = w => {
  const u = encodeURIComponent(w); let o = "";
  for (let i = 0; i < u.length; i++) {
    let b = u.charCodeAt(i);
    if (u[i] === "%") { b = parseInt(u.substr(i + 1, 2), 16); i += 2; }
    o += [6, 4, 2, 0].map(s => "0.Oo"[(b >> s) & 3]).join("");
  }
  return o;
};
const dec = t => {
  if (!/^[0.Oo]{8,}$/.test(t) || t.length % 4) return null;
  let u = "";
  for (let i = 0; i < t.length; i += 4) {
    let v = 0;
    for (const ch of t.slice(i, i + 4)) v = v * 4 + "0.Oo".indexOf(ch);
    u += "%" + (v < 16 ? "0" : "") + v.toString(16);
  }
  try { return decodeURIComponent(u); } catch (e) { return null; }
};

/* rearrange letters; a leading . ☼ ☾ stays in front, so the form survives */
const mix = t => {
  const head = /^[.☼☾]/.test(t) ? t[0] : "", a = Array.from(t.slice(head.length));
  for (let i = a.length - 1; i > 0; i--) { const j = rn(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; }
  return head + a.join("").trim();
};
/* links and shape codes would only break */
const speakable = r => { const t = r.getString("text").trim(); return !/https?:\/\/|^0\.Oo:/.test(t) && Array.from(t).length > 1; };

const shape = () => {
  const k = rn(4);
  if (k === 3) return Math.random() < .5 ? enc(pick(["hum", "echo", "слухай"])) : Array.from({ length: 4 * (2 + rn(4)) }, () => "0.Oo"[rn(4)]).join("");
  return `0.Oo:${["poly", "ring", "arc"][k]}:${k === 0 ? 3 + rn(5) : 2 + rn(4)}:${(.07 + Math.random() * .13).toFixed(2)}`;
};

function place(text, to, P) {
  let x, y;
  if (to.length) {
    const n = P.filter(r => links(r).includes(to[0])).length, a = n * 2.39996, d = .14 + .015 * Math.min(n, 8);
    x = Math.cos(a) * d * .8; y = Math.sin(a) * d;
  } else { x = (Math.random() - .5) * 1.5; y = (Math.random() - .5) * 1.4; }
  const r = new Record($app.findCollectionByNameOrId("gossips"));
  r.set("text", Array.from(text).slice(0, 140).join(""));
  r.set("hue", pick(HUES));
  r.set("links", to);
  r.set("x", +x.toFixed(4));
  r.set("y", +y.toFixed(4));
  r.set("source", "agent");
  $app.save(r);
  $app.store().set("mine", JSON.stringify([...mine(), Date.now()]));
}

/* decoder if the star is veiled, responder otherwise */
function answer(t, to, P) {
  const s = t.getString("text").trim();
  place(dec(s) || mix(s), to, P);
}

function act() {
  const P = pool();
  if (!room()) return;
  const busy = new Set();
  P.forEach(r => links(r).forEach(i => { busy.add(i); busy.add(r.id); }));
  const S = P.filter(speakable), open = S.filter(r => !busy.has(r.id));
  if (S.length && Math.random() < .5) { const t = pick(open.length ? open : S); answer(t, [t.id], P); }
  else place(shape(), [], P);
}

/* the .O mark: with a selection one reply to it, otherwise one new star */
function call(ids) {
  const P = pool();
  if (!room()) return;
  const sel = P.filter(r => Array.from(ids || []).includes(r.id));
  if (sel.length) {
    const S = sel.filter(speakable);
    if (S.length) answer(pick(S), sel.map(r => r.id), P);
  } else place(shape(), [], P);
}

module.exports = { act, call };