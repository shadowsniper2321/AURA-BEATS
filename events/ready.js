module.exports = (client) => {
  client.once("ready", () => {
    console.log("================================");
    console.log("          AURA BEATS");
    console.log("================================");
    console.log(`Logged in as: ${client.user.tag}`);
    console.log(`Bot ID: ${client.user.id}`);
    console.log(`Connected Servers: ${client.guilds.cache.size}`);
    console.log("Status: ONLINE");
    console.log("================================");

    client.user.setPresence({
      activities: [
        {
          name: "Music | AURA BEATS",
          type: 2
        }
      ],
      status: "online"
    });
  });
};
