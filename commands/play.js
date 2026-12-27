const { SlashCommandBuilder, MessageFlags } = require("discord.js");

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
      const node = shoukaku.getNode();

      if (!node) {
        return interaction.editReply("The music server is not connected. Please try again shortly.");
      }

      const result = await node.rest.resolve(
        /^https?:\\/\\//i.test(query) ? query : `ytsearch:${query}`
      );

      if (!result || result.loadType === "empty" || result.loadType === "error") {
        return interaction.editReply("No playable results found. Try another song.");
      }

      const track = result.loadType === "search"
        ? result.data?.[0]
        : result.loadType === "track"
          ? result.data
          : result.data?.tracks?.[0];

      if (!track?.encoded) {
        return interaction.editReply("I couldn't find a playable track for that search.");
      }

      let player = shoukaku.players.get(interaction.guildId);

      if (!player) {
        player = await shoukaku.joinVoiceChannel({
          guildId: interaction.guildId,
          channelId: voiceChannel.id,
          shardId: interaction.guild.shardId,
          deaf: true
        });
      } else if (player.connection?.channelId !== voiceChannel.id) {
        await shoukaku.leaveVoiceChannel(interaction.guildId);
        player = await shoukaku.joinVoiceChannel({
          guildId: interaction.guildId,
          channelId: voiceChannel.id,
          shardId: interaction.guild.shardId,
          deaf: true
        });
      }

      await player.playTrack({
        track: { encoded: track.encoded }
      });

      const title = track.info?.title || "Unknown title";
      const author = track.info?.author || "Unknown artist";

      return interaction.editReply(`▶️ Now playing: **${title}** — ${author}`);
    } catch (error) {
      console.error("Play command error:", error);
      return interaction.editReply(
        "I couldn't start playback. Check the Lavalink connection and try again."
      ).catch(() => {});
    }
  }
};
