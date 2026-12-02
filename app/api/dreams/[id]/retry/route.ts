import { after, type NextRequest } from "next/server";
import { getDream, isOwner, setDreamStatus } from "@/lib/dreams";
import { currentOwnerHash } from "@/lib/owner";
import { processDream } from "@/lib/pipeline";
import { takeToken } from "@/lib/rateLimit";

/** Re-queue a failed dream. Only its creator can retry. */
export async function POST(_request: NextRequest, ctx: RouteContext<"/api/dreams/[id]/retry">) {
  const { id } = await ctx.params;
  const [dream, ownerHash] = await Promise.all([getDream(id), currentOwnerHash()]);
  if (!dream || !isOwner(dream, ownerHash)) return Response.json({ error: "not_found" }, { status: 404 });
  if (dream.status !== "failed") return Response.json({ error: "not_failed" }, { status: 409 });

  if (!takeToken(`retry:${id}`, 3, 60 * 60 * 1000).ok) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }

  await setDreamStatus(id, "queued");
  after(() => processDream(id));
  return Response.json({ id, status: "queued" });
}
