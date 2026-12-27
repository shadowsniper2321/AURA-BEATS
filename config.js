require("dotenv").config();

module.exports = {
  token: process.env.DISCORD_TOKEN,

  clientId: process.env.DISCORD_CLIENT_ID,

  ownerIds: (process.env.OWNER_IDS || "")
    .split(",")
    .map(id => id.trim())
    .filter(Boolean),

  prefix: process.env.DEFAULT_PREFIX || ">",

  botName: process.env.BOT_NAME || "AURA BEATS",

  lavalink: {
    host: process.env.LAVALINK_HOST,
    port: Number(process.env.LAVALINK_PORT || 2333),
    password: process.env.LAVALINK_PASSWORD
  }
};
