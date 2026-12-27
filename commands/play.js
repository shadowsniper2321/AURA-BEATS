const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("Play music")
    .addStringOption(option =>
      option
        .setName("query")
        .setDescription("Song name or supported music URL")
        .setRequired(true)
    ),

  async execute(interaction) {
    await interaction.reply({
      content: "Music search is being prepared. Lavalink playback will be added next.",
      ephemeral: true
    });
  }
};
