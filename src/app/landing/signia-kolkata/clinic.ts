// Kolkata clinic details (confirmed by the owner, Dec 2026).
const ADDRESS_QUERY = "Insono Hearing Solutions, P-515 Raja Subodh Chandra Mallick Rd, Garia, Kolkata 700084";

export const KOLKATA_CLINIC = {
  name: "Insono Hearing — Garia, Kolkata",
  addressLines: [
    "Acoustic Hearing Solution, P-515, Raja Subodh Chandra Mallick Rd,",
    "Kanungo Park, Garia, Kolkata, West Bengal 700084",
  ],
  street: "Acoustic Hearing Solution, P-515, Raja Subodh Chandra Mallick Rd, opp. Sreeleathers, Kanungo Park, Garia",
  locality: "Kolkata",
  region: "West Bengal",
  postalCode: "700084",
  landmark: "Opposite Sreeleathers, Kanungo Park, Garia",
  hours: "Open until 7 PM",
  phoneE164: "+918047285555",
  phoneDisplay: "080 4728 5555",
  directionsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS_QUERY)}`,
};

/** South Kolkata neighbourhoods around Garia. */
export const AREAS_NEAR = [
  "Garia",
  "New Garia",
  "Jadavpur",
  "Tollygunge",
  "Bansdroni",
  "Naktala",
  "Patuli",
  "Santoshpur",
  "Kasba",
  "Sonarpur",
  "Narendrapur",
  "Rajpur",
  "Baruipur",
  "Behala",
];

/** Rest of Kolkata. */
export const AREAS_CITY = [
  "Gariahat",
  "Ballygunge",
  "Bhawanipur",
  "Kalighat",
  "Park Street",
  "Salt Lake",
  "New Town",
  "Dum Dum",
  "Howrah",
];
