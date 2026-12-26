# ExcelDraw MCP server

Lets an MCP client (Claude Code, Claude Desktop and others) work in ExcelDraw: manage
drawings, draw and edit elements, arrange, undo, present, switch theme and export.

It does not talk to the database. Commands run inside an ExcelDraw browser tab that you
pair with it, so they use your own session (signed in or guest) and the same access rules
as clicking in the app. No secret keys are needed.

## Set up

1. `pnpm install`, then start the app: `pnpm dev`
2. Register the server with your client. Claude Code:

   ```sh
   claude mcp add exceldraw -- node D:/work/excel-draw/mcp/server.mjs
   ```

   Claude Desktop and other clients:

   ```json
   { "mcpServers": { "exceldraw": { "command": "node", "args": ["D:/work/excel-draw/mcp/server.mjs"] } } }
   ```

3. Ask the client for `connection_info` and open the pairing link it returns.
   The tab shows "Controlled by MCP", with a button to disconnect.

The pairing lasts as long as the tab. Anyone with the link can pair a tab, so treat it
like a password. To change it, delete `~/.exceldraw-mcp-token`.

## Settings

| Variable | Default | Use |
| --- | --- | --- |
| `EXCELDRAW_APP_URL` | `http://localhost:5173` | Address of the app, for a deployed copy |
| `EXCELDRAW_MCP_PORT` | `7823` | Local port the tab connects to |
| `EXCELDRAW_MCP_TOKEN` | random, saved in your home folder | Pairing secret |
| `EXCELDRAW_EXPORT_DIR` | `./exports` | Where PNG and JSON exports are written |

A deployed copy must be built from this code. Your browser may ask to let the site reach
devices on your local network; allow it.

## Limits

- One tab is controlled at a time: the last one paired.
- Element tools need an open drawing.
- Not available: adding image files, and sign-in or account changes.
