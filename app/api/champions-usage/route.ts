/*
 * ABSOLUTE BEGINNER GUIDE
 * File: app/api/champions-usage/route.ts
 *
 * This is an HTTP route. The browser calls its URL, and the exported
 * function turns the request into a feature call and then into a JSON response.
 * NextRequest is the incoming message. NextResponse is the outgoing message.
 */
/** HTTP adapter for optional Champions Battle Data usage suggestions. */
// This import brings a function, type, or framework helper into this file.
import { NextRequest, NextResponse } from "next/server";
// This import brings a function, type, or framework helper into this file.
import { getPokemonUsage, normalizeLegalPokemonId } from "@/features/champions-data/server";

export async function GET(request: NextRequest) {
  const id = normalizeLegalPokemonId(request.nextUrl.searchParams.get("pokemon") ?? "");
  // Run the next block only when this condition is true.
  if (!id) {
    // Send this value back to the caller and end the function.
    return NextResponse.json({ error: "Unknown Regulation M-D Pokémon" }, { status: 400 });
  }

  // Send this value back to the caller and end the function.
  try {
    return NextResponse.json(await getPokemonUsage(id), {
      headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=21600" },
    });
  } catch {
    return NextResponse.json({ error: "Usage source unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
