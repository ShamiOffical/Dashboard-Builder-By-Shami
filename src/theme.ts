export const LIGHT_TOKENS = {
  bgBase: "#F0F2FA",
  bgSurface: "#FFFFFF",
  bgElevated: "#E8EBF7",
  bgSunken: "#D8DCF0",
  bgNav: "#1A1D4E",
  bgSidebar: "#ECEEF8",
  bgHover: "#DDE0F5",
  bgSelected: "#C7CCF0",
  bgFilterBar: "#E2E5F5",

  textPrimary: "#0F1035",
  textSecondary: "#3D4178",
  textTertiary: "#5C5F8A",
  textDisabled: "#9497C4",
  textInverse: "#F0F2FA",
  textAccent: "#4338CA",
  textSuccess: "#065F46",
  textWarning: "#92400E",
  textDanger: "#991B1B",
  textInfo: "#1E3A8A",
  textOnCard: "#1A1D4E",

  borderSubtle: "#C5CAE8",
  borderDefault: "#9CA3C8",
  borderStrong: "#6366A8",
  borderAccent: "#4F46E5",

  accentPrimary: "#4F46E5",
  accentHover: "#3730A3",
  accentSecondary: "#0891B2",
  accentTertiary: "#7C3AED",

  kpi1Bg: "#EDE9FE", kpi1Text: "#3B0764", kpi1Accent: "#7C3AED",
  kpi2Bg: "#D1FAE5", kpi2Text: "#064E3B", kpi2Accent: "#059669",
  kpi3Bg: "#DBEAFE", kpi3Text: "#1E3A8A", kpi3Accent: "#2563EB",
  kpi4Bg: "#FCE7F3", kpi4Text: "#831843", kpi4Accent: "#DB2777",
  kpi5Bg: "#FEF3C7", kpi5Text: "#78350F", kpi5Accent: "#D97706",
  kpi6Bg: "#CFFAFE", kpi6Text: "#164E63", kpi6Accent: "#0891B2",

  chart1: "#4F46E5",
  chart2: "#0891B2",
  chart3: "#059669",
  chart4: "#D97706",
  chart5: "#DC2626",
  chart6: "#7C3AED",
  chart7: "#DB2777",
  chart8: "#0D9488",
};

export const DARK_TOKENS = {
  bgBase: "#0D0F1C",
  bgSurface: "#161929",
  bgElevated: "#1E2235",
  bgSunken: "#0A0C16",
  bgNav: "#080A14",
  bgSidebar: "#111424",
  bgHover: "#232840",
  bgSelected: "#2F3657",
  bgFilterBar: "#181C30",

  textPrimary: "#E8EAFF",
  textSecondary: "#A5A8D0",
  textTertiary: "#6B6E9A",
  textDisabled: "#4D507B",
  textInverse: "#0D0F1C",
  textAccent: "#7B74FF",
  textSuccess: "#34D399",
  textWarning: "#FBBF24",
  textDanger: "#F87171",
  textInfo: "#60A5FA",
  textOnCard: "#E8EAFF",

  borderSubtle: "#2A2E4A",
  borderDefault: "#3E436B",
  borderStrong: "#5D629E",
  borderAccent: "#7B74FF",

  accentPrimary: "#7B74FF",
  accentHover: "#6258E6",
  accentSecondary: "#34D399",
  accentTertiary: "#A78BFA",

  kpi1Bg: "#1E1B4B", kpi1Text: "#C4B5FD", kpi1Accent: "#A78BFA",
  kpi2Bg: "#064E3B", kpi2Text: "#6EE7B7", kpi2Accent: "#34D399",
  kpi3Bg: "#1E3A5F", kpi3Text: "#93C5FD", kpi3Accent: "#60A5FA",
  kpi4Bg: "#4A1942", kpi4Text: "#F9A8D4", kpi4Accent: "#F472B6",
  kpi5Bg: "#1C1917", kpi5Text: "#FCD34D", kpi5Accent: "#FBBF24",
  kpi6Bg: "#0F2027", kpi6Text: "#67E8F9", kpi6Accent: "#22D3EE",

  chart1: "#7B74FF",
  chart2: "#34D399",
  chart3: "#60A5FA",
  chart4: "#F59E0B",
  chart5: "#EF4444",
  chart6: "#8B5CF6",
  chart7: "#EC4899",
  chart8: "#14B8A6",
};

// Contrast enforcement checks
export function getLuminance(hex: string): number {
  const cleanHex = hex.replace("#", "");
  const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
  const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
  const b = parseInt(cleanHex.substring(4, 6), 16) / 255;

  const a = [r, g, b].map((v) => {
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getLuminance(hex1);
  const l2 = getLuminance(hex2);
  const brightest = Math.max(l1, l2);
  const darkest = Math.min(l1, l2);
  return (brightest + 0.05) / (darkest + 0.05);
}

// Convert hex to rgb for adjust calculations
function hexToRgb(hex: string) {
  const bigint = parseInt(hex.replace("#", ""), 16);
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (val: number) => Math.max(0, Math.min(255, Math.round(val)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
  );
}

export function lightenColor(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r + amount * 2.55, g + amount * 2.55, b + amount * 2.55);
}

export function darkenColor(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r - amount * 2.55, g - amount * 2.55, b - amount * 2.55);
}

export function ensureContrast(textHex: string, bgHex: string, minRatio = 4.5): string {
  let currentText = textHex;
  let ratio = getContrastRatio(currentText, bgHex);
  if (ratio >= minRatio) return currentText;

  const isDarkBg = getLuminance(bgHex) < 0.179;
  let attempts = 0;
  while (ratio < minRatio && attempts < 10) {
    attempts++;
    const diff = (minRatio - ratio) * 8;
    if (isDarkBg) {
      currentText = lightenColor(currentText, diff);
    } else {
      currentText = darkenColor(currentText, diff);
    }
    ratio = getContrastRatio(currentText, bgHex);
  }
  return currentText;
}
