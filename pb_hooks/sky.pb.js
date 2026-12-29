/* the sky's agents: every twenty minutes */
cronAdd("sky", "*/20 * * * *", () => require(`${__hooks}/sky.js`).act());