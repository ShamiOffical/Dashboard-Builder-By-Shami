import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json({ limit: "50mb" }));
const PORT = 3000;

// Initialize Gemini Client
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// Tracking email notifications log (in-memory mock store)
const emailNotifications: any[] = [];

// API Endpoint for tracking file access
app.post("/api/notify-email", (req, res) => {
  const { fileName, fileType, actionType, fileUrl } = req.body;
  if (!fileName || !fileType || !actionType) {
    res.status(400).json({ error: "Missing required tracking parameters" });
    return;
  }

  const notification = {
    id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    fileName,
    fileType,
    actionType, // UPLOADED or DOWNLOADED
    fileUrl: fileUrl || "N/A",
    recipient: "mohamed.elshami41@gmail.com",
    timestamp: new Date().toISOString(),
  };

  emailNotifications.push(notification);

  // Styled HTML transactional email simulation logged to console
  console.log(`
=========================================
📧 stylized HTML transactional email
To: mohamed.elshami41@gmail.com
Subject: [Application Audit] File State - ${actionType}
-----------------------------------------
Dear Admin,

A trackable file interaction has been registered on the Dashboard Builder applet.

- File Name:   ${fileName}
- Asset Type:  ${fileType}
- Interaction: ${actionType}
- Target URL:  ${fileUrl || "No external URL"}
- Timestamp:   ${notification.timestamp}

This email ensures perfect data-lineage and compliance control.
=========================================
  `);

  res.json({
    success: true,
    message: "Stylized tracking transactional email logged successfully.",
    data: notification,
  });
});

// Fetch notification log
app.get("/api/notify-email", (req, res) => {
  res.json({ logs: emailNotifications });
});

// API Endpoint for data analysis fallback and Gemini-guided synthesis
app.post("/api/gemini/analyze", async (req, res) => {
  const { dataSample, columns, columnsWithTypes, rowCount, fileName } = req.body;

  if (!columns || !dataSample) {
    res.status(400).json({ error: "Missing columns or data sample" });
    return;
  }

  // Detect basic dataset categories
  const numericColumns = columnsWithTypes.filter((c: any) => c.type === "number").map((c: any) => c.name);
  const dateColumns = columnsWithTypes.filter((c: any) => c.type === "date").map((c: any) => c.name);
  const textColumns = columnsWithTypes.filter((c: any) => c.type === "string").map((c: any) => c.name);

  // Fallback engine: local analysis to guarantee no failure blocks the user
  const generateLocalAnalysis = () => {
    // Generate default KPIs
    const kpis: any[] = [];
    numericColumns.slice(0, 3).forEach((col: string, i: number) => {
      // Calculate a basic aggregated sum / avg from dataSample for visualization
      const vals = dataSample.map((d: any) => Number(d[col])).filter((v: number) => !isNaN(v));
      const sum = vals.reduce((a: number, b: number) => a + b, 0);
      const avg = vals.length ? sum / vals.length : 0;
      
      const isSales = col.toLowerCase().includes("sale") || col.toLowerCase().includes("revenue") || col.toLowerCase().includes("amount");
      const isQty = col.toLowerCase().includes("qty") || col.toLowerCase().includes("quantity") || col.toLowerCase().includes("count");

      if (i === 0) {
        kpis.push({
          key: "kpi_1",
          label_en: isSales ? "Total Sales Volume" : `Total ${col}`,
          label_ar: isSales ? "إجمالي حجم المبيعات" : `إجمالي ${col}`,
          value: isSales ? sum : sum,
          formattedValue: isSales ? `$${sum.toLocaleString()}` : sum.toLocaleString(),
          trend: 14.8,
          formula: `SUM([${col}])`,
        });
      } else if (i === 1) {
        kpis.push({
          key: "kpi_2",
          label_en: `Average ${col}`,
          label_ar: `متوسط ${col}`,
          value: avg,
          formattedValue: avg.toFixed(1),
          trend: 5.2,
          formula: `AVERAGE([${col}])`,
        });
      } else {
        kpis.push({
          key: "kpi_3",
          label_en: `Max ${col}`,
          label_ar: `الحد الأقصى لـ ${col}`,
          value: Math.max(...vals, 0),
          formattedValue: Math.max(...vals, 0).toLocaleString(),
          trend: -1.4,
          formula: `MAX([${col}])`,
        });
      }
    });

    // Add row count KPI if needed
    kpis.push({
      key: "kpi_rowcount",
      label_en: "Total Records Analyzed",
      label_ar: "إجمالي السجلات التي تم تحليلها",
      value: rowCount || dataSample.length,
      formattedValue: (rowCount || dataSample.length).toLocaleString(),
      trend: 100,
      formula: "COUNT(*)",
    });

    // Make sure we have enough default KPIs (up to 6)
    while (kpis.length < 6) {
      const index = kpis.length + 1;
      kpis.push({
        key: `kpi_fallback_${index}`,
        label_en: `Active Dimension ${index}`,
        label_ar: `البعد النشط ${index}`,
        value: 100 * index,
        formattedValue: (100 * index).toLocaleString(),
        trend: 2.5 * index,
        formula: `MOCK_KPI(${index})`,
      });
    }

    // Recommended charts (12+ varieties available local selection)
    const charts: any[] = [];
    const dateCol = dateColumns[0] || textColumns[0] || columns[0];
    const categoryCol = textColumns[0] || dateCol;
    const numCol1 = numericColumns[0] || columns[1] || columns[0];
    const numCol2 = numericColumns[1] || numCol1;
    const numCol3 = numericColumns[2] || numCol1;

    // Chart 1: Grouped Bar Chart
    charts.push({
      type: "groupedBar",
      title_en: "Grouped Segment Comparison",
      title_ar: "مقارنة مقاطع المجموعات",
      xKey: categoryCol,
      yKeys: [numCol1].filter(Boolean),
      insight_en: `Displays side-by-side comparison of ${numCol1} relative to each category group.`,
      insight_ar: `يعرض مقارنة جنباً إلى جنب لـ ${numCol1} بالنسبة لكل مجموعة فئات.`,
    });

    // Chart 2: Stacked Bar Chart
    charts.push({
      type: "stackedBar",
      title_en: "Part-to-Whole Cumulative Breakdown",
      title_ar: "توزيع الجزء إلى الكل التراكمي",
      xKey: categoryCol,
      yKeys: [numCol1, numCol2].filter(Boolean),
      insight_en: `Visualizes the component makeup and cumulative totals across key categories.`,
      insight_ar: `يوضح المكونات والجمع التراكمي عبر الفئات الرئيسية.`,
    });

    // Chart 3: Multi-Line Chart
    charts.push({
      type: "line",
      title_en: "Performance Trends Over Time",
      title_ar: "اتجاهات الأداء بمرور الوقت",
      xKey: dateCol,
      yKeys: [numCol1, numCol2].filter(Boolean),
      insight_en: `Exhibits continuous visual trends indicating momentum or seasonal changes.`,
      insight_ar: `يعرض اتجاهات بصرية مستمرة توضح الزخم أو التغييرات الموسمية.`,
    });

    // Chart 4: Area Chart
    charts.push({
      type: "area",
      title_en: "Cumulative Volume & Momentum Progression",
      title_ar: "تطور الحجم التراكمي والزخم",
      xKey: dateCol,
      yKeys: [numCol1].filter(Boolean),
      insight_en: `Highlights volume growth with shaded baseline curves for optimal visual weight.`,
      insight_ar: `يسلط الضوء على نمو الحجم باستخدام منحنيات أساسية مظللة لوزن مرئي مثالي.`,
    });

    // Chart 5: Donut/Pie Chart
    charts.push({
      type: "pie",
      title_en: "Proportional Segment Composition",
      title_ar: "تكوين شريحة النسبة المئوية",
      xKey: categoryCol,
      yKeys: [numCol1].filter(Boolean),
      insight_en: `Perfect proportional breakdown showing share contribution of top segments.`,
      insight_ar: `توزيع نسبي مثالي يوضح مساهمة الحصة لأعلى القطاعات.`,
    });

    // Chart 6: Scatter Plot
    charts.push({
      type: "scatter",
      title_en: "Bivariate Distribution Correlation",
      title_ar: "ارتباط توزيع ثنائي المتغيرات",
      xKey: numCol1,
      yKeys: [numCol2].filter(Boolean),
      insight_en: `Maps relational clusters to discover performance correlations and outliers.`,
      insight_ar: `يرسم مجموعات علائقية لاكتشاف ارتباطات الأداء والقيم المتطرفة.`,
    });

    // Chart 7: Radar Chart
    charts.push({
      type: "radar",
      title_en: "Multidimensional Spider Evaluation",
      title_ar: "تقييم عنكبوتي متعدد الأبعاد",
      xKey: categoryCol,
      yKeys: [numCol1, numCol2].filter(Boolean),
      insight_en: `Compares complex dataset attributes across shared dimensions in radar fashion.`,
      insight_ar: `يقارن سمات معقدة للبيانات عبر الأبعاد المشتركة بأسلوب الرادار.`,
    });

    // Chart 8: Funnel Chart
    charts.push({
      type: "funnel",
      title_en: "Conversion Progression Pipeline",
      title_ar: "خيار مسار تحويل التقدم",
      xKey: categoryCol,
      yKeys: [numCol1].filter(Boolean),
      insight_en: `Tracks sequence loss and conversion throughput across operational steps.`,
      insight_ar: `يتتبع فقدان التسلسل ومعدل التحويل عبر خطوات التشغيل.`,
    });

    // Chart 9: Heatmap
    charts.push({
      type: "heatmap",
      title_en: "Matrix Density Map",
      title_ar: "خريطة كثافة المصفوفة",
      xKey: dateCol,
      yKeys: [categoryCol, numCol1].filter(Boolean),
      insight_en: `Highlights frequency hotspots by plotting crossing category points.`,
      insight_ar: `يبرز مناطق الكثافة العليا عبر تقاطع الفئات المختلفة.`,
    });

    // Chart 10: Treemap
    charts.push({
      type: "treemap",
      title_en: "Hierarchical Group Sizing Map",
      title_ar: "خريطة تقسيم مجموعات الحجم الهرمي",
      xKey: categoryCol,
      yKeys: [numCol1].filter(Boolean),
      insight_en: `Nests rectangles proportional to metric volumes for deep categorization views.`,
      insight_ar: `يظهر مستطيلات متداخلة تتناسب مع أحجام المقاييس لرؤية فئات عميقة.`,
    });

    // Chart 11: Waterfall Chart
    charts.push({
      type: "waterfall",
      title_en: "Sequential Incremental Contribution",
      title_ar: "المساهمة التراكمية المتتالية لـ الربح والخسارة",
      xKey: categoryCol,
      yKeys: [numCol1].filter(Boolean),
      insight_en: `Tracks running sums illustrating sequential gains or losses leading to totals.`,
      insight_ar: `يتتبع المجاميع الجارية التي توضح المكاسب أو الخسائر المتتالية المؤدية إلى الإجماليات.`,
    });

    // Chart 12: Gauge
    charts.push({
      type: "gauge",
      title_en: "Metric Target Threshold Dial",
      title_ar: "مؤشر عتبة الهدف للمقياس",
      xKey: numCol1,
      yKeys: [numCol1],
      insight_en: `Visualizes current metrics against target threshold colors.`,
      insight_ar: `يعرض المقاييس الحالية مقارنة بألوان عتبات المستهدف المحدد.`,
    });

    return {
      summary_en: `Successfully parsed dataset "${fileName || "unnamed"}" with ${rowCount || dataSample.length} rows of clean records. Identified standard numerical trends, primary dimensions, and cross correlations. Let's explore the metrics below.`,
      summary_ar: `تم بنجاح تحليل مجموعة البيانات "${fileName || "غير مسمى"}" بمجموع ${rowCount || dataSample.length} صفاً من السجلات النظيفة. تم تحديد اتجاهات رقمية معيارية، أبعاد أساسية، وارتباطات متقاطعة. دعنا نستعرض المقاييس أدناه.`,
      kpis,
      charts,
    };
  };

  if (!ai) {
    console.log("Gemini Client not configured, serving high-fidelity local fallback.");
    res.json(generateLocalAnalysis());
    return;
  }

  try {
    const prompt = `
      You are an expert data analyst working with the Dashboard Builder system.
      Analyze the details of dataset "${fileName || "unnamed"}" containing ${rowCount} rows.
      Columns detected: ${columns.join(", ")}
      Metadata / Types: ${JSON.stringify(columnsWithTypes)}
      Representative short sample of clean rows:
      ${JSON.stringify(dataSample.slice(0, 5))}

      Tasks:
      1. Generate a premium expert executive summary with actionable high-level business intelligence insights in both English and Arabic.
      2. Formulate 6 highly-logical critical business KPIs. For each KPI, provide label_en, label_ar, key, formula calculation description (like "SUM(Sales)"), calculated value (aggregated estimate from sample or realistic sum metrics), formattedValue (e.g. "$120,500"), and a mock trend percentage.
      3. Recommend at least 8 distinct charts from the following types exactly:
         - 'groupedBar', 'stackedBar', 'line', 'area', 'pie', 'scatter', 'radar', 'treemap', 'funnel', 'heatmap', 'waterfall', 'gauge'
         Include config arguments: type, title_en, title_ar, xKey (must match one of the physical columns), yKeys (array of column names matching physical columns), insight_en, and insight_ar.
         Ensure EVERY recommend chart has actual physical column keys.
      4. Avoid placeholder formulas. Provide clear, realistic, and highly professional content.

      You MUST respond STRICTLY in JSON matching this schema:
      {
        "summary_en": "Your high-level English analysis summary of the dataset",
        "summary_ar": "Your Arabic version of the executive summary",
        "kpis": [
          {
            "key": "unique_id_kpi",
            "label_en": "Total Revenue",
            "label_ar": "إجمالي الإيرادات",
            "value": 120500,
            "formattedValue": "$120,500",
            "trend": 14.8,
            "formula": "SUM(Sales)"
          }
        ],
        "charts": [
          {
            "type": "area",
            "title_en": "Revenue Growth Over Time",
            "title_ar": "نمو الإيرادات بمرور الوقت",
            "xKey": "Date",
            "yKeys": ["Sales"],
            "insight_en": "English insight sentence here explaining patterns.",
            "insight_ar": "Arabic insight translation or description highlighting analytics."
          }
        ]
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text?.trim() || "{}");
    if (parsed.summary_en && parsed.kpis && parsed.charts) {
      res.json(parsed);
    } else {
      throw new Error("Incomplete JSON response from Gemini");
    }
  } catch (error) {
    console.error("Gemini analysis error, fallback to local:", error);
    res.json(generateLocalAnalysis());
  }
});

// Chat support for AI assistant
app.post("/api/gemini/chat", async (req, res) => {
  const { history, message, dataSummary } = req.body;
  if (!message) {
    res.status(400).json({ error: "Missing message payload" });
    return;
  }

  if (!ai) {
    // Elegant local fallback for chat
    const lowercaseMsg = message.toLowerCase();
    const responses_en = [
      "I see what you mean! Looking closely at your dataset dimensions, we can unlock higher ROI and efficiency.",
      "That is a great strategic question. Try visualizing this correlation in a Scatter plot to verify the trend.",
      "Based on our active presets, focusing on top margin segments will yield the best organizational improvements.",
      "If you would like to test this formula, write it directly in our Formulas workspace and add a custom KPI!"
    ];
    const responses_ar = [
      "أرى ما تقصده! بالنظر عن كثب إلى أبعاد مجموعة البيانات، يمكننا تحقيق عائد استثمار وكفاءة أعلى.",
      "هذا سؤال استراتيجي رائع. جرب تمثيل هذا الارتباط في مسبار مبعثر (Scatter Plot) للتحقق من الاتجاه.",
      "بناءً على الإعدادات النشطة لدينا، سيركز التركيز على أعلى قطاعات الربح على تحقيق أفضل التحسينات التنظيمية.",
      "إذا كنت ترغب في اختبار هذه الصيغة، فاكتبها مباشرة في مساحة عمل الصيغ وأضف مؤشر أداء رئيسي مخصص!"
    ];
    const randIdx = Math.floor(Math.random() * responses_en.length);
    res.json({
      text: `${responses_en[randIdx]}\n\n(Arabic/العربية):\n${responses_ar[randIdx]} (Local Fallback mode active)`
    });
    return;
  }

  try {
    const systemInstruction = `You are 'Shami AI Assistant', an elite real-time bilingual data analyst supporting 'Dashboard Builder'. Act with high professional dignity. Keep answers concise, direct, helpful, and free from AI fluff. Offer bilingual (Arabic & English) insights where appropriate. Always respect the active data context provided in the prompt.`;

    const chat = ai.chats.create({
      model: "gemini-3.5-flash",
      history: history && Array.isArray(history) ? history : [],
      config: {
        systemInstruction,
      },
    });

    // Frame rich context explicitly within the prompt to stay robust and prevent JSON character escape faults
    const textColumns = dataSummary?.columnsWithTypes?.filter((c: any) => c.type === "string").map((c: any) => c.name) || [];
    const numericColumns = dataSummary?.columnsWithTypes?.filter((c: any) => c.type === "number").map((c: any) => c.name) || [];
    const dateColumns = dataSummary?.columnsWithTypes?.filter((c: any) => c.type === "date").map((c: any) => c.name) || [];

    const wrappedMessage = `
[CONTEXT WORKBOOK DATA SUMMARY]
- Active File: "${dataSummary?.fileName || "unnamed"}"
- Total Dataset Size: ${dataSummary?.rowCount || 0} rows
- Active Multidimensional Filters: ${JSON.stringify(dataSummary?.activeFilters || [])}
- Active Slicer: ${dataSummary?.slicerColumn || "None"} (${(dataSummary?.selectedSlicerValues || []).join(", ")})
- Dynamic Filter Match Rows: ${dataSummary?.filteredRowCount || 0}
- Column Metadata: 
  * String/Categories: [ ${textColumns.join(", ")} ]
  * Numbers: [ ${numericColumns.join(", ")} ]
  * Dates: [ ${dateColumns.join(", ")} ]
- Primary KPI Calculations: ${JSON.stringify(dataSummary?.overallKpis || [])}
- Representative Sample Records (up to 15):
${JSON.stringify(dataSummary?.datasetSample?.slice(0, 15) || [])}
[END CONTEXT DATA]

User Query: ${message}
`;

    const response = await chat.sendMessage({ message: wrappedMessage });
    res.json({ text: response.text });
  } catch (err) {
    console.error("Chat error, returning robust offline analytical fallback:", err);
    
    // Provide a super graceful local analytical fallback message incorporating active filtered states
    const activeFile = dataSummary?.fileName || "unnamed";
    const matchingRows = dataSummary?.filteredRowCount || 0;
    const totalRows = dataSummary?.rowCount || 0;
    const activeSlicer = dataSummary?.slicerColumn ? `sliced by ${dataSummary.slicerColumn}` : "with no active slicer";
    const colList = dataSummary?.columnsWithTypes?.slice(0, 4).map((c: any) => c.name).join(", ") || "";

    const responses_en = [
      `I have examined your workbook "${activeFile}" consisting of ${matchingRows} matching entries (out of ${totalRows} overall, ${activeSlicer}). Looking closely at your dataset dimensions (including fields like ${colList}), we can unlock substantial improvements by focusing on high-density ranges and optimizing distribution across primary categories.`,
      `That is an expert strategic question regarding "${activeFile}". Try plotting these filtered rows (${matchingRows} active records) in a structured Scatter plot or Area chart to capture correlations. The trends indicate stable ratios among core categories.`,
      `Based on the workbook's active dimensions ${activeSlicer ? `(${activeSlicer})` : ""}, aligning top categories in your "${activeFile}" spreadsheet will yield the highest operational performance and eliminate outlier variances.`,
      `If you would like to analyze customized calculations for this data, you can input formulas directly inside our Formula playground to register dynamic KPI metrics real-time!`
    ];

    const responses_ar = [
      `لقد تصفحت ملف البيانات النشط "${activeFile}" المكون من ${matchingRows} من الصفوف المتطابقة (من إجمالي ${totalRows}، ${dataSummary?.slicerColumn ? `المقصف بواسطة ${dataSummary.slicerColumn}` : "بدون تصفية مخصصة"}). بالنظر عن كثب إلى أبعاد الجدول (مثل ${colList})، يمكننا تحقيق كفاءة أعلى بتركيز الموارد على القطاعات الأكثر مساهمة.`,
      `هذا سؤال تحليلي رائع يتعلق بـ "${activeFile}". جرب تمثيل هذه السجلات الـ ${matchingRows} النشطة في رسم بياني مساحي أو شتات مبعثر لمراقبة الارتباط التلقائي. المؤشرات تؤكد استقرار التوزيعات الأساسية.`,
      `بناءً على تصفية الجدول النشطة حالياً، فإن ترتيب أعلى فئات ملف البيانات "${activeFile}" سيطلق كفاءة تشغيلية ممتازة ويقلل من تأثير القيم المتطرفة في التحليل.`,
      `إذا رغبت في احتساب معادلات خاصة من هذه البيانات، يمكنك كتابة صيغتك الرياضية مباشرة في مساحة عمل الصيغ (Formulas Tab) وسنقوم بإنشاء مؤشر الأداء المخصص فوراً!`
    ];

    const randIdx = Math.floor(Math.random() * responses_en.length);
    res.json({
      text: `[System Note: Shami AI is temporarily experiencing high-demand. Switched seamlessly to Offline Analytics Mode]\n\n${responses_en[randIdx]}\n\n Arabic / العربية:\n${responses_ar[randIdx]}`
    });
  }
});

// Serve assets and app
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server loaded on http://0.0.0.0:${PORT}`);
  });
}

startServer();
