import type { NextRequest } from "next/server";
import { canView, getDream } from "@/lib/dreams";
import { currentOwnerHash } from "@/lib/owner";

const POLL_MS = 1000;
const MAX_MS = 3 * 60 * 1000;

/**
 * Server-Sent Events: pushes `status` events until the dream is ready or failed.
 * It polls the database rather than an in-memory emitter, so it works no
 * matter which server instance runs the pipeline.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/dreams/[id]/events">) {
  const { id } = await ctx.params;
  const [dream, ownerHash] = await Promise.all([getDream(id), currentOwnerHash()]);
  if (!dream || !canView(dream, ownerHash)) return new Response("not found", { status: 404 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      const started = Date.now();
      let last = "";
      try {
        while (!request.signal.aborted && Date.now() - started < MAX_MS) {
          const current = await getDream(id);
          if (!current) break;
          if (current.status !== last) {
            last = current.status;
            send("status", { status: current.status, error: current.error });
          }
          if (current.status === "ready" || current.status === "failed") break;
          await new Promise((r) => setTimeout(r, POLL_MS));
        }
        if (Date.now() - started >= MAX_MS) send("timeout", {});
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
