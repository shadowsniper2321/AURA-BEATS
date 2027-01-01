const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { getState, skipCurrent } = require("../core/music");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("skip")
    .setDescription("Skip the currently playing song"),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({ content: "Use this command in a server.", flags: MessageFlags.Ephemeral });
    }

    const player = interaction.client.shoukaku?.players.get(interaction.guildId);
    const state = getState(interaction.guildId);

    if (!player || !state.current) {
      return interaction.reply({ content: "❌ Nothing is playing right now.", flags: MessageFlags.Ephemeral });
    }

    try {
      const result = await skipCurrent(player, interaction.guildId, interaction.client);
      if (!result.ok) {
        return interaction.reply({
          content: result.reason === "busy" ? "⏳ The queue is already moving to the next song. Try again in a moment." : "❌ Nothing is playing right now.",
          flags: MessageFlags.Ephemeral
        });
      }

      return interaction.reply({
        content: result.next
          ? `⏭️ Skipped **${result.skipped.info?.title || "the current song"}**.\n▶️ **Now playing:** ${result.next.info?.title || "Unknown title"}`
          : `⏭️ Skipped **${result.skipped.info?.title || "the current song"}**. The queue is now empty.`
      });
    } catch (error) {
      console.error("AURA skip command error:", error);
      return interaction.reply({ content: "❌ Couldn't skip the current song. Please try again.", flags: MessageFlags.Ephemeral });
    }
  }
};
