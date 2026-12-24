/*
 * ABSOLUTE BEGINNER GUIDE
 * File: shared/ui/primitives/dialog.tsx
 *
 * This is a generated reusable UI primitive. It wraps a third-party library so the
 * rest of the app can use one consistent component and style. You do not need to
 * understand this file to learn the app's data flow. Study feature components first.
 *
 * forwardRef passes a reference to the real browser element. Props are collected with
 * ...props and forwarded to the wrapped library component. cn(...) joins CSS classes.
 */
"use client"

/** Generated accessible modal primitive used by the team import/export feature. */

// This imports React, a third-party primitive, an icon, or a styling helper.
import * as React from "react"
// This imports React, a third-party primitive, an icon, or a styling helper.
import { XIcon } from "lucide-react"
// This imports React, a third-party primitive, an icon, or a styling helper.
import { Dialog as DialogPrimitive } from "radix-ui"

// This imports React, a third-party primitive, an icon, or a styling helper.
import { cn } from "@/shared/lib/utils"
// This imports React, a third-party primitive, an icon, or a styling helper.
import { Button } from "@/shared/ui/primitives/button"

// Controls whether a modal is open or closed. The props are forwarded to the accessible base component.
function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  // Return the wrapped JSX element.
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

// Opens the modal from a button or other interactive element. The props are forwarded to the accessible base component.
function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

// Renders the modal above the rest of the page layout. The props are forwarded to the accessible base component.
function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

// Closes the modal when activated. The props are forwarded to the accessible base component.
function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

// Dims the background behind the open modal. The props are forwarded to the accessible base component.
function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
        className
      )}
      {...props}
    />
  )
}

// Contains the modal body and its close control. The props are forwarded to the accessible base component.
function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
}) {
  return (
    <DialogPortal data-slot="dialog-portal">
      {/* Render the wrapped DialogOverlay component and forward its props to the underlying UI library. */}
      <DialogOverlay />
      {/* Render the wrapped DialogPrimitive.Content component and forward its props to the underlying UI library. */}
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 shadow-lg duration-200 outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:max-w-lg",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            {/* Render the wrapped XIcon component and forward its props to the underlying UI library. */}
            <XIcon />
            {/* Render the wrapped span component and forward its props to the underlying UI library. */}
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

// Groups the modal title and short explanation. The props are forwarded to the accessible base component.
function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
      {...props}
    />
  )
}

// Groups the action buttons at the bottom of the modal. The props are forwarded to the accessible base component.
function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          {/* Render the wrapped Button component and forward its props to the underlying UI library. */}
          <Button variant="outline">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

// Provides the modal's accessible heading. The props are forwarded to the accessible base component.
function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg leading-none font-semibold", className)}
      {...props}
    />
  )
}

// Provides supporting text for the modal heading. The props are forwarded to the accessible base component.
function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
