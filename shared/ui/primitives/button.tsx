/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/ui/primitives/button.tsx
 *
 * This is a generated reusable UI primitive. It wraps a third-party library so the
 * rest of the app can use one consistent component and style. You do not need to
 * understand this file to learn the app's data flow. Study feature components first.
 *
 * forwardRef passes a reference to the real browser element. Props are collected with
 * ...props and forwarded to the wrapped library component. cn(...) joins CSS classes.
 */
/** Generated shared button primitive. Feature components decide each button's action. */
// This imports React, a third-party primitive, an icon, or a styling helper.
import * as React from "react"
// This imports React, a third-party primitive, an icon, or a styling helper.
import { cva, type VariantProps } from "class-variance-authority"
// This imports React, a third-party primitive, an icon, or a styling helper.
import { Slot } from "radix-ui"

// This imports React, a third-party primitive, an icon, or a styling helper.
import { cn } from "@/shared/lib/utils"

// Create a class-variant configuration for consistent visual styles.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40",
        outline:
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost:
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

// Wraps the button UI behavior with the app's shared styles. The props are forwarded to the accessible base component.
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  // Return JSX that forwards props to the underlying third-party component.
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
