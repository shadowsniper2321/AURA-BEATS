const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription("Stop music playback"),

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

    await player.stopTrack();

    return interaction.reply({
      content: "Music stopped."
    });
  }
};
