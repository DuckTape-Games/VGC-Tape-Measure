/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/ui/primitives/badge.tsx
 *
 * This is a generated reusable UI primitive. It wraps a third-party library so the
 * rest of the app can use one consistent component and style. You do not need to
 * understand this file to learn the app's data flow. Study feature components first.
 *
 * forwardRef passes a reference to the real browser element. Props are collected with
 * ...props and forwarded to the wrapped library component. cn(...) joins CSS classes.
 */
/** Generated shared badge primitive. Product meaning belongs in feature components. */
// This imports React, a third-party primitive, an icon, or a styling helper.
import * as React from "react"
// This imports React, a third-party primitive, an icon, or a styling helper.
import { cva, type VariantProps } from "class-variance-authority"
// This imports React, a third-party primitive, an icon, or a styling helper.
import { Slot } from "radix-ui"

// This imports React, a third-party primitive, an icon, or a styling helper.
import { cn } from "@/shared/lib/utils"

// Create a class-variant configuration for consistent visual styles.
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a&]:hover:bg-primary/90",
        secondary:
          "bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90",
        destructive:
          "bg-destructive text-white focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40 [a&]:hover:bg-destructive/90",
        outline:
          "border-border text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        ghost: "[a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        link: "text-primary underline-offset-4 [a&]:hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

// Wraps the badge UI behavior with the app's shared styles. The props are forwarded to the accessible base component.
function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  // Return JSX that forwards props to the underlying third-party component.
  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
