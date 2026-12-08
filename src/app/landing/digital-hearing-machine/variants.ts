// Hero headline variants for Google Display ads. Each ad links to
// /landing/digital-hearing-machine?type=<key>; no (or an unknown) type shows "default".
export const HERO_VARIANTS = {
  default: {
    title: "Digital Hearing Aids from Signia & Phonak",
    subtitle: "Invisible, rechargeable and powerful digital hearing machines with best price, warranty and a free hearing test.",
  },
  invisible: {
    title: "Invisible Hearing Aids from Signia & Phonak",
    subtitle: "Tiny digital hearing aids that sit inside the ear, so no one notices them. Free hearing test and best price.",
  },
  rechargeable: {
    title: "Rechargeable Hearing Aids from Signia & Phonak",
    subtitle: "No more tiny batteries. Charge overnight and hear clearly all day. Free hearing test and best price.",
  },
  powerful: {
    title: "Powerful Digital Hearing Aids from Signia & Phonak",
    subtitle: "Clear speech even with severe hearing loss, with powerful Signia & Phonak models. Free hearing test and best price.",
  },
  german: {
    title: "German Hearing Aids by Signia, plus Swiss Phonak",
    subtitle: "German-engineered Signia and Swiss-made Phonak digital hearing aids. Free hearing test and best price.",
  },
} as const;

export type HeroVariant = keyof typeof HERO_VARIANTS;
export const VARIANT_KEYS = Object.keys(HERO_VARIANTS) as HeroVariant[];
