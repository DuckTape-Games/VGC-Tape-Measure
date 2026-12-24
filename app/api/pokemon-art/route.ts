/*
 * ABSOLUTE BEGINNER GUIDE
 * File: app/api/pokemon-art/route.ts
 *
 * This is an HTTP route. The browser calls its URL, and the exported
 * function turns the request into a feature call and then into a JSON response.
 * NextRequest is the incoming message. NextResponse is the outgoing message.
 */
/** HTTP adapter for the Pokémon artwork resolver. */
// This import brings a function, type, or framework helper into this file.
import { NextRequest, NextResponse } from "next/server";
// This import brings a function, type, or framework helper into this file.
import { getPokemonArt } from "@/features/champions-data/server";

export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name")?.trim();
  const dexNumber = Number(request.nextUrl.searchParams.get("dex"));

  // Run the next block only when this condition is true.
  if (!name || !Number.isInteger(dexNumber) || dexNumber < 1) {
    // Send this value back to the caller and end the function.
    return NextResponse.json({ error: "Invalid Pokémon" }, { status: 400 });
  }

  // Wait for this asynchronous operation to finish before using its result.
  const spriteUrl = await getPokemonArt(name, dexNumber);
  // Send this value back to the caller and end the function.
  return NextResponse.json(
    { spriteUrl },
    { status: spriteUrl ? 200 : 404, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
