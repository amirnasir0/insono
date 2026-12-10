// Hero "areas we serve" for the Kolkata landing pages: one short line on mobile, all areas
// as pills on desktop. The hero renders its subtitle inside a <p>, so spans only.
const HERO_AREAS = [
  "Garia", "Jadavpur", "Tollygunge", "Behala", "Kasba", "Ballygunge", "Gariahat",
  "Park Street", "Salt Lake", "New Town", "Dum Dum", "Howrah", "Sonarpur",
];

export default function HeroAreas() {
  return (
    <>
      <span className="lg:hidden block text-sm text-[#0D2240]">
        📍 <b>Serving</b> Garia, Jadavpur, Salt Lake &amp; Howrah
      </span>
      <span className="hidden lg:block text-xs font-bold uppercase tracking-widest text-[#0D2240] mb-2">Areas we serve in Kolkata</span>
      <span className="hidden lg:flex flex-wrap justify-start gap-1.5">
        {HERO_AREAS.map((a) => (
          <span key={a} className="rounded-full border border-[#023784]/20 bg-[#f4f8ff] px-2.5 py-1 text-xs font-medium text-[#023784]">
            {a}
          </span>
        ))}
      </span>
    </>
  );
}
