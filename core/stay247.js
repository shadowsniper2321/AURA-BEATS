const fs = require("node:fs");
const path = require("node:path");
const { getState, attachPlayer } = require("./music");

const dataDir = path.join(__dirname, "..", "data");
const dataFile = path.join(dataDir, "stay247.json");
let settings = {};
const restoring = new Set();

function loadSettings() {
  try {
    settings = JSON.parse(fs.readFileSync(dataFile, "utf8"));
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) settings = {};
  } catch (error) {
    if (error.code !== "ENOENT") console.error("Could not read 24/7 settings:", error);
    settings = {};
  }
}

function saveSettings() {
  fs.mkdirSync(dataDir, { recursive: true });
  const tempFile = dataFile + ".tmp";
  fs.writeFileSync(tempFile, JSON.stringify(settings, null, 2));
  fs.renameSync(tempFile, dataFile);
}

loadSettings();

async function enable247(client, guild, voiceChannel, textChannelId) {
  const shoukaku = client.shoukaku;
  if (!shoukaku) throw new Error("Lavalink is not initialized.");

  let player = shoukaku.players.get(guild.id);
  if (player && player.connection?.channelId !== voiceChannel.id) {
    await shoukaku.leaveVoiceChannel(guild.id);
    player = null;
  }

  if (!player) {
    player = await shoukaku.joinVoiceChannel({
      guildId: guild.id,
      channelId: voiceChannel.id,
      shardId: guild.shardId,
      deaf: true
    });
  }

  settings[guild.id] = {
    channelId: voiceChannel.id,
    textChannelId: textChannelId || null
  };
  saveSettings();

  const state = getState(guild.id);
  state.textChannelId = textChannelId || state.textChannelId;
  attachPlayer(player, guild.id, client);
  return player;
}

async function disable247(client, guildId) {
  delete settings[guildId];
  saveSettings();

  const player = client.shoukaku?.players.get(guildId);
  if (player) await client.shoukaku.leaveVoiceChannel(guildId);
}

async function restoreGuild(client, guildId) {
  if (restoring.has(guildId)) return;
  const setting = settings[guildId];
  if (!setting) return;

  restoring.add(guildId);
  try {
    const guild = client.guilds.cache.get(guildId);
    if (!guild) return;

    const channel = await guild.channels.fetch(setting.channelId).catch(() => null);
    if (!channel || !channel.isVoiceBased()) {
      console.warn(`AURA 24/7: saved voice channel unavailable in ${guild.name}; keeping the setting for later.`);
      return;
    }

    let player = client.shoukaku?.players.get(guildId);
    if (player && player.connection?.channelId === channel.id) {
      attachPlayer(player, guildId, client);
      return;
    }

    if (player) await client.shoukaku.leaveVoiceChannel(guildId);
    player = await client.shoukaku.joinVoiceChannel({
      guildId,
      channelId: channel.id,
      shardId: guild.shardId,
      deaf: true
    });

    const state = getState(guildId);
    state.textChannelId = setting.textChannelId || null;
    attachPlayer(player, guildId, client);
    console.log(`AURA 24/7 restored in ${guild.name} / ${channel.name}`);
  } catch (error) {
    console.error(`AURA 24/7 restore failed for guild ${guildId}:`, error.message || error);
  } finally {
    restoring.delete(guildId);
  }
}

async function restoreAll(client) {
  for (const guildId of Object.keys(settings)) {
    await restoreGuild(client, guildId);
  }
}

function init247(client) {
  client.once("ready", () => restoreAll(client));
  client.shoukaku?.on("ready", () => restoreAll(client));
}

function isEnabled(guildId) {
  return Boolean(settings[guildId]);
}

module.exports = { init247, enable247, disable247, isEnabled };
