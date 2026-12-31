const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { getState, startEntry } = require("../core/music");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("skip")
    .setDescription("Skip the currently playing song"),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: "Use this command in a server.",
        flags: MessageFlags.Ephemeral
      });
    }

    const player = interaction.client.shoukaku?.players.get(interaction.guildId);
    const state = getState(interaction.guildId);

    if (!player || !state.current) {
      return interaction.reply({
        content: "❌ Nothing is playing right now.",
        flags: MessageFlags.Ephemeral
      });
    }

    const skippedTitle = state.current.info?.title || "the current song";
    const next = state.queue.shift();

    try {
      // Stop the current track. The queue is advanced here because the
      // music handler intentionally ignores end events caused by stopping.
      await player.stopTrack();
      state.current = null;

      if (next) {
        await startEntry(player, interaction.guildId, next);
        state.textChannelId = interaction.channelId;

        return interaction.reply({
          content: `⏭️ Skipped **${skippedTitle}**.\n▶️ **Now playing:** ${next.info?.title || "Unknown title"}`
        });
      }

      return interaction.reply({
        content: `⏭️ Skipped **${skippedTitle}**. The queue is now empty.`
      });
    } catch (error) {
      // Restore the queued entry if advancing failed.
      if (next) state.queue.unshift(next);
      console.error("AURA skip command error:", error);

      return interaction.reply({
        content: "❌ Couldn't skip the current song. Please try again.",
        flags: MessageFlags.Ephemeral
      });
    }
  }
};
