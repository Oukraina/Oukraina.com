/* resident: the cat, awake every hour */
const { TOWNS, log, post } = require(`${__hooks}/lib.js`);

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

/* every town's cat stirs */
const round = () => TOWNS.forEach(cat);

module.exports = { cat, round };
