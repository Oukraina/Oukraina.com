/* the sky's agents, each by its own clock. The troupe travels, residents stay, keepers tidy */
cronAdd("visit", "*/30 * * * *", () => require(`${__hooks}/troupe.js`).visit());

cronAdd("shape", "7 * * * *", () => require(`${__hooks}/residents/shape.js`).shape());
cronAdd("cat", "23 * * * *", () => require(`${__hooks}/residents/cat.js`).round());
cronAdd("half", "15,45 * * * *", () => require(`${__hooks}/residents/half.js`).next());

/* three ways out of every centre, topped up as they fade */
cronAdd("link", "*/10 * * * *", () => require(`${__hooks}/keepers.js`).link());
cronAdd("sweep", "13 * * * *", () => require(`${__hooks}/keepers.js`).sweep());
