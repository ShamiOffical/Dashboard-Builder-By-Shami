import { jsPDF } from "jspdf";
import "jspdf-autotable";
import html2canvas from "html2canvas";
import pptxgen from "pptxgenjs";
import { DashboardData } from "../types";

export async function exportPremiumPDF(dashboardData: DashboardData, theme: "light" | "dark") {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a3",
    compress: true,
  }) as any;

  const W = doc.internal.pageSize.getWidth(); // 420mm
  const H = doc.internal.pageSize.getHeight(); // 297mm
  const DARK = theme === "dark";

  const colors = {
    bg: DARK ? [13, 15, 28] : [240, 242, 250],
    surface: DARK ? [22, 25, 41] : [255, 255, 255],
    elevated: DARK ? [30, 34, 53] : [232, 235, 247],
    primary: DARK ? [123, 116, 255] : [79, 70, 229],
    secondary: DARK ? [0, 255, 184] : [8, 145, 178],
    textMain: DARK ? [232, 234, 255] : [15, 16, 53],
    textSub: DARK ? [165, 168, 208] : [61, 65, 120],
    textMuted: DARK ? [107, 110, 154] : [92, 95, 138],
    accent1: [79, 70, 229],
    accent2: [8, 145, 178],
  };

  // ── PAGE 1: COVER ──────────────────────────────────────────
  doc.setFillColor(colors.bg[0], colors.bg[1], colors.bg[2]);
  doc.rect(0, 0, W, H, "F");

  // Gradient header bar (simulated with multiple rects)
  for (let i = 0; i <= 80; i++) {
    const r = Math.round(79 + (i / 80) * (8 - 79));
    const g = Math.round(70 + (i / 80) * (145 - 70));
    const b = Math.round(229 + (i / 80) * (178 - 229));
    doc.setFillColor(r, g, b);
    doc.rect(i * (W / 80), 0, W / 80 + 1, 80, "F");
  }

  // App name
  doc.setFont("helvetica", "bold");
  doc.setFontSize(32);
  doc.setTextColor(255, 255, 255);
  doc.text("Dashboard Builder By Shami", W / 2, 35, { align: "center" });

  // Dataset title
  doc.setFontSize(18);
  doc.setTextColor(220, 225, 255);
  doc.text(dashboardData.fileName, W / 2, 50, { align: "center" });

  // Gemini summary
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(180, 185, 240);
  const summaryText = dashboardData.summary_en || dashboardData.geminiSummary || "";
  const summaryLines = doc.splitTextToSize(summaryText, W - 60);
  doc.text(summaryLines, W / 2, 63, { align: "center" });

  // Date + metadata chips
  doc.setFillColor(colors.surface[0], colors.surface[1], colors.surface[2]);
  doc.roundedRect(W / 2 - 80, 100, 160, 12, 2, 2, "F");
  doc.setFontSize(9);
  doc.setTextColor(colors.textSub[0], colors.textSub[1], colors.textSub[2]);
  doc.text(
    `Generated: ${new Date().toLocaleDateString()} | Rows: ${dashboardData.rowCount} | Columns: ${dashboardData.colCount} | Type: ${dashboardData.datasetType}`,
    W / 2,
    108,
    { align: "center" }
  );

  // Made By Shami signature
  doc.setFontSize(11);
  doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
  doc.setFont("helvetica", "bolditalic");
  doc.text("Made By Shami", W - 30, H - 15, { align: "right" });

  // ── PAGE 2: KPI DASHBOARD ──────────────────────────────────
  doc.addPage();
  doc.setFillColor(colors.bg[0], colors.bg[1], colors.bg[2]);
  doc.rect(0, 0, W, H, "F");

  // Section title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
  doc.text("Key Performance Indicators", 15, 18);
  doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2]);
  doc.setLineWidth(0.8);
  doc.line(15, 21, W - 15, 21);

  // KPI cards (2 rows × 3 cards)
  const kpiCards = dashboardData.kpis;
  const cardW = (W - 45) / 3;
  const cardH = 38;
  const cardColors = [
    { bg: [237, 233, 254], text: [59, 7, 100], accent: [124, 58, 237] },
    { bg: [209, 250, 229], text: [6, 78, 59], accent: [5, 150, 105] },
    { bg: [219, 234, 254], text: [30, 58, 138], accent: [37, 99, 235] },
    { bg: [252, 231, 243], text: [131, 24, 67], accent: [219, 39, 119] },
    { bg: [254, 243, 199], text: [120, 53, 15], accent: [217, 119, 6] },
    { bg: [207, 250, 254], text: [22, 78, 99], accent: [8, 145, 178] },
  ];

  kpiCards.slice(0, 6).forEach((kpi, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 15 + col * (cardW + 7.5);
    const y = 28 + row * (cardH + 6);
    const c = DARK
      ? { bg: [22, 25, 41], text: [232, 234, 255], accent: colors.primary }
      : cardColors[i];

    // Card background with rounded corners
    doc.setFillColor(c.bg[0], c.bg[1], c.bg[2]);
    doc.roundedRect(x, y, cardW, cardH, 3, 3, "F");

    // Accent left border
    doc.setFillColor(c.accent[0], c.accent[1], c.accent[2]);
    doc.roundedRect(x, y, 3, cardH, 1.5, 1.5, "F");

    // KPI label
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(c.text[0], c.text[1], c.text[2]);
    doc.text(kpi.label_en.toUpperCase(), x + 8, y + 10);

    // KPI value (large)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(c.accent[0], c.accent[1], c.accent[2]);
    doc.text(kpi.formattedValue, x + 8, y + 24);

    // Trend arrow
    const trendColor = kpi.trend > 0 ? [5, 150, 105] : [220, 38, 38];
    doc.setTextColor(trendColor[0], trendColor[1], trendColor[2]);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`${kpi.trend > 0 ? "▲" : "▼"} ${Math.abs(kpi.trend)}% vs prior`, x + 8, y + 33);
  });

  // ── PAGES 3–N: CHARTS (2 per page, full quality) ──────────
  const chartElements = document.querySelectorAll(".dashboard-chart");
  if (chartElements.length > 0) {
    for (let i = 0; i < chartElements.length; i += 2) {
      doc.addPage();
      doc.setFillColor(colors.bg[0], colors.bg[1], colors.bg[2]);
      doc.rect(0, 0, W, H, "F");

      // Section header
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
      doc.text("Data Visualizations", 15, 14);
      doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2]);
      doc.line(15, 17, W - 15, 17);

      for (let j = 0; j < 2 && i + j < chartElements.length; j++) {
        const chartEl = chartElements[i + j] as HTMLElement;
        const canvas = await html2canvas(chartEl, {
          backgroundColor: DARK ? "#161929" : "#FFFFFF",
          scale: 2.0,
          logging: false,
          useCORS: true,
        });
        const imgData = canvas.toDataURL("image/png", 1.0);
        const chartX = j === 0 ? 15 : W / 2 + 5;
        const chartY = 22;
        const chartW = W / 2 - 20;
        const chartH = H - 55;

        // Chart container card
        doc.setFillColor(colors.surface[0], colors.surface[1], colors.surface[2]);
        doc.roundedRect(chartX - 3, chartY - 3, chartW + 6, chartH + 20, 3, 3, "F");
        doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2]);
        doc.setLineWidth(0.3);
        doc.roundedRect(chartX - 3, chartY - 3, chartW + 6, chartH + 20, 3, 3, "S");

        // Chart title
        const title = chartEl.getAttribute("data-title") || `Chart ${i + j + 1}`;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(colors.textMain[0], colors.textMain[1], colors.textMain[2]);
        doc.text(title, chartX + chartW / 2, chartY + 6, { align: "center" });

        // Chart image
        doc.addImage(imgData, "PNG", chartX, chartY + 9, chartW, chartH - 5);

        // AI insight below chart
        const insight = chartEl.getAttribute("data-insight") || "";
        if (insight) {
          doc.setFont("helvetica", "italic");
          doc.setFontSize(8);
          doc.setTextColor(colors.textSub[0], colors.textSub[1], colors.textSub[2]);
          const insightLines = doc.splitTextToSize(`💡 ${insight}`, chartW);
          doc.text(insightLines, chartX, chartY + chartH + 13);
        }
      }

      // Page footer
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(colors.textMuted[0], colors.textMuted[1], colors.textMuted[2]);
      doc.text("Dashboard Builder By Shami", 15, H - 6);
      doc.text(`Page ${doc.internal.getCurrentPageInfo().pageNumber}`, W / 2, H - 6, { align: "center" });
      doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
      doc.setFont("helvetica", "bolditalic");
      doc.text("Made By Shami", W - 15, H - 6, { align: "right" });
    }
  }

  // ── FINAL PAGE: DATA TABLE ─────────────────────────────────
  doc.addPage();
  doc.setFillColor(colors.bg[0], colors.bg[1], colors.bg[2]);
  doc.rect(0, 0, W, H, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
  doc.text("Cleaned Data Summary", 15, 14);
  doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2]);
  doc.line(15, 17, W - 15, 17);

  // Render top 50 rows as a formatted table
  doc.autoTable({
    head: [dashboardData.columns.slice(0, 8)],
    body: dashboardData.cleanedData.slice(0, 50).map((row) =>
      dashboardData.columns.slice(0, 8).map((col) => String(row[col] ?? ""))
    ),
    startY: 20,
    theme: "grid",
    styles: {
      fontSize: 8.0,
      cellPadding: 2.5,
      textColor: DARK ? [232, 234, 255] : [15, 16, 53],
      fillColor: DARK ? [22, 25, 41] : [255, 255, 255],
      lineColor: DARK ? [61, 65, 120] : [197, 202, 232],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: colors.primary,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: DARK ? [30, 34, 53] : [240, 242, 250],
    },
    margin: { left: 15, right: 15 },
  });

  doc.save(`Dashboard_By_Shami_${dashboardData.fileName.replace(/\s+/g, "_")}_${Date.now()}.pdf`);
}

export async function exportPremiumPPTX(dashboardData: DashboardData, theme: "light" | "dark") {
  const pptx = new (pptxgen as any)();
  const DARK = theme === "dark";

  pptx.layout = "LAYOUT_WIDE"; // 16:9
  pptx.author = "Shami";
  pptx.company = "Dashboard Builder By Shami";
  pptx.subject = dashboardData.fileName;

  const C = {
    bg: DARK ? "0D0F1C" : "F0F2FA",
    surface: DARK ? "161929" : "FFFFFF",
    primary: DARK ? "7B74FF" : "4F46E5",
    second: DARK ? "00FFB8" : "0891B2",
    textMain: DARK ? "E8EAFF" : "0F1035",
    textSub: DARK ? "A5A8D0" : "3D4178",
    white: "FFFFFF",
  };

  const CARD_PALETTE = [
    { bg: DARK ? "1E1B4B" : "EDE9FE", text: DARK ? "C4B5FD" : "3B0764", accent: "7C3AED" },
    { bg: DARK ? "064E3B" : "D1FAE5", text: DARK ? "6EE7B7" : "064E3B", accent: "059669" },
    { bg: DARK ? "1E3A5F" : "DBEAFE", text: DARK ? "93C5FD" : "1E3A8A", accent: "2563EB" },
    { bg: DARK ? "4A1942" : "FCE7F3", text: DARK ? "F9A8D4" : "831843", accent: "DB2777" },
    { bg: DARK ? "1C1917" : "FEF3C7", text: DARK ? "FCD34D" : "78350F", accent: "D97706" },
    { bg: DARK ? "0F2027" : "CFFAFE", text: DARK ? "67E8F9" : "164E63", accent: "0891B2" },
  ];

  // Helper gradient base builder
  function addBaseSlide(title: string, subtitle?: string) {
    const slide = pptx.addSlide();
    slide.background = { color: C.bg };

    // Simulated top bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: "100%",
      h: 0.6,
      fill: { color: C.primary },
    });

    if (title) {
      slide.addText(title, {
        x: 0.5,
        y: 0.1,
        w: "90%",
        fontSize: 22,
        bold: true,
        color: C.white,
        fontFace: "Segoe UI",
      });
    }

    if (subtitle) {
      slide.addText(subtitle, {
        x: 0.5,
        y: 0.7,
        w: "90%",
        fontSize: 11,
        color: C.textSub,
        fontFace: "Segoe UI",
      });
    }

    slide.addText("Made By Shami", {
      x: 10.5,
      y: 7.0,
      w: 2.5,
      fontSize: 9,
      color: C.second,
      italic: true,
      align: "right",
    });

    return slide;
  }

  // ── SLIDE 1: COVER ─────────────────────────────────────────
  const cover = pptx.addSlide();
  cover.background = { color: "1A1D4E" }; // dark navy cover Always

  cover.addText("Dashboard Builder By Shami", {
    x: 1.0,
    y: 2.2,
    w: "85%",
    fontSize: 42,
    bold: true,
    color: C.white,
    fontFace: "Segoe UI",
  });

  cover.addText(dashboardData.fileName, {
    x: 1.0,
    y: 3.4,
    w: "85%",
    fontSize: 18,
    color: "00FFB8",
    fontFace: "Segoe UI",
  });

  const summ = dashboardData.summary_en || dashboardData.geminiSummary || "";
  cover.addText(summ.slice(0, 320) + "...", {
    x: 1.0,
    y: 4.2,
    w: "80%",
    fontSize: 11,
    color: "A0B0E0",
    italic: true,
    fontFace: "Segoe UI",
  });

  cover.addText(`Admin Track Record | contact: mohamed.elshami41@gmail.com | +201113353689`, {
    x: 1.0,
    y: 6.5,
    w: "80%",
    fontSize: 9,
    color: "6070A0",
  });

  // ── SLIDE 2: KPI CARDS ─────────────────────────────────────
  const kpiSlide = addBaseSlide("Key Performance Indicators", "Executive operational health at a glance");
  dashboardData.kpis.slice(0, 6).forEach((kpi, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 0.5 + col * 4.2;
    const y = 1.6 + row * 2.5;
    const pal = CARD_PALETTE[i];

    // Card boundary
    kpiSlide.addShape(pptx.ShapeType.roundRect, {
      x,
      y,
      w: 4.0,
      h: 2.2,
      fill: { color: pal.bg },
      line: { color: pal.accent, width: 1.5 },
    });

    kpiSlide.addText(kpi.label_en.toUpperCase(), {
      x: x + 0.2,
      y: y + 0.2,
      w: 3.6,
      fontSize: 8,
      bold: true,
      color: pal.text,
      fontFace: "Segoe UI",
    });

    kpiSlide.addText(kpi.formattedValue, {
      x: x + 0.2,
      y: y + 0.6,
      w: 3.6,
      fontSize: 26,
      bold: true,
      color: pal.accent,
      fontFace: "Segoe UI",
    });

    const trendColor = kpi.trend >= 0 ? "059669" : "DC2626";
    kpiSlide.addText(
      `${kpi.trend >= 0 ? "▲" : "▼"} ${Math.abs(kpi.trend)}% vs prior Period`,
      {
        x: x + 0.2,
        y: y + 1.7,
        w: 3.6,
        fontSize: 9,
        color: trendColor,
        fontFace: "Segoe UI",
      }
    );
  });

  // ── SLIDES 3–N: CHARTS (1 per slide, full quality) ─────────
  const chartElements = document.querySelectorAll(".dashboard-chart");
  for (let i = 0; i < chartElements.length; i++) {
    const chartEl = chartElements[i] as HTMLElement;
    const title = chartEl.getAttribute("data-title") || `Chart ${i + 1}`;
    const insight = chartEl.getAttribute("data-insight") || "";

    const canvas = await html2canvas(chartEl, {
      backgroundColor: DARK ? "#161929" : "#FFFFFF",
      scale: 2.2,
      logging: false,
      useCORS: true,
    });
    const imgData = canvas.toDataURL("image/png", 1.0);

    const slide = addBaseSlide(title, insight ? `💡 ${insight}` : "");
    slide.background = { color: C.bg };

    // Chart image card
    slide.addImage({
      data: imgData,
      x: 0.5,
      y: 1.3,
      w: 12.3,
      h: 5.2,
    });
  }

  // ── SLIDE LAST: THANK YOU ──────────────────────────────────
  const endSlide = pptx.addSlide();
  endSlide.background = { color: "1A1D4E" };

  endSlide.addText("Dashboard Builder By Shami", {
    x: 0,
    y: 2.2,
    w: "100%",
    fontSize: 36,
    bold: true,
    color: C.white,
    align: "center",
  });

  endSlide.addText("Made By Shami", {
    x: 0,
    y: 3.4,
    w: "100%",
    fontSize: 20,
    color: C.second,
    align: "center",
    italic: true,
  });

  endSlide.addText(`Direct line: +201113353689 · mohamed.elshami41@gmail.com`, {
    x: 0,
    y: 4.2,
    w: "100%",
    fontSize: 12,
    color: "A0B0E0",
    align: "center",
  });

  endSlide.addText("Powered by Gemini 3.5 AI Proxy", {
    x: 0,
    y: 5.2,
    w: "100%",
    fontSize: 9,
    color: "6070A0",
    align: "center",
  });

  await pptx.writeFile({
    fileName: `Dashboard_By_Shami_${dashboardData.fileName.replace(/\s+/g, "_")}_${Date.now()}.pptx`,
  });
}
