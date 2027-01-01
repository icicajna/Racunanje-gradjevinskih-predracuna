// shadcn/ui "popover" komponenta (standardni gotov dio) nad Radix UI-jem.
// Mali "oblačić" koji se otvara na klik i sidri se uz element koji ga je otvorio
// (Trigger). Za razliku od tooltipa, smije sadržati strukturiran sadržaj i ostaje
// otvoren dok ga korisnik ne zatvori (klik van, Escape). Koristi se npr. za prikaz
// analize (raščlane) cijene kad se klikne na jediničnu cijenu u tabeli stavki.
import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";

// Re-izvoz Radix dijelova pod kraćim imenima.
const Popover = PopoverPrimitive.Root;
const PopoverTrigger = PopoverPrimitive.Trigger;
const PopoverAnchor = PopoverPrimitive.Anchor;

const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = "center", sideOffset = 6, ...props }, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        // Projekat nema poseban --popover token, pa koristimo bg-card (ista bijela podloga kao kartice).
        "z-50 w-64 rounded-md border bg-card p-3 text-card-foreground shadow-md outline-none",
        "animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
        className,
      )}
      {...props}
    />
  </PopoverPrimitive.Portal>
));
PopoverContent.displayName = PopoverPrimitive.Content.displayName;

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor };
