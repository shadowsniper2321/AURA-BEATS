const { SlashCommandBuilder, MessageFlags } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leave")
    .setDescription("Make AURA BEATS leave the voice channel"),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: "This command can only be used in a server.",
        flags: MessageFlags.Ephemeral
      });
    }

    const shoukaku = interaction.client.shoukaku;
    const player = shoukaku?.players.get(interaction.guildId);

    if (!shoukaku || !player) {
      return interaction.reply({
        content: "I'm not connected to a voice channel right now.",
        flags: MessageFlags.Ephemeral
      });
    }

    try {
      // Stop the current track, then disconnect from the voice channel.
      await player.stopTrack().catch(() => {});
      await shoukaku.leaveVoiceChannel(interaction.guildId);

      return interaction.reply({
        content: "👋 I've left the voice channel."
      });
    } catch (error) {
      console.error("Leave command error:", error);
      return interaction.reply({
        content: "I couldn't leave the voice channel. Please try again.",
        flags: MessageFlags.Ephemeral
      }).catch(() => {});
    }
  }
};
