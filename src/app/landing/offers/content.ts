// Display & social ad pages (/landing/offers/<slug>): 4 angles × 2 audiences.
//  - "self":   written to the person with hearing loss ("you")
//  - "parent": written to a son or daughter buying for a parent ("your mother or father")
// Personas behind the copy (for the team, not shown on the page):
//  offer         Retired, 60–70, on a pension, compares prices, afraid of being overcharged.
//  invisible     Working or socially active, 45–60, embarrassed to wear something visible.
//  german        Quality-minded, 55–70, trusts German engineering, wants something that lasts.
//  rechargeable  Phone user, 50–65, WhatsApp/video calls, hates fiddly tiny batteries.
// Copy: wrap a phrase in ==double equals== to show it with a highlighter background.
// Rules: no trial claims (we don't offer one), only real offers (up to ₹31,500 off, price
// match guarantee, 0% EMI, free home visit, free hearing test), no invented testimonials.

export type Angle = "offer" | "invisible" | "german" | "rechargeable";
export type Audience = "self" | "parent";

export interface LadderFilter {
  brands: string[];
  shapes?: string[];
  technology?: string[];
}

export interface OfferPage {
  slug: string;
  angle: Angle;
  audience: Audience;
  metaTitle: string;
  metaDescription: string;
  title: string;
  subtitle: string;
  heroImage: string;
  bullets: { icon: string; text: string }[];
  /** "Does this sound familiar?" */
  painTitle: string;
  pains: string[];
  painText: string;
  solutionTitle: string;
  solutionText: string;
  benefits: { icon: string; title: string; text: string }[];
  productsHeading: string;
  products: LadderFilter;
  faqs: { q: string; a: string }[];
  finalTitle: string;
}

const ALL_BRANDS = ["Signia", "Phonak", "Oticon", "Widex", "ReSound", "Starkey"];

const OFFER_BULLET = { icon: "💰", text: "Save <b class='text-red-600'>up to ₹31,500</b> + <b>price match guarantee</b>" };
const EMI_BULLET = { icon: "💳", text: "<b>0% EMI</b> options on selected models" };
const HOME_BULLET = { icon: "🏠", text: "<b>Free hearing test</b> at home or at a clinic near you" };

const COMMON_FAQS = [
  {
    q: "Is the hearing test really free?",
    a: "Yes. The hearing test and the consultation with a certified audiologist are free, with no obligation to buy. You can have it at an Insono clinic or at home.",
  },
  {
    q: "Do you offer home visits?",
    a: "Yes. Our audiologist can visit your home for a free hearing test and consultation, which is ideal for elderly people or anyone who finds travelling difficult.",
  },
  {
    q: "What is the price match guarantee?",
    a: "If you find the same hearing aid model at a lower price from an authorised seller, tell us and we will match it.",
  },
  {
    q: "Is EMI available?",
    a: "Yes, 0% EMI options are available on selected models, so you can spread the cost into easy monthly payments.",
  },
];

export const OFFER_PAGES: OfferPage[] = [
  // ── 1. Discount / best price ───────────────────────────────────────────────
  {
    slug: "hearing-aid-offer",
    angle: "offer",
    audience: "self",
    metaTitle: "Hearing Aid Offers – Up to ₹31,500 Off + Price Match | Insono Hearing",
    metaDescription:
      "Branded hearing aids from Signia, Phonak, Oticon, Widex & more at up to ₹31,500 off, with a price match guarantee, 0% EMI and a free hearing test at home.",
    title: "Hearing aids at up to ₹31,500 off, with a price match guarantee",
    subtitle: "Branded hearing aids from ₹15,000. Free hearing test at home or at a clinic.",
    heroImage: "/signia_bct2.png",
    bullets: [OFFER_BULLET, EMI_BULLET, HOME_BULLET],
    painTitle: "Does this sound familiar?",
    pains: [
      "You know you need a hearing aid, but the prices you were quoted felt too high",
      "You worry you will pay more than someone else for the same model",
      "You don't want to be pushed into the most expensive option",
      "You keep asking people to repeat themselves, and it is getting tiring",
    ],
    painText:
      "You are not alone. Most people we meet put off buying a hearing aid for years because of price. The good news: ==you don't need the most expensive model to hear clearly again==, and ==you shouldn't pay more than the best price available==.",
    solutionTitle: "How we keep your hearing aid affordable",
    solutionText:
      "We work with every major brand, so our audiologist can show you models across budgets and ==recommend what your hearing actually needs, not the most expensive one==.",
    benefits: [
      { icon: "💰", title: "Up to ₹31,500 off", text: "Current offers on branded hearing aids from Signia, Phonak, Oticon, Widex and more." },
      { icon: "🤝", title: "Price match guarantee", text: "Found the same model cheaper at an authorised seller? We'll match it." },
      { icon: "💳", title: "0% EMI", text: "Spread the cost into easy monthly payments on selected models." },
      { icon: "🩺", title: "Honest advice", text: "A certified audiologist recommends the right model for your hearing and budget." },
    ],
    productsHeading: "Hearing aid prices: lowest first",
    products: { brands: ALL_BRANDS },
    faqs: [
      {
        q: "What is the price of a hearing aid?",
        a: "Branded digital hearing aids start from around ₹15,000 per ear. Prices go up with features such as rechargeable batteries, Bluetooth and invisible designs. Our audiologist will show you options that fit your hearing and your budget.",
      },
      {
        q: "Are cheaper hearing aids good enough?",
        a: "For many people, yes. Entry-level digital hearing aids from good brands make speech much clearer. Premium models add comfort features. A hearing test tells us what you really need.",
      },
      ...COMMON_FAQS,
    ],
    finalTitle: "Check today's best price for your hearing",
  },
  {
    slug: "hearing-aid-offer-for-parents",
    angle: "offer",
    audience: "parent",
    metaTitle: "Hearing Aids for Parents – Up to ₹31,500 Off + Free Home Visit | Insono",
    metaDescription:
      "Get your mother or father branded hearing aids at up to ₹31,500 off, with a price match guarantee, 0% EMI and a free hearing test at home.",
    title: "Get your parents the hearing aid they need, at up to ₹31,500 off",
    subtitle: "Free hearing test at their home. Branded hearing aids from ₹15,000.",
    heroImage: "/signia_bct2.png",
    bullets: [OFFER_BULLET, { icon: "🏠", text: "<b>Free home visit</b> by a certified audiologist" }, EMI_BULLET],
    painTitle: "Is this happening at home?",
    pains: [
      "The TV volume keeps going up, and the family has to shout",
      "Your mother or father pretends to follow the conversation, but misses most of it",
      "They miss your phone calls or mishear what you say",
      "They refuse a hearing aid because they think it's too expensive",
    ],
    painText:
      "Many parents say no to a hearing aid because of the price, or because they don't want to trouble anyone with clinic visits. ==We can bring the hearing test to their home==, and ==find a model that fits the family budget==.",
    solutionTitle: "A simple, affordable way to help them hear again",
    solutionText:
      "Our audiologist visits your parent at home, tests their hearing for free, and ==shows you models across budgets from every major brand==. You decide together, with no pressure.",
    benefits: [
      { icon: "🏠", title: "Free home visit", text: "No travel, no waiting rooms. The hearing test happens at home." },
      { icon: "💰", title: "Up to ₹31,500 off", text: "Current offers on Signia, Phonak, Oticon, Widex and more." },
      { icon: "🤝", title: "Price match guarantee", text: "Found the same model cheaper at an authorised seller? We'll match it." },
      { icon: "💳", title: "0% EMI", text: "Easy monthly payments on selected models." },
    ],
    productsHeading: "Hearing aid prices: lowest first",
    products: { brands: ALL_BRANDS },
    faqs: [
      {
        q: "How much does a hearing aid cost for an elderly parent?",
        a: "Branded digital hearing aids start from around ₹15,000 per ear. Our audiologist recommends a model based on your parent's hearing test, lifestyle and your budget.",
      },
      {
        q: "My parent refuses to wear a hearing aid. What can we do?",
        a: "This is very common. A free home test helps them understand their hearing without pressure, and modern hearing aids are small and comfortable. Many parents change their mind once they hear the difference.",
      },
      ...COMMON_FAQS,
    ],
    finalTitle: "Book a free home hearing test for your parent",
  },

  // ── 2. Invisible + clear sound ─────────────────────────────────────────────
  {
    slug: "invisible-hearing-aids",
    angle: "invisible",
    audience: "self",
    metaTitle: "Invisible Hearing Aids with Clear Sound – Best Price | Insono Hearing",
    metaDescription:
      "Invisible hearing aids that sit inside the ear canal: clear sound, nobody notices. Signia, Phonak, Oticon & more at up to ₹31,500 off, with 0% EMI and a free hearing test.",
    title: "Invisible hearing aids: clear sound that nobody else will notice",
    subtitle: "Tiny hearing aids that sit inside your ear canal. Free hearing test at home or at a clinic.",
    heroImage: "/signia-silk-ix-hero.png",
    bullets: [
      { icon: "👂", text: "<b>Sits inside the ear canal</b>: hard for others to see" },
      OFFER_BULLET,
      HOME_BULLET,
    ],
    painTitle: "Does this sound familiar?",
    pains: [
      "You avoid hearing aids because you don't want people to notice",
      "You nod along in meetings or family gatherings without catching every word",
      "Restaurants and busy rooms make conversations hard to follow",
      "You feel left out when everyone laughs and you missed the joke",
    ],
    painText:
      "Hearing aids have changed. The newest models are so small they fit inside your ear canal, and ==most people around you will never know you're wearing one==. You get clear speech back without anyone noticing.",
    solutionTitle: "Small enough to hide, smart enough to hear clearly",
    solutionText:
      "Invisible hearing aids (IIC, CIC and ITC styles) are made to sit deep in the ear. ==Modern digital processing reduces background noise so voices stay clear==, even in busy places.",
    benefits: [
      { icon: "🙈", title: "Practically invisible", text: "Sits inside the ear canal, so it's hard for others to see." },
      { icon: "🗣️", title: "Clear speech", text: "Digital noise reduction keeps voices clear in busy places." },
      { icon: "🎯", title: "Comfortable fit", text: "Our audiologist chooses the right size and style for your ear." },
      { icon: "💰", title: "Best price", text: "Up to ₹31,500 off, price match guarantee and 0% EMI." },
    ],
    productsHeading: "Invisible hearing aids: lowest price first",
    products: { brands: ALL_BRANDS, shapes: ["IIC", "CIC", "ITC"] },
    faqs: [
      {
        q: "Are invisible hearing aids really invisible?",
        a: "Invisible-in-canal (IIC) and completely-in-canal (CIC) hearing aids sit deep inside the ear canal, so most people won't notice them. How hidden they are depends on the shape of your ear.",
      },
      {
        q: "Are invisible hearing aids right for me?",
        a: "They suit many people with mild to moderate hearing loss. Your ear canal size and hearing level matter, so a free hearing test tells us whether an invisible model is right for you.",
      },
      {
        q: "What is the price of invisible hearing aids?",
        a: "Invisible and in-canal models start from around ₹16,500 per ear and go up with features. Our audiologist will share current offers.",
      },
      ...COMMON_FAQS,
    ],
    finalTitle: "Find out if invisible hearing aids are right for you",
  },
  {
    slug: "invisible-hearing-aids-for-parents",
    angle: "invisible",
    audience: "parent",
    metaTitle: "Invisible Hearing Aids for Parents – Free Home Test | Insono Hearing",
    metaDescription:
      "Invisible hearing aids your mother or father will actually wear. Clear sound, nobody notices. Free hearing test at home, up to ₹31,500 off and 0% EMI.",
    title: "Invisible hearing aids your mother or father will actually wear",
    subtitle: "Tiny hearing aids that hide inside the ear. Free hearing test at their home.",
    heroImage: "/signia-silk-ix-hero.png",
    bullets: [
      { icon: "👂", text: "<b>Hides inside the ear</b>: nobody will notice" },
      { icon: "🏠", text: "<b>Free home visit</b> by a certified audiologist" },
      OFFER_BULLET,
    ],
    painTitle: "Is this your parent?",
    pains: [
      "They know they can't hear well, but refuse a hearing aid because 'people will see it'",
      "They have stopped joining family conversations",
      "They feel embarrassed asking everyone to repeat themselves",
      "Relatives have noticed and keep asking you to do something",
    ],
    painText:
      "The most common reason parents refuse a hearing aid is how it looks. Invisible hearing aids solve that: ==they sit inside the ear canal, so friends and relatives won't notice them==.",
    solutionTitle: "A hearing aid they won't be embarrassed to wear",
    solutionText:
      "Our audiologist visits your parent at home, tests their hearing for free and ==checks whether an invisible model suits their ears==. Clear sound, no visible device.",
    benefits: [
      { icon: "🙈", title: "Nobody will notice", text: "Sits inside the ear canal, out of sight." },
      { icon: "🗣️", title: "Clear conversations", text: "Speech becomes clearer at home, on the phone and at family events." },
      { icon: "🏠", title: "Free home visit", text: "The hearing test happens at home, with no travel." },
      { icon: "💰", title: "Best price", text: "Up to ₹31,500 off, price match guarantee and 0% EMI." },
    ],
    productsHeading: "Invisible hearing aids: lowest price first",
    products: { brands: ALL_BRANDS, shapes: ["IIC", "CIC", "ITC"] },
    faqs: [
      {
        q: "Are invisible hearing aids easy for elderly people to use?",
        a: "Many are. Some invisible models are very small, so our audiologist also checks how easy they are for your parent to handle, and suggests a slightly larger in-ear style if that's easier.",
      },
      {
        q: "Will an invisible hearing aid work for my parent's hearing loss?",
        a: "Invisible models suit mild to moderate hearing loss and depend on the size of the ear canal. A free hearing test at home tells us if it's the right choice.",
      },
      ...COMMON_FAQS,
    ],
    finalTitle: "Book a free home hearing test for your parent",
  },

  // ── 3. German technology ───────────────────────────────────────────────────
  {
    slug: "german-hearing-aids",
    angle: "german",
    audience: "self",
    metaTitle: "German Hearing Aids – Signia at the Best Price | Insono Hearing",
    metaDescription:
      "German-engineered Signia hearing aids at the best price: up to ₹31,500 off, price match guarantee, 0% EMI and a free hearing test at home or at a clinic.",
    title: "German-engineered Signia hearing aids, now at the best price",
    subtitle: "Signia is engineered in Germany. Free hearing test at home or at a clinic.",
    heroImage: "/signia_bct2.png",
    bullets: [
      { icon: "🇩🇪", text: "<b>Signia</b>: German engineering, trusted worldwide" },
      OFFER_BULLET,
      HOME_BULLET,
    ],
    painTitle: "Is this what you're looking for?",
    pains: [
      "You want a hearing aid that lasts for years, not a cheap one that breaks",
      "You've heard of German quality and want that for your hearing",
      "You want natural sound, including your own voice",
      "You want a trusted brand with proper service and warranty",
    ],
    painText:
      "Signia is one of the world's leading hearing aid brands, engineered in Germany. Its hearing aids are ==known for natural sound and reliable build==, and ==we offer them at the best price with full warranty and aftercare==.",
    solutionTitle: "Why people choose German-engineered Signia",
    solutionText:
      "From affordable everyday models to premium rechargeable ones, ==every Signia hearing aid is fitted and fine-tuned by a certified audiologist== so it sounds natural to you.",
    benefits: [
      { icon: "🇩🇪", title: "German engineering", text: "Signia hearing aids are designed and engineered in Germany." },
      { icon: "🔊", title: "Natural sound", text: "Clear speech and a natural-sounding own voice." },
      { icon: "🛡️", title: "Warranty & service", text: "Manufacturer warranty plus aftercare from our audiologists." },
      { icon: "💰", title: "Best price", text: "Up to ₹31,500 off, price match guarantee and 0% EMI." },
    ],
    productsHeading: "Signia hearing aid prices: lowest first",
    products: { brands: ["Signia"] },
    faqs: [
      {
        q: "Which hearing aid brand is German?",
        a: "Signia hearing aids are engineered in Germany. Signia is one of the world's leading hearing aid brands, with models from affordable everyday hearing aids to premium rechargeable ones.",
      },
      {
        q: "What is the price of Signia hearing aids?",
        a: "Signia hearing aids start from around ₹19,000 per ear and go up with features such as rechargeable batteries and Bluetooth. Our audiologist will share current offers.",
      },
      ...COMMON_FAQS,
    ],
    finalTitle: "Check today's best price on Signia",
  },
  {
    slug: "german-hearing-aids-for-parents",
    angle: "german",
    audience: "parent",
    metaTitle: "German Hearing Aids for Parents – Signia, Free Home Test | Insono",
    metaDescription:
      "Give your mother or father German-engineered Signia hearing aids at the best price. Free hearing test at home, up to ₹31,500 off, price match guarantee and 0% EMI.",
    title: "Give your parents German-engineered hearing, at the best price",
    subtitle: "Signia hearing aids, engineered in Germany. Free hearing test at their home.",
    heroImage: "/signia_bct2.png",
    bullets: [
      { icon: "🇩🇪", text: "<b>Signia</b>: German engineering, built to last" },
      { icon: "🏠", text: "<b>Free home visit</b> by a certified audiologist" },
      OFFER_BULLET,
    ],
    painTitle: "You want the best for your parents",
    pains: [
      "You want a reliable hearing aid, not one that needs repairs every few months",
      "You want a trusted brand with proper warranty and service",
      "You want your parent to hear clearly and naturally, without fuss",
      "You want someone to look after fitting and follow-ups for them",
    ],
    painText:
      "Signia is engineered in Germany and trusted around the world. We bring the hearing test to your parent's home, ==fit the hearing aid properly and take care of follow-ups==, at the best price.",
    solutionTitle: "German quality, with care at home",
    solutionText:
      "Our audiologist tests your parent's hearing at home for free, ==recommends the right Signia model and budget==, then fits and fine-tunes it so it feels natural.",
    benefits: [
      { icon: "🇩🇪", title: "German engineering", text: "Reliable Signia hearing aids, built to last." },
      { icon: "🏠", title: "Free home visit", text: "Hearing test and consultation at home." },
      { icon: "🛡️", title: "Warranty & aftercare", text: "Manufacturer warranty plus follow-ups from our team." },
      { icon: "💰", title: "Best price", text: "Up to ₹31,500 off, price match guarantee and 0% EMI." },
    ],
    productsHeading: "Signia hearing aid prices: lowest first",
    products: { brands: ["Signia"] },
    faqs: [
      {
        q: "Are Signia hearing aids good for elderly people?",
        a: "Yes. Signia has models from easy-to-use everyday hearing aids to rechargeable ones with no tiny batteries to change. Our audiologist suggests the model that's easiest for your parent.",
      },
      {
        q: "What is the price of Signia hearing aids?",
        a: "Signia hearing aids start from around ₹19,000 per ear. Our audiologist shares current offers after the free hearing test.",
      },
      ...COMMON_FAQS,
    ],
    finalTitle: "Book a free home hearing test for your parent",
  },

  // ── 4. Rechargeable + Bluetooth ───────────────────────────────────────────
  {
    slug: "rechargeable-hearing-aids",
    angle: "rechargeable",
    audience: "self",
    metaTitle: "Rechargeable Bluetooth Hearing Aids – Best Price | Insono Hearing",
    metaDescription:
      "Rechargeable hearing aids with Bluetooth: charge overnight, take phone calls in your ears. Signia, Phonak, Oticon & more at up to ₹31,500 off, 0% EMI and a free hearing test.",
    title: "Rechargeable hearing aids that take your phone calls",
    subtitle: "Charge overnight, hear all day, and stream calls straight to your ears.",
    heroImage: "/phonak-infinio-hero.webp",
    bullets: [
      { icon: "🔋", text: "<b>Rechargeable</b>: no tiny batteries to change" },
      { icon: "📱", text: "<b>Bluetooth</b> calls, WhatsApp & music in your ears" },
      OFFER_BULLET,
    ],
    painTitle: "Does this sound familiar?",
    pains: [
      "Phone calls are hard: you put people on speaker or ask them to repeat",
      "You struggle to follow WhatsApp video calls with family",
      "Changing tiny hearing aid batteries is fiddly and they run out at the wrong time",
      "You want to hear the TV and music without turning the volume up",
    ],
    painText:
      "Modern rechargeable hearing aids connect to your phone by Bluetooth. ==Calls, video calls and music go straight to your ears==, and you simply charge them overnight like a phone.",
    solutionTitle: "Your hearing aid, connected to your phone",
    solutionText:
      "Rechargeable Bluetooth hearing aids from Signia, Phonak, Oticon and more. ==Our audiologist sets them up with your phone== and shows you how to use them.",
    benefits: [
      { icon: "🔋", title: "Charge overnight", text: "Put them in the charger at night and wear them all day." },
      { icon: "📞", title: "Calls in your ears", text: "Phone and WhatsApp calls stream straight to your hearing aids." },
      { icon: "📱", title: "App control", text: "Change volume and settings from your phone." },
      { icon: "💰", title: "Best price", text: "Up to ₹31,500 off, price match guarantee and 0% EMI." },
    ],
    productsHeading: "Rechargeable Bluetooth hearing aids: lowest price first",
    products: { brands: ALL_BRANDS, technology: ["Rechargeable", "Bluetooth"] },
    faqs: [
      {
        q: "Do rechargeable hearing aids work with my phone?",
        a: "Most rechargeable models connect to Android phones and iPhones by Bluetooth, so calls and audio stream straight to your hearing aids. Our audiologist checks compatibility with your phone.",
      },
      {
        q: "How long does the charge last?",
        a: "Rechargeable hearing aids are designed to last a full day on an overnight charge. Battery life depends on the model and on how much you stream.",
      },
      {
        q: "What is the price of rechargeable Bluetooth hearing aids?",
        a: "Rechargeable Bluetooth models start from around ₹27,500 per ear and go up with features. Our audiologist will share current offers.",
      },
      ...COMMON_FAQS,
    ],
    finalTitle: "Check today's best price on rechargeable hearing aids",
  },
  {
    slug: "rechargeable-hearing-aids-for-parents",
    angle: "rechargeable",
    audience: "parent",
    metaTitle: "Rechargeable Hearing Aids for Parents – No Batteries | Insono Hearing",
    metaDescription:
      "Rechargeable Bluetooth hearing aids so your parents never miss your call. No tiny batteries, calls in their ears. Free home hearing test, up to ₹31,500 off, 0% EMI.",
    title: "Rechargeable hearing aids, so your parents never miss your call",
    subtitle: "No tiny batteries. Your calls go straight to their ears. Free hearing test at home.",
    heroImage: "/phonak-infinio-hero.webp",
    bullets: [
      { icon: "🔋", text: "<b>Rechargeable</b>: no tiny batteries for them to change" },
      { icon: "📞", text: "<b>Your calls</b> stream straight to their hearing aids" },
      { icon: "🏠", text: "<b>Free home visit</b> by a certified audiologist" },
    ],
    painTitle: "Is this happening with your parents?",
    pains: [
      "They miss your calls, or can't hear you properly on the phone",
      "Video calls with the grandchildren are frustrating for everyone",
      "Changing tiny batteries is hard for their fingers and eyes",
      "Their old hearing aid keeps running out of battery",
    ],
    painText:
      "Rechargeable hearing aids are much easier for parents: they just place them in the charger at night. With Bluetooth, ==your calls go straight to their ears==, so they hear you clearly.",
    solutionTitle: "Easy for them, reassuring for you",
    solutionText:
      "Our audiologist visits your parent at home, tests their hearing for free and ==sets up a rechargeable hearing aid with their phone==, then shows them how simple it is to use.",
    benefits: [
      { icon: "🔋", title: "No batteries to change", text: "Charge overnight, wear all day." },
      { icon: "📞", title: "Hear your calls clearly", text: "Phone and video calls stream to their hearing aids." },
      { icon: "🏠", title: "Free home visit", text: "Test, setup and training at home." },
      { icon: "💰", title: "Best price", text: "Up to ₹31,500 off, price match guarantee and 0% EMI." },
    ],
    productsHeading: "Rechargeable Bluetooth hearing aids: lowest price first",
    products: { brands: ALL_BRANDS, technology: ["Rechargeable", "Bluetooth"] },
    faqs: [
      {
        q: "Are rechargeable hearing aids easy for elderly people?",
        a: "Yes, usually easier than battery models: there are no tiny batteries to change. They just place the hearing aids in the charger at night.",
      },
      {
        q: "Will it work with my parent's phone?",
        a: "Most rechargeable models connect to Android phones and iPhones by Bluetooth. Our audiologist checks their phone and sets everything up during the visit.",
      },
      ...COMMON_FAQS,
    ],
    finalTitle: "Book a free home hearing test for your parent",
  },
];

export const OFFER_PAGE_SLUGS = OFFER_PAGES.map((p) => p.slug);
export const getOfferPage = (slug: string) => OFFER_PAGES.find((p) => p.slug === slug);
