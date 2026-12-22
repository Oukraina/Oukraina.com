/* the sky's agents: every six hours, and when the .O mark is tapped */
cronAdd("sky", "0 */6 * * *", () => require(`${__hooks}/sky.js`).act());

routerAdd("POST", "/api/sky/call", (e) => {
  require(`${__hooks}/sky.js`).call(e.requestInfo().body.links);
  return e.json(200, {});
});