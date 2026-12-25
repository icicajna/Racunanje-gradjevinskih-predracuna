import { Link } from "react-router-dom";
import { Check, Crown } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface PretplataDialogProps {
  open: boolean; // da li je prozor otvoren
  onOpenChange: (open: boolean) => void; // poziva se pri zatvaranju/otvaranju
  /** Broj pozicija dozvoljen u besplatnoj verziji (za tekst poruke). */
  limit: number;
}

/**
 * Poziv na pretplatu - prikazuje se "običnom" korisniku (javni alat) kada
 * pokuša dodati više od `limit` pozicija. Naplata/pretplata tek slijedi, pa
 * dugme zasad samo zatvara prozor ili vodi na prijavu za firme.
 */
export function PretplataDialog({ open, onOpenChange, limit }: PretplataDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-primary/10">
            <Crown className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
          <DialogTitle>Dostigli ste granicu besplatne verzije</DialogTitle>
          <DialogDescription>
            Besplatno možete dodati do {limit} pozicija po predračunu. Za predračune bez
            ograničenja potrebna je pretplata.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2 text-sm">
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            Neograničen broj pozicija po predračunu
          </li>
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            Trajno čuvanje i pregled svih predračuna
          </li>
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            Izvoz u PDF i Excel bez ograničenja
          </li>
        </ul>

        <DialogFooter className="sm:flex-col sm:gap-2">
          <Button className="w-full" disabled>
            Pretplati se (uskoro)
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link to="/prijava">Prijava za zaposlenike firme</Link>
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => onOpenChange(false)}>
            Nastavi s trenutnim predračunom
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
