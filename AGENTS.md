<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Bot verification and deposits use native public server routes, require an exact Bearer BOT_API_KEY header, and normalize username/ign plus numeric amounts before calling database functions; no Edge Function gateway is involved.
- Discord linking runs in POST /api/discord/link (src/lib/discord-link.server.ts); the bonus is paid via the `link_discord` DB function so it pays once per player and per Discord account.
- Live bets are written only by the server (`recordLiveBet` server function); the table has no public access; the sidebar reads it via the `getLiveBets` server function.
- Balances shown in the UI come from the database, never from localStorage alone.
- Bot deposits use the privileged client and atomic credit_deposit RPC after authorization; only numeric precision, not a business cap, constrains deposit amounts.
- Withdrawals identify the player only by a server-issued session token (hashed in player_sessions, created when GET /api/verify succeeds); never trust an IGN sent from the browser for money-moving actions.
