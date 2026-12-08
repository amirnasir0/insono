// Types for window.LeadForm, provided by /public/lf/embed.js.
import type { FormConfig } from "./config";

type LeadFormDesign = { id: string; name: string; config: FormConfig };

declare global {
  interface Window {
    LeadForm?: {
      ready: boolean;
      version: string;
      open: (formId: string, options?: { cta?: string; redirectUrl?: string }) => void;
      close: () => void;
      getTracking: () => Record<string, string>;
      prefetch: (formId: string) => Promise<LeadFormDesign>;
      preview: (container: HTMLElement, design: LeadFormDesign) => { update: (design: LeadFormDesign) => void };
    };
  }
}

export {};
