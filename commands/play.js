const { SlashCommandBuilder, MessageFlags, EmbedBuilder } = require("discord.js");
const { getState, attachPlayer, startEntry } = require("../core/music");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("Play music or add songs to the queue")
    .addStringOption(option =>
      option.setName("query").setDescription("Song name or music URL").setRequired(true)
    ),

  async execute(interaction) {
    const query = interaction.options.getString("query", true).trim();
    const voiceChannel = interaction.member?.voice?.channel;

    if (!interaction.inGuild()) {
      return interaction.reply({ content: "This command can only be used in a server.", flags: MessageFlags.Ephemeral });
    }
    if (!voiceChannel) {
      return interaction.reply({ content: "Join a voice channel first, then use /play.", flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply();

    try {
      const shoukaku = interaction.client.shoukaku;
      if (!shoukaku) return interaction.editReply("Lavalink is not initialized.");

      const searchQuery = /^https?:\/\//i.test(query) ? query : `ytsearch:${query}`;
      const node = shoukaku.options.nodeResolver(shoukaku.nodes);
      if (!node) return interaction.editReply("No connected Lavalink node found. Please try again later.");

      const result = await node.rest.resolve(searchQuery);
      if (!result || result.loadType === "empty" || result.loadType === "error") {
        return interaction.editReply("No playable results found.");
      }

      const tracks = result.data?.tracks || result.data || result.tracks || [];
      const resolved = Array.isArray(tracks) ? tracks : tracks ? [tracks] : [];
      const playable = resolved.filter(track => track?.encoded);
      if (!playable.length) return interaction.editReply("No playable track found. Try another song.");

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

      const state = getState(interaction.guildId);
      state.textChannelId = interaction.channelId;
      attachPlayer(player, interaction.guildId, interaction.client);

      const entries = playable.map(track => ({
        encoded: track.encoded,
        info: track.info || {},
        requesterId: interaction.user.id
      }));

      let started = false;
      if (!state.current) {
        const first = entries.shift();
        await startEntry(player, interaction.guildId, first);
        started = true;
      }
      state.queue.push(...entries);

      const firstInfo = playable[0].info || {};
      const embed = new EmbedBuilder()
        .setColor(0x7C3AED)
        .setTitle(started ? `🎶 Now playing: ${firstInfo.title || "Music"}` : `➕ Added to queue: ${firstInfo.title || "Music"}`)
        .setDescription(firstInfo.author || "Unknown artist")
        .addFields(
          { name: "Tracks added", value: String(playable.length), inline: true },
          { name: "Waiting in queue", value: String(state.queue.length), inline: true },
          { name: "Requested by", value: `<@${interaction.user.id}>`, inline: true }
        )
        .setFooter({ text: "AURA BEATS • Music" })
        .setTimestamp();
      const artwork = firstInfo.artworkUrl || firstInfo.thumbnail;
      if (artwork) embed.setThumbnail(artwork);

      return interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error("Play command error:", error);
      return interaction.editReply(`Playback failed: ${error.message || "Unknown error"}`).catch(() => {});
    }
  }
};
