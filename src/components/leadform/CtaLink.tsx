import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  href: string;
  /** When set, the CTA opens this lead form (full-page) instead of following href. */
  leadForm?: string;
  /** CTA name reported with the lead (Admin → Leads → "CTA clicked"). */
  cta: string;
  className?: string;
  children: ReactNode;
};

/** A CTA that is a normal link by default, or opens the new lead form when `leadForm` is given. */
export default function CtaLink({ href, leadForm, cta, className, children }: Props) {
  if (leadForm) {
    return (
      <button type="button" data-leadform-open={leadForm} data-leadform-cta={cta} className={className}>
        {children}
      </button>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
