export const DISCORD_CLIENT_ID = "1577699591866810458";
export const DISCORD_REDIRECT_URI = "https://id-preview--a1b826eb-ec65-4e56-a756-96af8971831b.lovable.app/auth/discord/callback";
export const DISCORD_OAUTH_URL = `https://discord.com/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(DISCORD_REDIRECT_URI)}&scope=${encodeURIComponent("identify guilds.join")}`;
export const DISCORD_LINK_BONUS = 2_500_000;
