import { useId } from "react";

type Layer = [color: string, share: number];

const colors = {
  espresso: "#4a2b1a",
  coffee: "#6f4527",
  milk: "#e9d9c0",
  latte: "#c79a6b",
  foam: "#fbf4e8",
  chocolate: "#5b3020",
  matcha: "#8ea75c",
  matchaMilk: "#bccb93",
  crust: "#d29a55",
  crustDark: "#a86f34",
  berry: "#56508c",
  greens: "#83a35b",
  ham: "#d98f7a"
};

/** Layers run bottom to top, roughly in the proportions the drink is poured. */
const drinks: Array<{ match: RegExp; vessel: "cup" | "demitasse" | "glass"; layers: Layer[]; ice?: boolean; whip?: boolean }> = [
  { match: /frappe|frappuccino|shake/i, vessel: "glass", layers: [[colors.chocolate, 0.18], ["#8a5a3f", 0.82]], whip: true },
  { match: /matcha|green tea/i, vessel: "glass", layers: [[colors.milk, 0.42], [colors.matchaMilk, 0.18], [colors.matcha, 0.4]], ice: true },
  { match: /iced|cold brew/i, vessel: "glass", layers: [[colors.espresso, 0.4], [colors.coffee, 0.6]], ice: true },
  { match: /cappuccino/i, vessel: "cup", layers: [[colors.espresso, 0.32], [colors.latte, 0.28], [colors.foam, 0.4]] },
  { match: /mocha|chocolate(?!.*cake)/i, vessel: "cup", layers: [[colors.chocolate, 0.24], [colors.espresso, 0.24], [colors.latte, 0.36], [colors.foam, 0.16]] },
  { match: /latte|flat white/i, vessel: "cup", layers: [[colors.espresso, 0.28], [colors.latte, 0.56], [colors.foam, 0.16]] },
  { match: /americano|brew|long black/i, vessel: "cup", layers: [[colors.espresso, 0.3], [colors.coffee, 0.64], ["#a9744a", 0.06]] },
  { match: /espresso|ristretto/i, vessel: "demitasse", layers: [[colors.espresso, 0.8], ["#b9834f", 0.2]] }
];

const vessels = {
  cup: { body: "M34 24H86L81 66Q80 74 72 74H48Q40 74 39 66Z", top: 28, bottom: 74, handle: "M85 34H92Q100 34 99 43T86 56" },
  demitasse: { body: "M42 40H78L75 66Q74 74 67 74H53Q46 74 45 66Z", top: 45, bottom: 74, handle: "M77 47H83Q89 47 88 53T76 62" },
  glass: { body: "M40 14H80L75 70Q74 76 68 76H52Q46 76 45 70Z", top: 20, bottom: 76, handle: "" }
};

function Drink({ drink }: { drink: (typeof drinks)[number] }) {
  const clip = useId();
  const vessel = vessels[drink.vessel];
  const height = vessel.bottom - vessel.top;
  let filled = 0;

  return (
    <>
      <clipPath id={clip}>
        <path d={vessel.body} />
      </clipPath>
      {vessel.handle ? <path d={vessel.handle} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /> : null}
      <g clipPath={`url(#${clip})`}>
        {drink.layers.map(([color, share], index) => {
          filled += share;
          return <rect key={index} x="30" y={vessel.bottom - filled * height} width="60" height={share * height + 0.5} fill={color} />;
        })}
        {drink.ice ? (
          <g fill="#fff" fillOpacity="0.32" stroke="#fff" strokeOpacity="0.55">
            <rect x="47" y="24" width="12" height="12" rx="2" transform="rotate(-12 53 30)" />
            <rect x="61" y="29" width="12" height="12" rx="2" transform="rotate(16 67 35)" />
            <rect x="50" y="41" width="11" height="11" rx="2" transform="rotate(8 55 46)" />
          </g>
        ) : null}
      </g>
      {drink.whip ? <path d="M41 17Q40 9 48 9Q50 2 58 4Q66 0 70 8Q80 8 79 17Z" fill={colors.foam} /> : null}
      <path d={vessel.body} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      {drink.vessel === "glass" ? null : <path d="M32 81H88" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />}
    </>
  );
}

function Food({ name }: { name: string }) {
  if (/croissant/i.test(name)) {
    return (
      <g stroke={colors.crustDark} strokeWidth="2" strokeLinejoin="round" fill={colors.crust}>
        <path d="M22 62Q18 34 44 25Q60 18 76 25Q102 34 98 62Q96 68 90 62Q80 48 60 48T30 62Q24 68 22 62Z" />
        <path d="M44 25Q42 40 48 50M76 25Q78 40 72 50M28 39Q32 48 38 54M92 39Q88 48 82 54" fill="none" />
      </g>
    );
  }

  if (/muffin|cupcake/i.test(name)) {
    return (
      <g strokeLinejoin="round" strokeWidth="2">
        <path d="M40 46H80L75 76H45Z" fill="#e6d3b4" stroke="currentColor" />
        <path d="M50 48L52 74M60 48V74M70 48L68 74" stroke={colors.crustDark} strokeOpacity="0.5" />
        <path d="M34 48Q28 36 40 30Q44 16 60 16T80 30Q92 36 86 48Z" fill={colors.crust} stroke={colors.crustDark} />
        <g fill={colors.berry}>
          <circle cx="50" cy="32" r="3.6" />
          <circle cx="64" cy="26" r="3.6" />
          <circle cx="73" cy="38" r="3.6" />
          <circle cx="58" cy="41" r="3" />
        </g>
      </g>
    );
  }

  if (/cake|brownie|slice/i.test(name)) {
    return (
      <g strokeLinejoin="round">
        <path d="M26 40L92 28V62L26 74Z" fill="#7a4630" />
        <path d="M26 50L92 38V43L26 55Z" fill={colors.milk} />
        <path d="M26 62L92 50V54L26 66Z" fill={colors.milk} />
        <path d="M26 40Q48 18 92 28L26 40Z" fill={colors.chocolate} />
        <path d="M26 40L92 28V34Q88 40 84 35T74 38T62 40T50 43T38 45T26 46Z" fill={colors.chocolate} />
        <path d="M26 40Q48 18 92 28V62L26 74Z" fill="none" stroke="currentColor" strokeWidth="2.5" />
      </g>
    );
  }

  if (/sandwich|toast|panini|bagel/i.test(name)) {
    return (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M26 30L60 18L94 30L60 42Z" fill={colors.crust} stroke={colors.crustDark} strokeWidth="2" />
        <path d="M26 34L60 46L94 34V39L60 51L26 39Z" fill={colors.greens} />
        <path d="M26 41L60 53L94 41V46L60 58L26 46Z" fill={colors.ham} />
        <path d="M26 48L60 60L94 48V52L60 64L26 52Z" fill={colors.milk} />
        <path d="M26 54L60 66L94 54V62L60 74L26 62Z" fill={colors.crust} stroke={colors.crustDark} strokeWidth="2" />
        <path d="M60 8V30" stroke="currentColor" strokeWidth="2.5" />
      </g>
    );
  }

  return (
    <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M24 66H96M32 66Q32 36 60 36T88 66" />
      <circle cx="60" cy="31" r="4" />
    </g>
  );
}

/** Drawn stand-in for menu items without a photo. Drinks show how they are layered. */
export function ProductArt({ name, className }: { name: string; className?: string }) {
  const drink = /cake|muffin|croissant|sandwich|brownie/i.test(name) ? undefined : drinks.find((entry) => entry.match.test(name));

  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      {drink ? <Drink drink={drink} /> : <Food name={name} />}
    </svg>
  );
}
