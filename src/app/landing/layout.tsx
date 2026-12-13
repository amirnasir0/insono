import type { Metadata } from "next";
import LandingTracker from "@/components/LandingTracker";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <LandingTracker />
    </>
  );
}
