#!/usr/bin/env node
/*
 * ExcelDraw MCP server (stdio). Commands are carried out by an ExcelDraw tab that
 * was opened with the pairing link, so they use that person's session and rules.
 *
 * Env: EXCELDRAW_APP_URL (default http://localhost:5173), EXCELDRAW_MCP_PORT (7823),
 *      EXCELDRAW_MCP_TOKEN, EXCELDRAW_EXPORT_DIR (./exports)
 */
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { WebSocketServer } from 'ws';
import { z } from 'zod';

const appUrl = process.env.EXCELDRAW_APP_URL ?? 'http://localhost:5173';
const port = Number(process.env.EXCELDRAW_MCP_PORT ?? 7823);
const exportDir = path.resolve(process.env.EXCELDRAW_EXPORT_DIR ?? 'exports');

function loadToken() {
  if (process.env.EXCELDRAW_MCP_TOKEN) return process.env.EXCELDRAW_MCP_TOKEN;
  const file = path.join(homedir(), '.exceldraw-mcp-token');
  try {
    return readFileSync(file, 'utf8').trim();
  } catch {
    const token = randomBytes(24).toString('hex');
    writeFileSync(file, token, { mode: 0o600 });
    return token;
  }
}
const token = loadToken();
const pairingLink = `${new URL('/dashboard', appUrl)}#mcp=${token}${port === 7823 ? '' : `:${port}`}`;

// --- Link to the browser tab ---

let tab = null;
let listenError = null;
let nextId = 0;
const waiting = new Map();

const local = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
const wss = new WebSocketServer({
  host: '127.0.0.1',
  port,
  maxPayload: 64 * 1024 * 1024,
  // Other websites must not be able to pose as the app.
  verifyClient: ({ origin }) => local.test(origin ?? '') || origin === new URL(appUrl).origin,
});
wss.on('error', (error) => {
  listenError = error.message;
  console.error('ExcelDraw MCP:', error.message);
});
wss.on('connection', (socket) => {
  let trusted = false;
  socket.on('error', (error) => console.error('ExcelDraw MCP:', error.message));
  socket.on('message', (raw) => {
    let message;
    try {
      message = JSON.parse(raw) ?? {};
    } catch {
      return socket.close();
    }
    if (!trusted) {
      if (message.hello !== token) return socket.close();
      trusted = true;
      tab = socket; // The newest paired tab wins.
      return socket.send(JSON.stringify({ ready: true }));
    }
    const pending = waiting.get(message.id);
    if (!pending) return;
    waiting.delete(message.id);
    if (message.error) pending.reject(new Error(message.error));
    else pending.resolve(message.result);
  });
  socket.on('close', () => {
    if (tab === socket) tab = null;
  });
});

async function call(method, params = {}) {
  if (listenError) throw new Error(`Cannot listen on port ${port}: ${listenError}. Is another ExcelDraw MCP server running?`);
  // A tab that is already paired reconnects within a few seconds.
  for (let i = 0; i < 30 && !tab; i++) await new Promise((r) => setTimeout(r, 100));
  if (!tab) throw new Error(`No ExcelDraw tab is connected. Ask the user to open this link in their browser, with the app running:\n${pairingLink}`);
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      waiting.delete(id);
      reject(new Error('The browser tab did not answer. Is it still open?'));
    }, 20_000);
    waiting.set(id, {
      resolve: (v) => (clearTimeout(timer), resolve(v)),
      reject: (e) => (clearTimeout(timer), reject(e)),
    });
    tab.send(JSON.stringify({ id, method, params }));
  });
}

// --- Tools ---

const server = new McpServer({ name: 'exceldraw', version: '1.0.0' });
const text = (value) => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }] });

function tool(name, description, inputSchema = {}, handler = async (args) => text(await call(name, args)), annotations) {
  server.registerTool(name, { description, inputSchema, annotations }, async (args) => {
    try {
      return await handler(args);
    } catch (error) {
      return { ...text(error.message), isError: true };
    }
  });
}

const color = z.string().regex(/^(#[0-9a-fA-F]{3,8}|transparent|[a-zA-Z]+)$/, 'Use a hex or named colour');
const num = z.number().finite();
const fields = {
  x: num.optional(),
  y: num.optional(),
  width: num.positive().optional(),
  height: num.positive().optional(),
  points: z.array(num).min(4).optional().describe('For line, arrow, pencil, highlighter: x,y pairs relative to the element x,y'),
  text: z.string().max(5000).optional().describe('Text of a text, sticky or frame element; on a shape it becomes a centred label'),
  stroke: color.optional(),
  fill: color.optional(),
  strokeWidth: num.min(0).max(64).optional(),
  opacity: num.min(0).max(1).optional(),
  fontSize: num.min(6).max(400).optional(),
  fontStyle: z.enum(['normal', 'bold', 'italic', 'bold italic']).optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  lineStyle: z.enum(['solid', 'dashed', 'dotted']).optional(),
  rotation: num.optional(),
};
const type = z.enum(['rect', 'circle', 'diamond', 'triangle', 'star', 'hexagon', 'parallelogram', 'line', 'arrow', 'pencil', 'highlighter', 'sticky', 'text', 'frame']);
const id = z.string().min(1);
const ids = z.array(id).min(1);
const readOnly = { readOnlyHint: true };
const destructive = { destructiveHint: true };

tool('connection_info', 'Whether a browser tab is paired, and the link that pairs one.', {}, async () => text({ connected: Boolean(tab), pairingLink, error: listenError }), readOnly);
tool('get_status', 'Sign-in state, current page and the open drawing.', {}, undefined, readOnly);
tool('list_drawings', 'All drawings with id, title and last edit.', {}, undefined, readOnly);
tool('list_templates', 'Templates for create_drawing.', {}, undefined, readOnly);
tool('create_drawing', 'Create a drawing (optionally from a template) and open it.', { title: z.string().max(200).optional(), template: z.string().optional() });
tool('open_drawing', 'Open a drawing in the editor. Element tools act on the open drawing.', { id });
tool('close_drawing', 'Return to the dashboard.');
tool('rename_drawing', 'Rename a drawing. Omit id to rename the open one.', { id: id.optional(), title: z.string().min(1).max(200) }, async ({ id: target, title }) => {
  const { openDrawingId } = await call('get_status');
  if (!target || target === openDrawingId) return text(await call('rename_drawing', { title }));
  return text(await call('rename_other_drawing', { id: target, title }));
});
tool('duplicate_drawing', 'Copy a drawing.', { id });
tool('delete_drawing', 'Permanently delete a drawing. This cannot be undone.', { id }, undefined, destructive);

tool('get_drawing', 'Title and every element of the open drawing.', {}, undefined, readOnly);
tool('add_elements', 'Add shapes, lines, notes, text or frames to the open drawing. Returns their ids. y grows downwards.', { elements: z.array(z.object({ type, ...fields })).min(1).max(500) });
tool('connect_elements', 'Draw an arrow from one element to another.', { fromId: id, toId: id });
tool('update_elements', 'Move, resize or restyle elements. Only the given fields change. Locked elements are skipped.', { elements: z.array(z.object({ id, ...fields })).min(1).max(500) });
tool('delete_elements', 'Delete elements. Locked ones stay. Undo restores them.', { ids }, undefined, destructive);
tool('clear_drawing', 'Delete every unlocked element. Undo restores them.', {}, undefined, destructive);
tool('duplicate_elements', 'Copy elements, offset by 20px.', { ids });
tool('group_elements', 'Group elements.', { ids: z.array(id).min(2) });
tool('ungroup_elements', 'Ungroup the groups these elements belong to.', { ids });
tool('lock_elements', 'Lock or unlock elements.', { ids, locked: z.boolean() });
tool('order_elements', 'Bring to front or send to back.', { ids, to: z.enum(['front', 'back']) });
tool('align_elements', 'Align two or more elements.', { ids: z.array(id).min(2), to: z.enum(['left', 'center', 'right', 'top', 'middle', 'bottom']) });
tool('distribute_elements', 'Space three or more elements evenly.', { ids: z.array(id).min(3), axis: z.enum(['x', 'y']) });
tool('select_elements', 'Select elements so the user can see them.', { ids });
tool('undo', 'Undo the last change.');
tool('redo', 'Redo.');
tool('set_view', 'Fit the drawing on screen, or zoom and centre on a point.', { fit: z.boolean().optional(), zoom: num.min(0.1).max(5).optional(), x: num.optional(), y: num.optional() });
tool('present', 'Start or stop presentation mode (steps through frames).', { on: z.boolean() });
tool('set_theme', 'Light or dark interface.', { theme: z.enum(['light', 'dark']) });
tool('export_drawing', `Export the open drawing to a PNG or JSON file in ${exportDir}. A PNG is also returned as an image, so you can look at the drawing.`, { format: z.enum(['png', 'json']), scale: z.number().int().min(1).max(3).optional() }, async (args) => {
  const { title, data } = await call('export_drawing', args);
  mkdirSync(exportDir, { recursive: true });
  const name = title.replace(/[^\w\- ]+/g, '').trim() || 'drawing';
  const file = path.join(exportDir, `${name}-${Date.now()}.${args.format}`);
  if (args.format === 'json') {
    writeFileSync(file, data);
    return text(`Saved ${file}`);
  }
  const base64 = data.slice(data.indexOf(',') + 1);
  writeFileSync(file, Buffer.from(base64, 'base64'));
  return { content: [{ type: 'text', text: `Saved ${file}` }, { type: 'image', data: base64, mimeType: 'image/png' }] };
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error(`ExcelDraw MCP ready. Pair a tab: ${pairingLink}`);
// Stop with the client, so the port is freed.
process.stdin.on('close', () => process.exit(0));
