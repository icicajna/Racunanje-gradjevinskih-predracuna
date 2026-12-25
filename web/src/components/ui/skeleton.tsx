// Skeleton — sivi "placeholder" pravougaonik koji pulsira (animate-pulse).
// Prikazuje se umjesto sadržaja dok se podaci učitavaju, da korisnik vidi
// obris budućeg prikaza umjesto praznog ekrana. Veličina se zadaje preko className.
import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}

export { Skeleton };
