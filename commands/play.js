const { SlashCommandBuilder, MessageFlags } = require("discord.js");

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

      // Shoukaku v4 node selection
      const node = shoukaku.options.nodeResolver(shoukaku.nodes);

      if (!node) {
        return interaction.editReply(
          "No connected Lavalink node found. Please try again later."
        );
      }

      // Search for the requested song
      const searchQuery = /^https?:\/\//i.test(query)
        ? query
        : `ytsearch:${query}`;

      const result = await node.rest.resolve(searchQuery);

      if (!result || result.loadType === "empty" || result.loadType === "error") {
        return interaction.editReply("No playable results found.");
      }

      // Support different Lavalink response formats
      const tracks =
        result.data?.tracks ||
        result.data ||
        result.tracks ||
        [];

      const track = Array.isArray(tracks)
        ? tracks[0]
        : tracks;

      if (!track?.encoded) {
        return interaction.editReply(
          "No playable track found. Try another song."
        );
      }

      // Get existing player
      let player = shoukaku.players.get(interaction.guildId);

      // Join or move to the user's voice channel
      if (
        player &&
        player.connection?.channelId !== voiceChannel.id
      ) {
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

      // Start playback
      await player.playTrack({
        track: {
          encoded: track.encoded
        }
      });

      const title = track.info?.title || "Unknown title";
      const author = track.info?.author || "Unknown artist";

      return interaction.editReply(
        `▶️ Now playing: **${title}** — ${author}`
      );

    } catch (error) {
      console.error("Play command error:", error);

      return interaction.editReply(
        `Playback failed: ${error.message || "Unknown error"}`
      ).catch(() => {});
    }
  }
};
