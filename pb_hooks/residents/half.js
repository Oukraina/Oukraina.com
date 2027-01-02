/* resident: half-drawings, one town every half hour */
const { TOWNS, log, pick, post, rn } = require(`${__hooks}/lib.js`);

/* the half-drawing: the left side of a picture, threaded dot to dot, and a pencil where the rest could go.
   Whoever finds it decides what it was */
const HALVES = [
  /* heart */ (t) => { const a = Math.PI + t * Math.PI; return [Math.pow(Math.sin(a), 3), (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; },
  /* round: a sun, a face, a ball */ (t) => { const a = Math.PI / 2 + t * Math.PI; return [Math.cos(a), Math.sin(a)]; },
  /* wing: a butterfly, a leaf */ (t) => { const a = t * 2 * Math.PI; return [-Math.abs(Math.sin(a)) * (t < .5 ? 1 : .7), Math.cos(a / 2)]; },
  /* peak: a tree, a house, a rocket */ (t) => t < .5 ? [-2 * t, 1 - 2 * t] : [-1 + .8 * (2 * t - 1), -(2 * t - 1)]
];

function half(town) {
  try {
    const draw = pick(HALVES), hue = rn(360), n = 11, side = Math.random() * 2 * Math.PI;
    const lat = town[0] + Math.sin(side) * .045, lng = town[1] + Math.cos(side) * .07;
    const put = (x, y, sign, links) => post({ lat: lat + y * .018, lng: lng + x * .028 }, sign, hue, links);
    let last = null;
    for (let i = 0; i < n; i++) { const [x, y] = draw(i / (n - 1)); last = put(x, y, "○", last ? [last.id] : null); }
    put(.18, 0, "✏️", null);
  } catch (e) { log("half fell: " + e); }
}

/* all 25 towns in turn, twice a day */
const next = () => half(TOWNS[Math.floor(Date.now() / 18e5) % TOWNS.length]);

module.exports = { half, next };
