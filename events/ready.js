const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType
} = require("discord.js");

function buildMusicPanel() {
  const embed = new EmbedBuilder()
    .setColor(0x7C3AED)
    .setTitle("🎧 AURA BEATS • MUSIC CONTROL")
    .setDescription("Use the buttons below to control music in this server's voice channel.\n\n**No track details are available yet.** Start a song with `/play`.")
    .addFields(
      { name: "▶️ Playback", value: "Play music with `/play`", inline: true },
      { name: "🎚️ Controls", value: "Pause, resume or stop", inline: true }
    )
    .setFooter({ text: "AURA BEATS • Music Panel" })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("aura:pause")
      .setLabel("Pause")
      .setEmoji("⏸️")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("aura:resume")
      .setLabel("Resume")
      .setEmoji("▶️")
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId("aura:stop")
      .setLabel("Stop")
      .setEmoji("⏹️")
      .setStyle(ButtonStyle.Danger)
  );

  return { embeds: [embed], components: [row] };
}

async function postOrUpdateMusicPanel(guild) {
  const channel = guild.channels.cache.find(
    item =>
      item.name?.toLowerCase() === "music" &&
      item.type === ChannelType.GuildText
  );

  if (!channel) {
    console.log(`No #music text channel found in ${guild.name}; skipping auto panel.`);
    return;
  }

  const payload = buildMusicPanel();

  try {
    const recentMessages = await channel.messages.fetch({ limit: 30 });
    const existingPanel = recentMessages.find(
      message =>
        message.author.id === guild.members.me?.id &&
        message.embeds.some(embed => embed.title === "🎧 AURA BEATS • MUSIC CONTROL")
    );

    const newPanel = await channel.send(payload);
    console.log(`Posted fresh music panel in #music (${guild.name}). Message ID: ${newPanel.id}`);

    if (existingPanel) {
      await existingPanel.delete().catch(error => {
        console.warn(`Could not remove old panel in ${guild.name}:`, error.message);
      });
    }
  } catch (error) {
    console.error(`Could not post music panel in ${guild.name}:`, error.message);
  }
}

module.exports = (client) => {
  client.once("ready", async () => {
    console.log("================================");
    console.log("          AURA BEATS");
    console.log("================================");
    console.log(`Logged in as: ${client.user.tag}`);
    console.log(`Bot ID: ${client.user.id}`);
    console.log(`Connected Servers: ${client.guilds.cache.size}`);
    console.log("Status: ONLINE");
    console.log("================================");

    client.user.setPresence({
      activities: [{ name: "Music | AURA BEATS", type: 2 }],
      status: "online"
    });

    // Register commands directly in each server for immediate visibility.
    const commandData = [...client.commands.values()].map(command => command.data.toJSON());

    for (const guild of client.guilds.cache.values()) {
      try {
        await client.application.commands.set(commandData, guild.id);
        console.log(`Slash commands synced to server: ${guild.name} (${guild.id})`);
      } catch (error) {
        console.error(`Could not sync slash commands to ${guild.name}:`, error.message);
      }

      await postOrUpdateMusicPanel(guild);
    }
  });
};
