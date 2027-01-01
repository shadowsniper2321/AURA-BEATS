const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { clearGuild } = require("../core/music");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription("Stop music and clear the queue"),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({ content: "Use this command in a server.", flags: MessageFlags.Ephemeral });
    }

    const player = interaction.client.shoukaku?.players.get(interaction.guildId);
    if (!player) {
      return interaction.reply({ content: "No active music player found.", flags: MessageFlags.Ephemeral });
    }

    clearGuild(interaction.guildId);
    try {
      await player.stopTrack();
      return interaction.reply({ content: "⏹️ Music stopped and the queue was cleared. Autoplay is off." });
    } catch (error) {
      console.error("AURA stop command error:", error);
      return interaction.reply({ content: "❌ Couldn't stop playback. Please try again.", flags: MessageFlags.Ephemeral });
    }
  }
};
