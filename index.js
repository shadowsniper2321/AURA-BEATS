require("dotenv").config();

const {
  Client,
  GatewayIntentBits
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

client.once("ready", () => {
  console.log("--------------------------------");
  console.log("       AURA BEATS ONLINE");
  console.log("--------------------------------");
  console.log(`Bot: ${client.user.tag}`);
  console.log(`Servers: ${client.guilds.cache.size}`);
});

client.login(process.env.DISCORD_TOKEN);
