import type { Metadata } from "next";
import ThankYouPage from "../thankyou/page";

export const metadata: Metadata = {
  title: "Request received",
  robots: { index: false, follow: false },
};

// Thank-you page for the lead forms. Same content as /thankyou, but its URL doesn't
// contain "thankyou", so GTM's Zoho conversion tag doesn't count the lead a second time
// (the lead form already sent its own conversion before redirecting here).
export default function RequestReceivedPage() {
  return <ThankYouPage />;
}
