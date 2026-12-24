/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/ui/primitives/input.tsx
 *
 * This is a generated reusable UI primitive. It wraps a third-party library so the
 * rest of the app can use one consistent component and style. You do not need to
 * understand this file to learn the app's data flow. Study feature components first.
 *
 * forwardRef passes a reference to the real browser element. Props are collected with
 * ...props and forwarded to the wrapped library component. cn(...) joins CSS classes.
 */
/** Generated text-input primitive used internally by shared form controls. */
// This imports React, a third-party primitive, an icon, or a styling helper.
import * as React from "react"

// This imports React, a third-party primitive, an icon, or a styling helper.
import { cn } from "@/shared/lib/utils"

// Reuse the third-party component's existing prop types instead of rewriting them.
// Wraps the input UI behavior with the app's shared styles. The props are forwarded to the accessible base component.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  // Return JSX that forwards props to the underlying third-party component.
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30",
        "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Input }
