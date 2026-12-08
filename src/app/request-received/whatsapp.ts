export const WA_NUMBER = "916204260510";

export function waLink(text: string) {
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function formatINR(n: number) {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}
