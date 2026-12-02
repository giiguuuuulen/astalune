import type { NextRequest } from "next/server";
import { canView, getDream, toPublicDream } from "@/lib/dreams";
import { currentOwnerHash } from "@/lib/owner";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/dreams/[id]">) {
  const { id } = await ctx.params;
  const [dream, ownerHash] = await Promise.all([getDream(id), currentOwnerHash()]);
  // Same 404 for "missing" and "private, not yours" so ids can't be probed.
  if (!dream || !canView(dream, ownerHash)) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(await toPublicDream(dream, ownerHash), { headers: { "Cache-Control": "no-store" } });
}
