const states = new Map();

function getState(guildId) {
  if (!states.has(guildId)) {
    states.set(guildId, {
      queue: [],
      current: null,
      autoplay: false,
      textChannelId: null,
      lastTrackInfo: null,
      lastEncoded: null,
      advancing: false,
      stopped: false
    });
  }
  return states.get(guildId);
}

async function startEntry(player, guildId, entry) {
  const state = getState(guildId);
  state.current = entry;
  state.lastTrackInfo = entry.info || {};
  state.lastEncoded = entry.encoded;
  state.stopped = false;

  try {
    await player.playTrack({ track: { encoded: entry.encoded } });
  } catch (error) {
    if (state.current === entry) state.current = null;
    throw error;
  }
}

async function sendStatus(client, state, message) {
  if (!state.textChannelId) return;
  const channel = await client.channels.fetch(state.textChannelId).catch(() => null);
  if (channel?.isTextBased()) await channel.send(message).catch(() => {});
}

async function getAutoplayEntry(client, previousInfo, previousEncoded) {
  const shoukaku = client.shoukaku;
  const node = shoukaku?.options?.nodeResolver?.(shoukaku.nodes);
  if (!node) return null;

  const searchText = [previousInfo?.author, previousInfo?.title].filter(Boolean).join(" ");
  if (!searchText) return null;

  const result = await node.rest.resolve(`ytsearch:${searchText}`);
  const tracks = result?.data?.tracks || result?.data || result?.tracks || [];
  const candidates = Array.isArray(tracks) ? tracks : [];
  const recommendation = candidates.find(track => track?.encoded && track.encoded !== previousEncoded);
  if (!recommendation) return null;

  return {
    encoded: recommendation.encoded,
    info: recommendation.info || {},
    requesterId: null
  };
}

async function advanceQueue(player, guildId, client) {
  const state = getState(guildId);
  if (state.advancing || state.stopped) return;
  state.advancing = true;

  try {
    const previousInfo = state.current?.info || state.lastTrackInfo || {};
    const previousEncoded = state.current?.encoded || state.lastEncoded;
    state.current = null;

    while (state.queue.length) {
      const next = state.queue.shift();
      try {
        await startEntry(player, guildId, next);
        await sendStatus(client, state, `▶️ **Now playing:** ${next.info?.title || "Unknown title"}`);
        return;
      } catch (error) {
        console.error("AURA failed to start queued track:", error);
        await sendStatus(client, state, `⚠️ Couldn't play **${next.info?.title || "a queued track"}**. Trying the next song.`);
      }
    }

    if (!state.autoplay) return;
    const recommendation = await getAutoplayEntry(client, previousInfo, previousEncoded);
    if (!recommendation) return;

    await startEntry(player, guildId, recommendation);
    await sendStatus(client, state, `🔁 **Autoplay:** ${recommendation.info?.title || "Playing a recommended song"}`);
  } catch (error) {
    console.error("AURA queue advance error:", error);
  } finally {
    state.advancing = false;
  }
}

function attachPlayer(player, guildId, client) {
  if (player.__auraQueueHandlerAttached) return;
  player.__auraQueueHandlerAttached = true;

  player.on("end", async event => {
    // Lavalink sends other reasons for stop/replace; only natural completion advances.
    if (event?.reason !== "finished") return;
    await advanceQueue(player, guildId, client);
  });

  player.on("exception", async event => {
    console.error("AURA track exception:", event);
    await advanceQueue(player, guildId, client);
  });

  player.on("stuck", async event => {
    console.warn("AURA track stuck:", event);
    await advanceQueue(player, guildId, client);
  });
}

async function skipCurrent(player, guildId, client) {
  const state = getState(guildId);
  if (!state.current) return { ok: false, reason: "empty" };
  if (state.advancing) return { ok: false, reason: "busy" };

  state.advancing = true;
  const skipped = state.current;
  state.current = null;

  try {
    await player.stopTrack();
    while (state.queue.length) {
      const next = state.queue.shift();
      try {
        await startEntry(player, guildId, next);
        await sendStatus(client, state, `▶️ **Now playing:** ${next.info?.title || "Unknown title"}`);
        return { ok: true, skipped, next };
      } catch (error) {
        console.error("AURA failed to start queued track after skip:", error);
      }
    }
    return { ok: true, skipped, next: null };
  } catch (error) {
    state.current = skipped;
    throw error;
  } finally {
    state.advancing = false;
  }
}

function clearGuild(guildId) {
  const state = getState(guildId);
  state.stopped = true;
  state.queue.length = 0;
  state.current = null;
  state.autoplay = false;
  state.lastTrackInfo = null;
  state.lastEncoded = null;
}

module.exports = { getState, attachPlayer, startEntry, advanceQueue, skipCurrent, clearGuild };
