/**
 * Connects this tab to a local MCP server. Off unless the page was opened with
 * the pairing link the server gives out (`#mcp=<token>`).
 */
export type Handlers = Record<string, (params: any) => unknown>;
export type Status = 'off' | 'connecting' | 'connected';

const TOKEN_KEY = 'exceldraw_mcp';

function readPairing() {
  const match = /^#mcp=([\w-]+)(?::(\d+))?$/.exec(window.location.hash);
  if (match) {
    sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token: match[1], port: Number(match[2] ?? 7823) }));
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  return JSON.parse(sessionStorage.getItem(TOKEN_KEY) ?? 'null') as { token: string; port: number } | null;
}

// A pairing link pasted into an open tab only changes the hash.
window.addEventListener('hashchange', () => {
  if (window.location.hash.startsWith('#mcp=')) window.location.reload();
});

// Read at load, before the router can change the address.
export const pairing = readPairing();

const handlers = new Map<string, Handlers>();

/** Later registrations of the same scope replace earlier ones. */
export function register(scope: 'app' | 'editor', next: Handlers) {
  handlers.set(scope, next);
  return () => {
    if (handlers.get(scope) === next) handlers.delete(scope);
  };
}

async function run(method: string, params: unknown) {
  const handler = handlers.get('app')?.[method] ?? handlers.get('editor')?.[method];
  if (!handler) {
    throw new Error(handlers.has('editor') ? `Unknown command: ${method}` : 'No drawing is open. Use open_drawing or create_drawing first.');
  }
  const result = await handler(params);
  // Let React apply the change before the next command reads it.
  await new Promise((resolve) => setTimeout(resolve, 60));
  return result ?? { ok: true };
}

export function connect(onStatus: (status: Status) => void) {
  if (!pairing) return () => {};
  let socket: WebSocket;
  let retry = 0;
  let stopped = false;
  let queue = Promise.resolve();

  function open() {
    onStatus('connecting');
    socket = new WebSocket(`ws://127.0.0.1:${pairing!.port}`);
    socket.onopen = () => socket.send(JSON.stringify({ hello: pairing!.token }));
    socket.onmessage = (message) => {
      const { id, method, params, ready } = JSON.parse(message.data);
      if (ready) return onStatus('connected');
      // One command at a time, in the order they arrive.
      queue = queue.then(async () => {
        try {
          socket.send(JSON.stringify({ id, result: await run(method, params) }));
        } catch (error) {
          socket.send(JSON.stringify({ id, error: error instanceof Error ? error.message : String(error) }));
        }
      });
    };
    socket.onclose = () => {
      if (stopped) return;
      onStatus('connecting');
      retry = window.setTimeout(open, 2000);
    };
  }

  open();
  return () => {
    stopped = true;
    window.clearTimeout(retry);
    socket.close();
  };
}

export function forgetPairing() {
  sessionStorage.removeItem(TOKEN_KEY);
}
