// Dekorativna SVG ilustracija (zgrada u izgradnji + kran + kartica predračuna)
// za početnu stranicu. Čisti crtež - nema logike, samo oblici i boje.

interface HeroIlustracijaProps {
  className?: string;
}

export function HeroIlustracija({ className }: HeroIlustracijaProps) {
  return (
    <svg
      viewBox="0 0 400 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Ilustracija zgrade u izgradnji sa gotovim predračunom"
    >
      <defs>
        <pattern id="plavetGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0 L0 0 0 20" fill="none" stroke="#D7E2F7" strokeWidth="1" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="400" height="400" rx="28" fill="#EAF0FC" />
      <rect x="0" y="0" width="400" height="400" rx="28" fill="url(#plavetGrid)" opacity="0.6" />

      <ellipse cx="210" cy="350" rx="120" ry="14" fill="#C7D2E8" opacity="0.7" />

      {/* zgrada */}
      <rect x="130" y="150" width="160" height="190" rx="10" fill="#1D4BAF" />
      {[176, 216, 256].map((y) =>
        [152, 198, 244].map((x) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="24" height="24" rx="4" fill="#EAF0FC" opacity="0.9" />
        )),
      )}
      <rect x="195" y="296" width="30" height="44" rx="4" fill="#163A85" />
      <circle cx="216" cy="319" r="2.2" fill="#EAF0FC" />

      {/* kran */}
      <rect x="40" y="40" width="28" height="26" rx="3" fill="#92610A" />
      <rect x="60" y="40" width="12" height="300" rx="3" fill="#F59E0B" />
      <rect x="48" y="330" width="36" height="14" rx="3" fill="#92610A" />
      <rect x="40" y="48" width="220" height="10" rx="3" fill="#F59E0B" />
      <line x1="250" y1="58" x2="250" y2="150" stroke="#92610A" strokeWidth="3" />
      <rect x="240" y="150" width="20" height="16" rx="3" fill="#92610A" />

      {/* plutajuca predracun kartica */}
      <rect x="24" y="246" width="150" height="104" rx="14" fill="#1D4BAF" opacity="0.12" />
      <rect x="18" y="240" width="150" height="104" rx="14" fill="white" stroke="#E2E8F0" strokeWidth="1.5" />
      <circle cx="44" cy="264" r="13" fill="#16A34A" />
      <path
        d="M38.5 264 L42.5 268 L50 259.5"
        stroke="white"
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="66" y="258" width="84" height="7" rx="3.5" fill="#CBD5E1" />
      <rect x="66" y="270" width="60" height="7" rx="3.5" fill="#E2E8F0" />
      <line x1="30" y1="290" x2="156" y2="290" stroke="#EEF2FC" strokeWidth="2" />
      <text x="30" y="306" fontSize="9" fontWeight="700" letterSpacing="1" fill="#94A3B8">
        UKUPNO
      </text>
      <text x="30" y="329" fontSize="22" fontWeight="700" fill="#1D4BAF">
        4.250 KM
      </text>
    </svg>
  );
}
