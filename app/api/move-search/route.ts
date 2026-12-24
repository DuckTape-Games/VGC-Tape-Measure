/*
 * ABSOLUTE BEGINNER GUIDE
 * File: app/api/move-search/route.ts
 *
 * This is an HTTP route. The browser calls its URL, and the exported
 * function turns the request into a feature call and then into a JSON response.
 * NextRequest is the incoming message. NextResponse is the outgoing message.
 */
/** HTTP adapter for the move-first Champions learnset index. */
// This import brings a function, type, or framework helper into this file.
import { NextResponse } from "next/server";
// This import brings a function, type, or framework helper into this file.
import { CHAMPIONS_FORMAT } from "@/features/champions-data/server";
// This import brings a function, type, or framework helper into this file.
import { buildAbilityIndex, buildMoveIndex } from "@/features/move-search/server";

// Serves a move-first view of the same Regulation M-D learnsets used by the builder.
export async function GET() {
  // Send this value back to the caller and end the function.
  return NextResponse.json(
    { format: CHAMPIONS_FORMAT.name, moves: buildMoveIndex(), abilities: buildAbilityIndex() },
    { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } },
  );
}
