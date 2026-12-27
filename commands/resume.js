const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("resume")
    .setDescription("Resume music playback"),

  async execute(interaction) {
    const player = interaction.client.shoukaku.players.get(
      interaction.guildId
    );

    if (!player) {
      return interaction.reply({
        content: "No active music player found.",
        ephemeral: true
      });
    }

    await player.setPaused(false);

    return interaction.reply({
      content: "Music resumed."
    });
  }
};
