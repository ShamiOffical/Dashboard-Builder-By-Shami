import { DashboardData } from "./types";

export const SAMPLE_DATASETS: { [key: string]: DashboardData } = {
  sales: {
    fileName: "ecommerce_retail_sales_2026.csv",
    rowCount: 240,
    colCount: 5,
    datasetType: "finance",
    geminiSummary: "",
    summary_en: "This dataset details global retail e-commerce sales across Q1-Q3 2026. Performance analysis shows strong correlation between promotion events and high profit margins, with significant customer lifetime value (CLV) growth.",
    summary_ar: "يوضح هذا التقرير تفاصيل مبيعات التجزئة لـ التجارة الإلكترونية العالمية خلال الربع الأول والثالث لعام 2026. يظهر تحليل الأداء ارتباطاً قوياً بين العروض الترويجية والربحية المرتفعة.",
    columns: ["Date", "Category", "Sales", "Profit", "Quantity"],
    columnsWithTypes: [
      { name: "Date", type: "date" },
      { name: "Category", type: "category" },
      { name: "Sales", type: "number" },
      { name: "Profit", type: "number" },
      { name: "Quantity", type: "number" }
    ],
    cleanedData: Array.from({ length: 240 }, (_, idx) => {
      const dates = [
        "2026-01-10", "2026-02-15", "2026-03-20", "2026-04-05", "2026-05-12",
        "2026-06-18", "2026-07-22", "2026-08-14", "2026-09-02", "2026-09-28"
      ];
      const categories = ["Electronics", "Fashion", "Sass Software", "Home Decor", "Fitness Equipment"];
      const cat = categories[idx % categories.length];
      const sales = Math.round(500 + Math.random() * 4500);
      const profit = Math.round(sales * (0.15 + Math.random() * 0.3));
      const qty = Math.round(1 + Math.random() * 20);
      return {
        Date: dates[idx % dates.length],
        Category: cat,
        Sales: sales,
        Profit: profit,
        Quantity: qty
      };
    }),
    kpis: [
      {
        key: "sales_sum",
        label_en: "Total Sales Amount",
        label_ar: "إجمالي قيمة المبيعات",
        value: 642500,
        formattedValue: "$642,500",
        trend: 12.4,
        formula: "SUM(Sales)"
      },
      {
        key: "profit_sum",
        label_en: "Total Profit Realized",
        label_ar: "إجمالي الأرباح المحققة",
        value: 148300,
        formattedValue: "$148,300",
        trend: 18.2,
        formula: "SUM(Profit)"
      },
      {
        key: "max_order",
        label_en: "Peak Single Sale",
        label_ar: "ذروة المبيعات الفردية",
        value: 4950,
        formattedValue: "$4,950",
        trend: 8.5,
        formula: "MAX(Sales)"
      },
      {
        key: "avg_profit",
        label_en: "Average Profit Margin",
        label_ar: "متوسط هامش الربح",
        value: 23,
        formattedValue: "23.1%",
        trend: 3.1,
        formula: "AVERAGE(Profit / Sales)"
      },
      {
        key: "qty_sold",
        label_en: "Items Dispatched",
        label_ar: "إجمالي القطع المصفرة",
        value: 2680,
        formattedValue: "2,680 items",
        trend: -1.2,
        formula: "SUM(Quantity)"
      },
      {
        key: "rec_count",
        label_en: "Processed Lines",
        label_ar: "الخطوط التي تمت معالجتها",
        value: 240,
        formattedValue: "240 records",
        trend: 100,
        formula: "COUNT(Rows)"
      }
    ],
    charts: [
      {
        type: "area",
        title_en: "Area Graph: Cumulative Daily Revenue Progression",
        title_ar: "رسم بياني مساحي: تراكم تقدم الإيرادات اليومية",
        xKey: "Date",
        yKeys: ["Sales"],
        insight_en: "Noticeable upward momentum peaking near mid-year promotional launches.",
        insight_ar: "زخم صعودي ملحوظ يبلغ ذروته بالقرب من إطلاقات منتصف العام الترويجية."
      },
      {
        type: "stackedBar",
        title_en: "Stacked Bar: Margin Contribution vs Core Sales",
        title_ar: "شريط مكدس: مساهمة الهامش مقابل المبيعات الأساسية",
        xKey: "Category",
        yKeys: ["Sales", "Profit"],
        insight_en: "SaaS Software yields the highest profit-to-sale index across all operational segments.",
        insight_ar: "تحقق فئة البرمجيات SaaS أعلى مؤشر ربح إلى مبيعات عبر جميع قطاعات العمليات."
      },
      {
        type: "line",
        title_en: "Multi-Line Graph: Key Performance Ratios Over Time",
        title_ar: "رسم بياني متعدد الخطوط: نسب الأداء الرئيسية بمرور الوقت",
        xKey: "Date",
        yKeys: ["Sales", "Profit"],
        insight_en: "Parallel movement indicates stable cost of goods sold (COGS) through the quarter.",
        insight_ar: "تشير الحركة المتوازية إلى تكلفة سلع مباعة مستقرة ومتحكم بها طوال الربع."
      },
      {
        type: "pie",
        title_en: "Donut Composition: Quantity Distribution by Category",
        title_ar: "تكوين الدونات: توزيع الكمية حسب الفئة",
        xKey: "Category",
        yKeys: ["Quantity"],
        insight_en: "Home Decor leads in volume transaction count rendering 28% of overall dispatches.",
        insight_ar: "يقود ديكور المنزل في عدد المعاملات حجمياً ويمثل ٢٨٪ من إجمالي التوزيع."
      },
      {
        type: "radar",
        title_en: "Spider Assessment: Sector Volume Balance",
        title_ar: "التقييم العنكبوتي: توازن حجم القطاع",
        xKey: "Category",
        yKeys: ["Profit"],
        insight_en: "Focal distribution points out software and equipment sectors as highest density zones.",
        insight_ar: "يشير التوزيع البؤري إلى قطاعي البرمجيات والعتاد كمناطق ذات كثافة أعلى."
      },
      {
        type: "scatter",
        title_en: "Scatter Plot: Price-Quantity Elasticity Margin",
        title_ar: "مخطط مبعثر: هامش مرونة السعر والكمية",
        xKey: "Sales",
        yKeys: ["Quantity"],
        insight_en: "Shows moderate clustering around middle pricing brackets with solid volumes.",
        insight_ar: "يوضح تجمعاً معقولاً حول فئات الأسعار المتوسطة مع بقاء الأحجام قوية."
      },
      {
        type: "treemap",
        title_en: "Treemap Hierarchy: Profit Volume Breakdown",
        title_ar: "مخطط هرمي: توزيع حجم الأرباح",
        xKey: "Category",
        yKeys: ["Profit"],
        insight_en: "Provides nested rectangle visual weight showing SaaS software supremacy.",
        insight_ar: "يوفر وزناً بصرياً يظهر تفوق قطاع برمجيات الـ SaaS على البقية."
      },
      {
        type: "waterfall",
        title_en: "Waterfall Chart: Sequential Contribution Breakdown",
        title_ar: "مخطط شلال: المساهمة المتتالية للربح",
        xKey: "Category",
        yKeys: ["Profit"],
        insight_en: "Step benefits accumulate sequentially with each product group boosting the bottom-line sum.",
        insight_ar: "تتراكم المزايا التدريجية بالتتابع مع تعزيز كل مجموعة منتجات للمجموع النهائي."
      },
      {
        type: "gauge",
        title_en: "Performance Dial: Margin vs Threshold",
        title_ar: "مؤشر الأداء: قياس الهامش مقابل العتبة",
        xKey: "Profit",
        yKeys: ["Profit"],
        insight_en: "Currently sitting green with average markup levels firmly in safe profit bands.",
        insight_ar: "مستقر حالياً في المنطقة الخضراء مع بقاء مستويات الأسعار الآمنة بأمان."
      }
    ],
    pivots: [
      {
        headers: ["Category", "Sum of Sales", "Sum of Profit", "Quantity Dispatched"],
        rows: [
          ["Electronics", "112,400", "28,100", "510 items"],
          ["Fashion", "98,300", "19,660", "430 items"],
          ["Sass Software", "192,500", "67,370", "820 items"],
          ["Home Decor", "102,150", "15,320", "640 items"],
          ["Fitness Equipment", "137,150", "17,850", "280 items"],
        ]
      }
    ]
  }
};
