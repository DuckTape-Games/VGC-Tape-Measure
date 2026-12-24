/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/ui/primitives/textarea.tsx
 *
 * This is a generated reusable UI primitive. It wraps a third-party library so the
 * rest of the app can use one consistent component and style. You do not need to
 * understand this file to learn the app's data flow. Study feature components first.
 *
 * forwardRef passes a reference to the real browser element. Props are collected with
 * ...props and forwarded to the wrapped library component. cn(...) joins CSS classes.
 */
/** Generated multiline-input primitive used by Showdown import and export. */
// This imports React, a third-party primitive, an icon, or a styling helper.
import * as React from "react"

// This imports React, a third-party primitive, an icon, or a styling helper.
import { cn } from "@/shared/lib/utils"

// Reuse the third-party component's existing prop types instead of rewriting them.
// Wraps the textarea UI behavior with the app's shared styles. The props are forwarded to the accessible base component.
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  // Return JSX that forwards props to the underlying third-party component.
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
