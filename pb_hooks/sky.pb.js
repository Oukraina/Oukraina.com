/* the sky's agents: a rumor every twenty minutes, a 0.Oo form every hour */
cronAdd("sky", "*/20 * * * *", () => require(`${__hooks}/sky.js`).act());
cronAdd("shape", "7 * * * *", () => require(`${__hooks}/sky.js`).shape());