"use client";

import * as React from "react";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";

import { cn } from "@/lib/utils";

// Each tooltip brings its own provider, so none has to wrap the app.
const Tooltip: React.FC<
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Root>
> = (props) => (
  <TooltipPrimitive.Provider delayDuration={150}>
    <TooltipPrimitive.Root {...props} />
  </TooltipPrimitive.Provider>
);

const TooltipTrigger = TooltipPrimitive.Trigger;

const TooltipContent: React.FC<
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> & {
    ref?: React.Ref<HTMLDivElement>;
  }
> = (props) => {
  const { className, sideOffset = 6, ref, ...rest } = props;
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        className={cn(
          "ease-smooth animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 border-border bg-surface text-heading z-50 overflow-hidden rounded-md border px-3 py-1.5 text-xs shadow-md duration-250",
          className,
        )}
        ref={ref}
        sideOffset={sideOffset}
        {...rest}
      />
    </TooltipPrimitive.Portal>
  );
};
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

export { Tooltip, TooltipContent, TooltipTrigger };
