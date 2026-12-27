const {
  SlashCommandBuilder,
  MessageFlags,
  EmbedBuilder
} = require("discord.js");

function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "Live";
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("Play music")
    .addStringOption(option =>
      option
        .setName("query")
        .setDescription("Song name or music URL")
        .setRequired(true)
    ),

  async execute(interaction) {
    const query = interaction.options.getString("query", true).trim();
    const voiceChannel = interaction.member?.voice?.channel;

    if (!interaction.inGuild()) {
      return interaction.reply({
        content: "This command can only be used in a server.",
        flags: MessageFlags.Ephemeral
      });
    }

    if (!voiceChannel) {
      return interaction.reply({
        content: "Join a voice channel first, then use /play.",
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply();

    try {
      const shoukaku = interaction.client.shoukaku;

      if (!shoukaku) {
        return interaction.editReply("Lavalink is not initialized.");
      }

      const node = shoukaku.options.nodeResolver(shoukaku.nodes);

      if (!node) {
        return interaction.editReply(
          "No connected Lavalink node found. Please try again later."
        );
      }

      const searchQuery = /^https?:\/\//i.test(query)
        ? query
        : `ytsearch:${query}`;

      const result = await node.rest.resolve(searchQuery);

      if (!result || result.loadType === "empty" || result.loadType === "error") {
        return interaction.editReply("No playable results found.");
      }

      const tracks =
        result.data?.tracks ||
        result.data ||
        result.tracks ||
        [];

      const track = Array.isArray(tracks) ? tracks[0] : tracks;

      if (!track?.encoded) {
        return interaction.editReply(
          "No playable track found. Try another song."
        );
      }

      let player = shoukaku.players.get(interaction.guildId);

      if (player && player.connection?.channelId !== voiceChannel.id) {
        await shoukaku.leaveVoiceChannel(interaction.guildId);
        player = null;
      }

      if (!player) {
        player = await shoukaku.joinVoiceChannel({
          guildId: interaction.guildId,
          channelId: voiceChannel.id,
          shardId: interaction.guild.shardId,
          deaf: true
        });
      }

      await player.playTrack({
        track: {
          encoded: track.encoded
        }
      });

      const info = track.info || {};
      const title = info.title || "Unknown title";
      const author = info.author || "Unknown artist";
      const duration = formatDuration(info.length);
      const requester = interaction.user;

      const embed = new EmbedBuilder()
        .setColor(0x7C3AED)
        .setTitle(`🎶 Now playing ${title}`)
        .setDescription(`**Artist**\n${author}`)
        .addFields(
          { name: "Duration", value: duration, inline: true },
          { name: "Requested by", value: `<@${requester.id}>`, inline: true }
        )
        .setFooter({ text: "AURA BEATS • Music" })
        .setTimestamp();

      const artwork = info.artworkUrl || info.thumbnail;
      if (artwork) embed.setThumbnail(artwork);

      await interaction.editReply({ content: "▶️ Started playing your song! Now Playing card sent to the voice channel chat." });
      await voiceChannel.send({ embeds: [embed] });

    } catch (error) {
      console.error("Play command error:", error);

      return interaction.editReply(
        `Playback failed: ${error.message || "Unknown error"}`
      ).catch(() => {});
    }
  }
};
