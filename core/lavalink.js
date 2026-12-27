const { Shoukaku, Connectors } = require("shoukaku");
const config = require("../config");

function createLavalink(client) {
  if (!config.lavalink.host || !config.lavalink.password) {
    throw new Error("Lavalink host or password is missing.");
  }

  const nodes = [
    {
      name: "AURA-LAVALINK",
      url: `${config.lavalink.host}:${config.lavalink.port}`,
      auth: config.lavalink.password,
      secure: false
    }
  ];

  const shoukaku = new Shoukaku(
    new Connectors.DiscordJS(client),
    nodes
  );

  shoukaku.on("ready", name => {
    console.log(`Lavalink node ready: ${name}`);
  });

  shoukaku.on("error", (name, error) => {
    console.error(`Lavalink error (${name}):`, error);
  });

  return shoukaku;
}

module.exports = { createLavalink };
