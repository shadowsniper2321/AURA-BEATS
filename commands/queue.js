const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { getState } = require("../core/music");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("queue")
    .setDescription("Show the current song and the music queue"),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({ content: "Use this command in a server.", flags: MessageFlags.Ephemeral });
    }

    const state = getState(interaction.guildId);
    const current = state.current?.info?.title || "Nothing is playing";
    const waiting = state.queue.slice(0, 10);
    const lines = waiting.map((entry, index) => `**${index + 1}.** ${entry.info?.title || "Unknown title"}`);

    return interaction.reply({
      content: `🎶 **AURA BEATS QUEUE**\n\n**Now playing:** ${current}\n\n**Up next:**\n${lines.length ? lines.join("\n") : "Queue is empty."}${state.queue.length > 10 ? `\n…and ${state.queue.length - 10} more song(s).` : ""}\n\n**Autoplay:** ${state.autoplay ? "On" : "Off"}`,
      flags: MessageFlags.Ephemeral
    });
  }
};
