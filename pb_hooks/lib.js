/* what every agent shares: where, who, and how to leave a gossip */

/* the sky: every few minutes, one local rumor (чутка) native to the place LAT, LNG point to. */
const LAT = 50.5, LNG = 30.5, KM = 10;   // each rumor comes from somewhere within KM of here

/* a random spot in the circle, evenly spread */
function spot() {
  const d = KM * Math.sqrt(Math.random()), t = 2 * Math.PI * Math.random();
  return { lat: (LAT + d * Math.sin(t) / 111).toFixed(3),
           lng: (LNG + d * Math.cos(t) / (111 * Math.cos(LAT * Math.PI / 180))).toFixed(3) };
}

const pick = a => a[Math.floor(Math.random() * a.length)];

const log = m => {
  try { console.log("sky: " + m); } catch (e) {}
  try { $app.logger().info("sky: " + m); } catch (e) {}
};

const rn = n => Math.floor(Math.random() * n);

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

/* the travelling troupe: one town of the vertep's circle every half hour, so all 25 are visited
   twice within a star's 21 hours. No API call. The list matches TOWNS in index.html */
const TOWNS = [[49.23,28.47],[50.75,25.33],[48.46,35.05],[48.00,37.80],[50.25,28.66],[48.62,22.29],[47.84,35.14],[48.92,24.71],[50.45,30.52],
  [48.51,32.26],[48.57,39.31],[49.84,24.03],[46.98,32.00],[46.48,30.73],[49.59,34.55],[50.62,26.25],[50.91,34.80],[49.55,25.59],[49.99,36.23],
  [46.64,32.62],[49.42,26.99],[49.44,32.06],[48.29,25.94],[51.49,31.29],[44.95,34.10]];

/* cross-links: every centre keeps at least three ↗ stars leading elsewhere. Each run only tops up what is missing.
   NAMES follow the order of TOWNS. One decimal in the address gives a wide view on arrival */
const NAMES = ["Вінниця","Луцьк","Дніпро","Донецьк","Житомир","Ужгород","Запоріжжя","Івано-Франківськ","Київ","Кропивницький","Луганськ","Львів",
  "Миколаїв","Одеса","Полтава","Рівне","Суми","Тернопіль","Харків","Херсон","Хмельницький","Черкаси","Чернівці","Чернігів","Сімферополь"];

const door = i => `@${TOWNS[i][0].toFixed(1)},${TOWNS[i][1].toFixed(1)} ${NAMES[i]}`;

module.exports = { TOWNS, door, log, pick, post, rn, spot };
