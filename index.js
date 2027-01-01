require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");

const {
  Client,
  GatewayIntentBits,
  Collection
} = require("discord.js");

const config = require("./config");
const { createLavalink } = require("./core/lavalink");
const { init247 } = require("./core/stay247");

const readyEvent = require("./events/ready");
const interactionCreateEvent = require("./events/interactionCreate");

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

// Load commands
const commandsPath = path.join(__dirname, "commands");

for (const file of fs.readdirSync(commandsPath).filter(file => file.endsWith(".js"))) {
  const command = require(path.join(commandsPath, file));

  if (!command.data || !command.execute) {
    console.warn(`Skipping invalid command file: ${file}`);
    continue;
  }

  client.commands.set(command.data.name, command);
  console.log(`Loaded command: ${command.data.name}`);
}

// Load events
readyEvent(client);
interactionCreateEvent(client);

// Connect Lavalink
client.shoukaku = createLavalink(client);

// Restore saved 24/7 voice connections after Discord and Lavalink are ready
init247(client);

// Login
client.login(config.token).catch(error => {
  console.error("Discord login failed:", error);
  process.exit(1);
});
