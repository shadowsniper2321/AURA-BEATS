require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Collection
} = require("discord.js");

const config = require("./config");
const { createLavalink } = require("./core/lavalink");
const readyEvent = require("./events/ready");

if (!config.token) {
  throw new Error("DISCORD_TOKEN is missing from environment variables.");
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

client.commands = new Collection();

// Register bot ready event
readyEvent(client);

// Connect Lavalink
client.shoukaku = createLavalink(client);

// Login
client.login(config.token).catch(error => {
  console.error("Discord login failed:", error);
  process.exit(1);
});
