/* keepers: they say nothing, only keep the sky in order */
const { TOWNS, door, log, pick, post, rn } = require(`${__hooks}/lib.js`);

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

module.exports = { link, sweep };
