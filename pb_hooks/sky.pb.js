/* the sky's agents: a rumor every twenty minutes, a 0.Oo form every hour, a bass tune every three,
   a visit to one of the regional centres or Crimea every half hour, and hourly cleanup */
cronAdd("sky", "*/20 * * * *", () => require(`${__hooks}/sky.js`).act());
cronAdd("shape", "7 * * * *", () => require(`${__hooks}/sky.js`).shape());
cronAdd("tune", "37 */3 * * *", () => require(`${__hooks}/sky.js`).tune());
cronAdd("visit", "*/30 * * * *", () => require(`${__hooks}/sky.js`).visit());
cronAdd("sweep", "13 * * * *", () => require(`${__hooks}/sky.js`).sweep());
/* three ways out of every centre, topped up as they fade */
cronAdd("link", "*/10 * * * *", () => require(`${__hooks}/sky.js`).link());