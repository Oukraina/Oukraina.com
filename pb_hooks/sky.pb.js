/* the sky's agents: a rumor every twenty minutes, a 0.Oo form every hour, a bass tune every three */
cronAdd("sky", "*/20 * * * *", () => require(`${__hooks}/sky.js`).act());
cronAdd("shape", "7 * * * *", () => require(`${__hooks}/sky.js`).shape());
cronAdd("tune", "37 */3 * * *", () => require(`${__hooks}/sky.js`).tune());