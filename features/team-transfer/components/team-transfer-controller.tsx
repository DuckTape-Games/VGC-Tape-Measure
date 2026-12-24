/*
 * ABSOLUTE BEGINNER GUIDE
 * File: features/team-transfer/components/team-transfer-controller.tsx
 *
 * This is a React component. A component is a function that returns JSX,
 * which is HTML-like syntax. Props are inputs from a parent. State is data React
 * remembers. Calling a state setter makes React calculate the visible UI again.
 */
// This directive allows this file to use React hooks, events, and browser APIs.
"use client";

/** Shared Showdown import/export modal for the user's side and opponent side. */

// This imports a component, hook, icon, type, or helper used in this file.
import { useRef, useState } from "react";
// This imports a component, hook, icon, type, or helper used in this file.
import { Download, Upload } from "lucide-react";
// This imports a component, hook, icon, type, or helper used in this file.
import { Button } from "@/shared/ui/primitives/button";
// This imports a component, hook, icon, type, or helper used in this file.
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/primitives/dialog";
// This imports a component, hook, icon, type, or helper used in this file.
import { Textarea } from "@/shared/ui/primitives/textarea";
// This imports TypeScript descriptions only; they are removed from the browser build.
import type { TeamSide, TransferMode } from "@/shared/pokemon/model/types";

export function TeamTransferController({ open, mode, onOpenChange, onImport, getExport }: {
  open: boolean;
  mode: TransferMode;
  onOpenChange: (open: boolean) => void;
  onImport: (side: TeamSide, text: string, signal: AbortSignal) => Promise<boolean>;
  getExport: (side: TeamSide) => string;
}) {
  // Remember the current side while this screen is open; setSide updates it and redraws the screen.
  const [side, setSide] = useState<TeamSide>("user");
  // Remember the current text while this screen is open; setText updates it and redraws the screen.
  const [text, setText] = useState("");
  // Remember the current message to explain a failed or completed action to the user; setMessage updates it and redraws the screen.
  const [message, setMessage] = useState("");
  // Remember the current working while an asynchronous action is in progress; setWorking updates it and redraws the screen.
  const [working, setWorking] = useState(false);
  const currentImport = useRef<AbortController | null>(null);

  const visibleText = mode === "export" ? getExport(side) : text;

  // Closing clears temporary text and messages but never changes either team.
  function changeOpen(nextOpen: boolean) {
    // Check this condition and take the following branch only when it is true.
    if (!nextOpen) {
      currentImport.current?.abort();
      currentImport.current = null;
      setWorking(false);
      setMessage("");
      // Check this condition and take the following branch only when it is true.
      if (mode === "import") setText("");
    }
    onOpenChange(nextOpen);
  }

  // The app shell performs parsing and legality checks before reporting success.
  async function submitImport() {
    if (working) return;
    const controller = new AbortController();
    currentImport.current?.abort();
    currentImport.current = controller;
    setWorking(true);
    setMessage("");
    try {
      // Wait for this Promise to settle before continuing the async event handler.
      const committed = await onImport(side, text, controller.signal);
      if (!committed || controller.signal.aborted || currentImport.current !== controller) return;
      setMessage(`${side === "user" ? "Your" : "Opponent"} team imported.`);
      changeOpen(false);
    } catch (error) {
      if (!controller.signal.aborted) setMessage((error as Error).message || "The team could not be imported.");
    } finally {
      if (currentImport.current === controller) {
        currentImport.current = null;
        setWorking(false);
      }
    }
  }

  // Clipboard failure is recoverable because the text stays visible for manual copying.
  async function copyExport() {
    // Check this condition and take the following branch only when it is true.
    if (!visibleText) return;
    try {
      // Wait for this Promise to settle before continuing the async event handler.
      await navigator.clipboard.writeText(visibleText);
      setMessage("Copied to clipboard.");
    } catch {
      setMessage("Clipboard access was blocked. Select and copy the text manually.");
    }
  }

  // Return the JSX below. React converts this description into the visible interface.
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {/* Render the DialogContent component and pass the listed values through props. */}
      <DialogContent className="team-transfer-dialog">
        {/* Render the DialogHeader component and pass the listed values through props. */}
        <DialogHeader>
          {/* Render the DialogTitle component and pass the listed values through props. */}
          <DialogTitle>{mode === "import" ? "Import Showdown team" : "Export Showdown team"}</DialogTitle>
          {/* Render the DialogDescription component and pass the listed values through props. */}
          <DialogDescription>{mode === "import" ? "Paste Pokémon Showdown team text and choose which side to replace." : "Choose a side, then copy its Pokémon Showdown team text."}</DialogDescription>
        </DialogHeader>
        {/* Group the enclosed elements for layout and styling. */}
        <div className="transfer-side-picker">
          {/* Render the shared Button component and pass its action through props. */}
          <Button type="button" variant={side === "user" ? "default" : "outline"} onClick={() => { setSide("user"); setMessage(""); }}>Your team</Button>
          {/* Render the shared Button component and pass its action through props. */}
          <Button type="button" variant={side === "opponent" ? "default" : "outline"} onClick={() => { setSide("opponent"); setMessage(""); }}>Opponent team</Button>
        </div>
        {/* Render the Textarea component and pass the listed values through props. */}
        <Textarea
          className="team-transfer-text"
          value={visibleText}
          readOnly={mode === "export"}
          onChange={(event) => setText(event.target.value)}
          placeholder={mode === "import" ? "Garchomp @ Life Orb\nAbility: Rough Skin\nEVs: 32 Atk / 2 SpD / 32 Spe\nJolly Nature\n- Earthquake\n- Protect" : "This side does not have a team yet."}
          aria-label="Pokémon Showdown team text"
        />
        {message ? <p className={message.includes("imported") || message.includes("Copied") ? "transfer-success" : "transfer-error"} role="status">{message}</p> : null}
        {/* Render the DialogFooter component and pass the listed values through props. */}
        <DialogFooter>
          {/* Render the shared Button component and pass its action through props. */}
          <Button type="button" variant="outline" onClick={() => changeOpen(false)}>Cancel</Button>
          {mode === "import"
            ? <Button type="button" disabled={working || !text.trim()} onClick={() => void submitImport()}><Upload /> {working ? "Importing..." : "Import team"}</Button>
            : <Button type="button" disabled={!visibleText} onClick={() => void copyExport()}><Download /> Copy team</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
