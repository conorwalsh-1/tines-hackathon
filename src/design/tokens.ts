export const brand = { name: "headCount", tagline: "Invites that collect the money." };
export type ThemeTokens = {
  label: string; emoji: string; art: string; tone: string;
  colors: { bg: string; surface: string; primary: string; onPrimary: string; secondary: string; accent: string; text: string; muted: string };
  fonts: { heading: string; body: string }; radius: string;
};
export const themes: Record<"christmas" | "black_tie" | "wedding" | "birthday", ThemeTokens> = {
  christmas: { label: "Christmas", emoji: "🎄", art: "/art/christmas.svg", tone: "warm, festive, playful",
    colors: { bg: "#FBF7F0", surface: "#FFFFFF", primary: "#8B1E2D", onPrimary: "#FFFFFF", secondary: "#1F4D3A", accent: "#D4AF37", text: "#1E1E1E", muted: "#5E5E5E" },
    fonts: { heading: "Mountains of Christmas", body: "Lora" }, radius: "16px" },
  black_tie: { label: "Black Tie", emoji: "🥂", art: "/art/black_tie.svg", tone: "formal, elegant, concise",
    colors: { bg: "#0B0B0B", surface: "#161616", primary: "#C9A227", onPrimary: "#0B0B0B", secondary: "#F5F1E8", accent: "#C9A227", text: "#F5F1E8", muted: "#B8B2A6" },
    fonts: { heading: "Playfair Display", body: "Inter" }, radius: "4px" },
  wedding: { label: "Wedding", emoji: "💍", art: "/art/wedding.svg", tone: "romantic, gracious",
    colors: { bg: "#FFFDFB", surface: "#FFFFFF", primary: "#5F7151", onPrimary: "#FFFFFF", secondary: "#F4E1DC", accent: "#A3B18A", text: "#2E2E2E", muted: "#5C5C5C" },
    fonts: { heading: "Cormorant Garamond", body: "Lato" }, radius: "12px" },
  birthday: { label: "Birthday", emoji: "🎉", art: "/art/birthday.svg", tone: "fun, upbeat, emoji-friendly",
    colors: { bg: "#FFF8E7", surface: "#FFFFFF", primary: "#540D6E", onPrimary: "#FFFFFF", secondary: "#FF5DA2", accent: "#FFD23F", text: "#1F1235", muted: "#5B4F66" },
    fonts: { heading: "Fredoka", body: "Nunito" }, radius: "20px" },
};
export const appUi = { // organiser screens: neutral, so each event's theme stands out
  colors: { bg: "#F7F7F8", surface: "#FFFFFF", primary: "#1F2937", onPrimary: "#FFFFFF", success: "#15803D", warning: "#B45309", danger: "#B91C1C", text: "#111827", muted: "#6B7280", border: "#E5E7EB" },
  fonts: { heading: "Inter", body: "Inter" }, radius: "12px",
};
