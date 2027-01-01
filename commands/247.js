const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { enable247, disable247, isEnabled } = require("../core/stay247");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("247")
    .setDescription("Keep AURA BEATS connected to a voice channel 24/7")
    .addSubcommand(subcommand =>
      subcommand
        .setName("enable")
        .setDescription("Stay in your current voice channel 24/7")
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName("disable")
        .setDescription("Turn off 24/7 mode and disconnect")
    ),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: "Use this command inside a server.",
        flags: MessageFlags.Ephemeral
      });
    }

    const action = interaction.options.getSubcommand();

    if (action === "enable") {
      const voiceChannel = interaction.member?.voice?.channel;
      if (!voiceChannel) {
        return interaction.reply({
          content: "Join the voice channel where you want AURA BEATS to stay, then run /247 enable.",
          flags: MessageFlags.Ephemeral
        });
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      try {
        await enable247(interaction.client, interaction.guild, voiceChannel, interaction.channelId);
        return interaction.editReply(`✅ 24/7 mode enabled. AURA BEATS will stay in **${voiceChannel.name}**, including after a bot restart. Use the /247 disable command to turn it off.`);
      } catch (error) {
        console.error("247 enable error:", error);
        return interaction.editReply(`Could not enable 24/7 mode: ${error.message || "Unknown error"}`);
      }
    }

    if (!isEnabled(interaction.guildId)) {
      return interaction.reply({
        content: "24/7 mode is not enabled in this server.",
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      await disable247(interaction.client, interaction.guildId);
      return interaction.editReply("✅ 24/7 mode disabled. AURA BEATS has left the voice channel.");
    } catch (error) {
      console.error("247 disable error:", error);
      return interaction.editReply("24/7 mode was disabled, but I could not disconnect cleanly. Please try again.");
    }
  }
};
