/*
 * ABSOLUTE BEGINNER GUIDE
 * File: app/api/pokemon-options/route.ts
 *
 * This is an HTTP route. The browser calls its URL, and the exported
 * function turns the request into a feature call and then into a JSON response.
 * NextRequest is the incoming message. NextResponse is the outgoing message.
 */
/** HTTP adapter for one Pokémon's editable Champions options. */
// This import brings a function, type, or framework helper into this file.
import { NextRequest, NextResponse } from "next/server";
// This import brings a function, type, or framework helper into this file.
import { CHAMPIONS_REVISION, getPokemonOptions } from "@/features/champions-data/server";

// Returns the abilities, exact Champions learnset, stats, and Mega forms from the
// current Pokémon Showdown Champions mod snapshot.
export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name")?.trim();
  const dexNumber = Number(request.nextUrl.searchParams.get("dex"));
  const requestedRevision = request.nextUrl.searchParams.get("catalog");
  if (requestedRevision && requestedRevision !== CHAMPIONS_REVISION) {
    return NextResponse.json({ error: "Catalog revision changed. Reload the roster." }, { status: 409, headers: { "Cache-Control": "no-store" } });
  }
  // Run the next block only when this condition is true.
  if (!name || !Number.isInteger(dexNumber) || dexNumber < 1) {
    // Send this value back to the caller and end the function.
    return NextResponse.json({ error: "Invalid Pokémon" }, { status: 400 });
  }

  const options = getPokemonOptions(name, dexNumber);
  // Run the next block only when this condition is true.
  if (!options) {
    // Send this value back to the caller and end the function.
    return NextResponse.json({ error: "Pokémon is not legal in Regulation M-D" }, { status: 404 });
  }
  const requestedId = request.nextUrl.searchParams.get("id");
  if (requestedId && requestedId !== options.showdownId) return NextResponse.json({ error: "Pokémon identity mismatch." }, { status: 409, headers: { "Cache-Control": "no-store" } });

  // Send this value back to the caller and end the function.
  return NextResponse.json(options, {
    headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
  });
}
