/* the sky's agents: a 0.Oo form every hour, a visit (with a groove, carol, shape, and rumor)
   to one of the regional centres or Crimea every half hour, and hourly cleanup */
cronAdd("shape", "7 * * * *", () => require(`${__hooks}/sky.js`).shape());
cronAdd("visit", "*/30 * * * *", () => require(`${__hooks}/sky.js`).visit());
cronAdd("sweep", "13 * * * *", () => require(`${__hooks}/sky.js`).sweep());
/* three ways out of every centre, topped up as they fade */
cronAdd("link", "*/10 * * * *", () => require(`${__hooks}/sky.js`).link());