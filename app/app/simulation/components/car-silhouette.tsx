type CarSilhouetteProps = {
  variant: 'existing' | 'newCar';
  className?: string;
};

const INK = '#2F2433';
const WHITE = '#FFFFFF';

// Each vehicle is drawn in an 88×44 frame; the white outline keeps overlapping vehicles apart, and a wheel hidden
// behind the next vehicle is left out so it doesn't peek out underneath.
const outline = { stroke: WHITE, strokeWidth: 3, paintOrder: 'stroke' as const, strokeLinejoin: 'round' as const };

const CAR_BODY = [
  'M8 30c0-4 2-6.5 6-7.5l9-2.5 9.5-8.5c1.6-1.4 3.6-2 5.7-2H55c2.3 0 4.5 1 6 2.7l7 7.8 8.5 1.8',
  'c3.3.7 5.5 3.6 5.5 7V32a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-2Z',
].join('');

const ELECTRIC_CAR_BODY = [
  'M8 31c0-3.5 2-5.5 5.5-6.5l7-2L30 13c1.5-1.4 3.5-2.2 5.6-2.2H52c2.4 0 4.6 1.1 6.1 3L66 23l8 1.6',
  'c3.5.7 6 3.7 6 7.3V32a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-1Z',
].join('');

function Wheels({ front, back, hideFront }: { front: number; back: number; hideFront?: boolean }) {
  return (
    <>
      {(hideFront ? [back] : [back, front]).map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="34" r="7" fill={INK} {...outline} />
          <circle cx={cx} cy="34" r="2.6" fill={WHITE} />
        </g>
      ))}
    </>
  );
}

function Car({ color, hideFront }: { color: string; hideFront?: boolean }) {
  return (
    <>
      <path d={CAR_BODY} fill={color} {...outline} />
      <path d="M27 21.5 35 14.6c1-.9 2.3-1.4 3.6-1.4H47v8.3H27Z" fill={WHITE} />
      <path d="M50.5 13.2H55c1.4 0 2.7.6 3.6 1.6l6 6.7H50.5v-8.3Z" fill={WHITE} />
      <Wheels back={24} front={66} hideFront={hideFront} />
    </>
  );
}

function Van({ hideFront }: { hideFront?: boolean }) {
  return (
    <>
      <path d="M10 34a2 2 0 0 1-2-2V12c0-6 3.5-9.5 9.5-9.5H63c8 0 13.6 5.5 14.6 13L79.5 26v6a2 2 0 0 1-2 2H10Z" fill="#D2553F" {...outline} />
      <path d="M8 19v-7c0-6 3.5-9.5 9.5-9.5H63c8 0 13.6 5.5 14.6 13l.5 3.5H8Z" fill="#F1DFBD" />
      {[13, 24, 35, 46].map((x) => (
        <rect key={x} x={x} y="6.5" width="8.5" height="8.5" rx="2" fill="#BFD6E2" />
      ))}
      <path d="M57.5 6.5H63c4.8 0 8.6 3.4 9.8 8l.2 .5H57.5V6.5Z" fill="#BFD6E2" />
      <rect x="8" y="19" width="71" height="1.6" fill="#B54433" />
      <Wheels back={22} front={66} hideFront={hideFront} />
    </>
  );
}

function ElectricCar({ color }: { color: string }) {
  return (
    <>
      <path d={ELECTRIC_CAR_BODY} fill={color} {...outline} />
      <path d="M24.5 22.5 32 15.4c.9-.8 2.1-1.2 3.3-1.2H44v8.3H24.5Z" fill={WHITE} />
      <path d="M47 14.2h5c1.4 0 2.7.6 3.6 1.6l5.4 6.7H47v-8.3Z" fill={WHITE} />
      <path d="M45 24.6 40.6 30h3.2l-1.6 4.6 5.2-6.2h-3.2l1.8-3.8Z" fill={WHITE} />
      <Wheels back={22} front={64} />
    </>
  );
}

function PriceTag() {
  return (
    <g>
      <path d="M63.5 20.5C64 15 66.5 11 70.3 9.6" stroke={INK} strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path
        d="M67.5 9.5 72 4h12.5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H72l-4.5-5.5Z"
        fill={WHITE}
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="71.6" cy="9.5" r="1.3" fill={INK} />
      <text x="79.5" y="12.9" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={INK} fontFamily="inherit">
        €
      </text>
    </g>
  );
}

function Handshake() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <circle cx="101" cy="11.5" r="6" fill="#E8A87C" />
      <path d="M94 41V27a7 7 0 0 1 14 0v14Z" fill="#6E8FA8" />
      <path d="M106 24.5 114 29.5" stroke="#6E8FA8" strokeWidth="4" />
      <circle cx="129" cy="11.5" r="6" fill="#B9825C" />
      <path d="M122 41V27a7 7 0 0 1 14 0v14Z" fill="#8AC38B" />
      <path d="M124 24.5 116 29.5" stroke="#8AC38B" strokeWidth="4" />
      <circle cx="115" cy="29.6" r="2.6" fill="#D9976E" />
    </g>
  );
}

// Flat illustrations for the simulation's first choice: the cars you have, or a car you're buying from someone.
export function CarSilhouette({ variant, className }: CarSilhouetteProps) {
  if (variant === 'newCar') {
    return (
      <svg viewBox="0 0 140 46" className={className} aria-hidden focusable="false">
        <Car color="#6E8FA8" />
        <PriceTag />
        <Handshake />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 212 46" className={className} aria-hidden focusable="false">
      <g transform="translate(0 0)">
        <Car color="#2E7D32" hideFront />
      </g>
      <g transform="translate(58 0)">
        <Van />
      </g>
      <g transform="translate(128 0)">
        <ElectricCar color="#3E8E7E" />
      </g>
    </svg>
  );
}
