const { MessageFlags } = require("discord.js");

module.exports = (client) => {
  client.on("interactionCreate", async (interaction) => {
    if (interaction.isButton()) {
      if (!interaction.customId.startsWith("aura:")) return;

      if (!interaction.inGuild()) {
        return interaction.reply({
          content: "This control can only be used in a server.",
          flags: MessageFlags.Ephemeral
        });
      }

      const player = client.shoukaku?.players.get(interaction.guildId);

      if (!player) {
        return interaction.reply({
          content: "No active music player. Play a song first.",
          flags: MessageFlags.Ephemeral
        });
      }

      try {
        switch (interaction.customId) {
          case "aura:pause":
            await player.setPaused(true);
            return interaction.reply({ content: "⏸️ Playback paused.", flags: MessageFlags.Ephemeral });
          case "aura:resume":
            await player.setPaused(false);
            return interaction.reply({ content: "▶️ Playback resumed.", flags: MessageFlags.Ephemeral });
          case "aura:stop":
            await player.stopTrack();
            return interaction.reply({ content: "⏹️ Playback stopped.", flags: MessageFlags.Ephemeral });
          default:
            return interaction.reply({ content: "Unknown music control.", flags: MessageFlags.Ephemeral });
        }
      } catch (error) {
        console.error("Music panel button error:", error);
        return interaction.reply({
          content: "Could not apply that music control.",
          flags: MessageFlags.Ephemeral
        }).catch(() => {});
      }
    }

    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction);
    } catch (error) {
      console.error(`Command error (${interaction.commandName}):`, error);

      const payload = {
        content: "An error occurred while executing this command.",
        flags: MessageFlags.Ephemeral
      };

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(payload).catch(() => {});
      } else {
        await interaction.reply(payload).catch(() => {});
      }
    }
  });
};
