const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("musicpanel")
    .setDescription("Post the AURA BEATS music control panel"),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: "This command can only be used in a server.",
        flags: MessageFlags.Ephemeral
      });
    }

    const embed = new EmbedBuilder()
      .setColor(0x7C3AED)
      .setTitle("🎧 AURA BEATS • MUSIC CONTROL")
      .setDescription("Use the buttons below to control music in this server's voice channel.\n\n**No track details are available yet.** Start a song with `/play`.")
      .addFields(
        { name: "▶️ Playback", value: "Play music with `/play`", inline: true },
        { name: "🎚️ Controls", value: "Pause, resume or stop", inline: true }
      )
      .setFooter({ text: "AURA BEATS • Music Panel" })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("aura:pause")
        .setLabel("Pause")
        .setEmoji("⏸️")
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId("aura:resume")
        .setLabel("Resume")
        .setEmoji("▶️")
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId("aura:stop")
        .setLabel("Stop")
        .setEmoji("⏹️")
        .setStyle(ButtonStyle.Danger)
    );

    return interaction.reply({
      embeds: [embed],
      components: [row]
    });
  }
};
