import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * cn = "class names". Pomoćnik za spajanje Tailwind CSS klasa. clsx spoji klase
 * (uključujući uslovne), a twMerge riješi sukobe (npr. "p-2" + "p-4" -> "p-4").
 * Koristi se svuda u komponentama za dinamičke klase. Standardni shadcn/ui helper.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
