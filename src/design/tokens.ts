export const brand = { name: "headCount", tagline: "Invites that collect the money.", sub: "RSVPs, payments and reminders in one link." };
export type ThemeTokens = {
  label: string; emoji: string; art: string; tone: string;
  colors: { bg: string; surface: string; primary: string; onPrimary: string; secondary: string; accent: string; text: string; muted: string };
  fonts: { heading: string; body: string }; radius: string;
  /** Text colour on `secondary` / `accent` backgrounds. Those two colours are decoration only: never use them as text. */
  onSecondary?: string; onAccent?: string;
  /** Heading font only at >= this size (decorative fonts get hard to read when small). */
  headingMinPx?: number;
};
export const themes: Record<"christmas" | "black_tie" | "wedding" | "birthday", ThemeTokens> = {
  christmas: { label: "Christmas", emoji: "🎄", art: "/art/christmas.svg", tone: "warm, festive, playful",
    colors: { bg: "#FBF7F0", surface: "#FFFFFF", primary: "#8B1E2D", onPrimary: "#FFFFFF", secondary: "#1F4D3A", accent: "#D4AF37", text: "#1E1E1E", muted: "#5E5E5E" },
    fonts: { heading: "Mountains of Christmas", body: "Lora" }, radius: "16px",
    onSecondary: "#FFFFFF", onAccent: "#1E1E1E", headingMinPx: 28 },
  black_tie: { label: "Black Tie", emoji: "🥂", art: "/art/black_tie.svg", tone: "formal, elegant, concise",
    colors: { bg: "#0B0B0B", surface: "#161616", primary: "#C9A227", onPrimary: "#0B0B0B", secondary: "#F5F1E8", accent: "#C9A227", text: "#F5F1E8", muted: "#B8B2A6" },
    fonts: { heading: "Playfair Display", body: "Inter" }, radius: "4px",
    onSecondary: "#0B0B0B", onAccent: "#0B0B0B", headingMinPx: 20 },
  wedding: { label: "Wedding", emoji: "💍", art: "/art/wedding.svg", tone: "romantic, gracious",
    colors: { bg: "#FFFDFB", surface: "#FFFFFF", primary: "#5F7151", onPrimary: "#FFFFFF", secondary: "#F4E1DC", accent: "#A3B18A", text: "#2E2E2E", muted: "#5C5C5C" },
    fonts: { heading: "Cormorant Garamond", body: "Lato" }, radius: "12px",
    onSecondary: "#2E2E2E", onAccent: "#2E2E2E", headingMinPx: 22 },
  birthday: { label: "Birthday", emoji: "🎉", art: "/art/birthday.svg", tone: "fun, upbeat, emoji-friendly",
    colors: { bg: "#FFF8E7", surface: "#FFFFFF", primary: "#540D6E", onPrimary: "#FFFFFF", secondary: "#FF5DA2", accent: "#FFD23F", text: "#1F1235", muted: "#5B4F66" },
    fonts: { heading: "Fredoka", body: "Nunito" }, radius: "20px",
    onSecondary: "#1F1235", onAccent: "#1F1235", headingMinPx: 20 }, // never white on the pink (2.9:1)
};
export const appUi = { // organiser screens: neutral, so each event's theme stands out
  colors: { bg: "#F7F7F8", surface: "#FFFFFF", primary: "#1F2937", onPrimary: "#FFFFFF", success: "#15803D", warning: "#B45309", danger: "#B91C1C", text: "#111827", muted: "#6B7280", border: "#E5E7EB" },
  fonts: { heading: "Inter", body: "Inter" }, radius: "12px",
  space: { xs: "4px", sm: "8px", md: "12px", lg: "16px", xl: "24px", "2xl": "32px", "3xl": "48px" },
  type: { xs: "12px", sm: "14px", base: "16px", lg: "20px", xl: "24px", "2xl": "32px", "3xl": "40px" },
  shadow: { sm: "0 1px 2px rgba(17,24,39,.06)", md: "0 4px 16px rgba(17,24,39,.10)", sheet: "0 -8px 32px rgba(17,24,39,.18)" },
  tapMin: "44px", maxWidth: "768px",
  /** Status is never colour alone: always icon + word. */
  status: {
    paid: { icon: "✓", color: "#15803D" }, owes: { icon: "⏳", color: "#B45309" }, cash: { icon: "💶", color: "#B45309" },
    noReply: { icon: "?", color: "#6B7280" }, notGoing: { icon: "✕", color: "#6B7280" }, refund: { icon: "↩", color: "#B91C1C" },
  },
  // Outbox phone bubbles (simulated SMS / WhatsApp)
  bubbles: { sms: { bg: "#E5E5EA", text: "#111111" }, whatsapp: { bg: "#DCF8C6", text: "#111111" } },
};
