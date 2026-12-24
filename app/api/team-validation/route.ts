/*
 * ABSOLUTE BEGINNER GUIDE
 * File: app/api/team-validation/route.ts
 *
 * This is an HTTP route. The browser calls its URL, and the exported
 * function turns the request into a feature call and then into a JSON response.
 * NextRequest is the incoming message. NextResponse is the outgoing message.
 */
/** HTTP adapter for the team-validation feature. */
// This import brings a function, type, or framework helper into this file.
import { NextRequest, NextResponse } from "next/server";
// This import brings a function, type, or framework helper into this file.
import { decodeValidationRequest, validateTeam } from "@/features/team-validation/server";
import { CHAMPIONS_REVISION } from "@/features/champions-data/server";

export async function POST(request: NextRequest) {
  // A route handles HTTP concerns. The feature model handles the actual rules.
  const body = await request.json().catch(() => null);
  if (body && typeof body === "object" && "revision" in body && body.revision !== CHAMPIONS_REVISION) return NextResponse.json({ error: "Catalog revision changed. Reload the roster.", issues: [{ code: "catalog_revision", slot: null, message: "Validation catalog does not match the selected team." }] }, { status: 409, headers: { "Cache-Control": "no-store" } });
  const { team, issues } = decodeValidationRequest(body);
  if (!team) return NextResponse.json({ error: "Invalid team", issues }, { status: 400, headers: { "Cache-Control": "no-store" } });
  // Send this value back to the caller and end the function.
  return NextResponse.json(validateTeam(team));
}
