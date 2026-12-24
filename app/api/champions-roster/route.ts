/*
 * ABSOLUTE BEGINNER GUIDE
 * File: app/api/champions-roster/route.ts
 *
 * This is an HTTP route. The browser calls its URL, and the exported
 * function turns the request into a feature call and then into a JSON response.
 * NextRequest is the incoming message. NextResponse is the outgoing message.
 */
/** HTTP adapter for the legal Champions roster and item catalog. */
// This import brings a function, type, or framework helper into this file.
import { NextResponse } from "next/server";
// This import brings a function, type, or framework helper into this file.
import { getChampionsRoster } from "@/features/champions-data/server";

// Serves the exact Regulation M-D roster and held-item catalog generated from
// Pokémon Showdown's Champions mod and format rules.
export async function GET() {
  // Send this value back to the caller and end the function.
  return NextResponse.json(
    getChampionsRoster(),
    { headers: { "Cache-Control": "no-store" } },
  );
}
