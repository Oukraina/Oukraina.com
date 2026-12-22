// pb_hooks/swallow.pb.js
// PocketBase cron runs in UTC. Kyiv in winter is UTC+2:
// 05:00 UTC = 07:00 Kyiv (morning), 19:00 UTC = 21:00 Kyiv (evening tale).
// In summer (UTC+3) shift both back by one hour: "0 4" and "0 18".
cronAdd("swallow-dawn", "0 5 * * *", () => {
  require(`${__hooks}/swallow.js`).run("morning")
})

cronAdd("swallow-dusk", "0 19 * * *", () => {
  require(`${__hooks}/swallow.js`).run("evening")
})
