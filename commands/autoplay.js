const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { getState } = require("../core/music");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("autoplay")
    .setDescription("Turn automatic music recommendations on or off")
    .addBooleanOption(option =>
      option.setName("enabled")
        .setDescription("True to enable autoplay, false to disable it")
        .setRequired(true)
    ),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({ content: "Use this command in a server.", flags: MessageFlags.Ephemeral });
    }

    const player = interaction.client.shoukaku?.players.get(interaction.guildId);
    if (!player) {
      return interaction.reply({ content: "Join a voice channel and play a song first.", flags: MessageFlags.Ephemeral });
    }

    const enabled = interaction.options.getBoolean("enabled", true);
    const state = getState(interaction.guildId);
    state.autoplay = enabled;
    state.textChannelId = interaction.channelId;

    return interaction.reply({
      content: enabled
        ? "🔁 Autoplay is **ON**. I'll try to play a similar song when the queue is empty."
        : "⏹️ Autoplay is **OFF**.",
      flags: MessageFlags.Ephemeral
    });
  }
};
