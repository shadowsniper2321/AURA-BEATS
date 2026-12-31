const states = new Map();

function getState(guildId) {
  if (!states.has(guildId)) {
    states.set(guildId, { queue: [], current: null, autoplay: false, textChannelId: null, lastTrackInfo: null, lastEncoded: null });
  }
  return states.get(guildId);
}

async function startEntry(player, guildId, entry) {
  const state = getState(guildId);
  await player.playTrack({ track: { encoded: entry.encoded } });
  state.current = entry;
  state.lastTrackInfo = entry.info || {};
  state.lastEncoded = entry.encoded;
}

function attachPlayer(player, guildId, client) {
  if (player.__auraQueueHandlerAttached) return;
  player.__auraQueueHandlerAttached = true;

  player.on("end", async event => {
    const state = getState(guildId);
    if (event?.reason !== "finished") return;
    const previousInfo = state.current?.info || state.lastTrackInfo || {};
    const previousEncoded = state.current?.encoded || state.lastEncoded;
    state.current = null;

    try {
      const next = state.queue.shift();
      if (next) {
        await startEntry(player, guildId, next);
        const channel = state.textChannelId ? await client.channels.fetch(state.textChannelId).catch(() => null) : null;
        if (channel?.isTextBased()) await channel.send(`▶️ **Now playing:** ${next.info.title || "Unknown title"}`).catch(() => {});
        return;
      }

      if (!state.autoplay) return;
      const searchText = [previousInfo.author, previousInfo.title].filter(Boolean).join(" ");
      if (!searchText) return;

      const shoukaku = client.shoukaku;
      const node = shoukaku?.options.nodeResolver(shoukaku.nodes);
      if (!node) return;

      const result = await node.rest.resolve(`ytsearch:${searchText}`);
      const tracks = result?.data?.tracks || result?.data || result?.tracks || [];
      const candidates = Array.isArray(tracks) ? tracks : [];
      const recommendation = candidates.find(track => track?.encoded && track.encoded !== previousEncoded);
      if (!recommendation) return;

      const entry = { encoded: recommendation.encoded, info: recommendation.info || {}, requesterId: null };
      await startEntry(player, guildId, entry);
      const channel = state.textChannelId ? await client.channels.fetch(state.textChannelId).catch(() => null) : null;
      if (channel?.isTextBased()) await channel.send(`🔁 **Autoplay:** ${entry.info.title || "Playing a recommended song"}`).catch(() => {});
    } catch (error) {
      console.error("AURA queue/autoplay error:", error);
    }
  });
}

function clearGuild(guildId) {
  const state = getState(guildId);
  state.queue.length = 0;
  state.current = null;
  state.autoplay = false;
  state.lastTrackInfo = null;
  state.lastEncoded = null;
}

module.exports = { getState, attachPlayer, startEntry, clearGuild };
