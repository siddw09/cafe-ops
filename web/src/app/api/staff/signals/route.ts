import { Client } from "pg";
import { local, employee } from "@/server/access";
export const dynamic = "force-dynamic";

// One dedicated session per open board. Transaction poolers cannot LISTEN.
export async function GET(req: Request) {
  const connectionString = local
    ? process.env.DATABASE_URL
    : process.env.DIRECT_DATABASE_URL;
  if (!connectionString || !(await employee()))
    return new Response(null, { status: 204 });
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 5000,
  });
  const encoder = new TextEncoder();
  let dispose = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let ended = false;
      function send(data: string) {
        if (!ended) controller.enqueue(encoder.encode(data + "\n\n"));
      }
      const heartbeat = setInterval(() => send(": keepalive"), 15000);
      // Re-authorize on reconnect, and bound the lifetime on serverless hosts.
      const timeout = setTimeout(() => close(), 50000);
      function close() {
        if (ended) return;
        ended = true;
        clearInterval(heartbeat);
        clearTimeout(timeout);
        req.signal.removeEventListener("abort", close);
        void client.end().catch(() => {});
        controller.close();
      }
      dispose = close;
      req.signal.addEventListener("abort", close, { once: true });
      client.on("error", close);
      client.on("notification", () => send("data: refresh"));
      void client
        .connect()
        .then(() => client.query("listen cafe_ticket_changed"))
        .then(() => send("retry: 2500\ndata: refresh"))
        .catch(close);
    },
    cancel() {
      dispose();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "private,no-store,no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
