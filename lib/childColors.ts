/**
 * One colour per child, used on every parent page (dashboard chips, bag,
 * messages, consent) so a parent with 2+ children can tell at a glance whose
 * item it is. Children are ordered by name, so the colour stays stable.
 */
export interface ChildColor {
  /** soft background */
  bg: string;
  /** strong text / accent */
  fg: string;
  /** border */
  border: string;
  /** solid dot / avatar */
  dot: string;
}

const PALETTE: ChildColor[] = [
  { bg: "#F1EBFF", fg: "#5B21B6", border: "#D9CFF5", dot: "#7C3AED" }, // ungu
  { bg: "#E0F2FE", fg: "#075985", border: "#BAE6FD", dot: "#0284C7" }, // biru
  { bg: "#FEF3C7", fg: "#92400E", border: "#FDE68A", dot: "#D97706" }, // kuning
  { bg: "#DCFCE7", fg: "#166534", border: "#BBF7D0", dot: "#16A34A" }, // hijau
  { bg: "#FCE7F3", fg: "#9D174D", border: "#FBCFE8", dot: "#DB2777" }, // merah jambu
];

export function childColor(index: number): ChildColor {
  return PALETTE[((index % PALETTE.length) + PALETTE.length) % PALETTE.length];
}

/** First name for compact chips: "Aisyah Sofea binti Hafiz" → "Aisyah Sofea". */
export function shortName(fullName: string): string {
  const cut = fullName.split(/\s+(?:bin|binti|bt|b\.|a\/l|a\/p)\s+/i)[0];
  return cut.trim() || fullName;
}
