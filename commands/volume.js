const { SlashCommandBuilder, MessageFlags } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("volume")
    .setDescription("Set music playback volume")
    .addIntegerOption(option =>
      option
        .setName("level")
        .setDescription("Volume level from 1 to 100")
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true)
    ),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: "This command can only be used in a server.",
        flags: MessageFlags.Ephemeral
      });
    }

    const player = interaction.client.shoukaku?.players.get(interaction.guildId);

    if (!player) {
      return interaction.reply({
        content: "No active music player. Play a song first.",
        flags: MessageFlags.Ephemeral
      });
    }

    const level = interaction.options.getInteger("level", true);

    try {
      await player.setGlobalVolume(level);
      return interaction.reply({
        content: `🔊 Volume set to **${level}%**.`
      });
    } catch (error) {
      console.error("Volume command error:", error);
      return interaction.reply({
        content: "Could not change the volume. Please try again.",
        flags: MessageFlags.Ephemeral
      }).catch(() => {});
    }
  }
};
