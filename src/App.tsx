import React, { useState, useMemo, useEffect } from "react";
import {
  Layers,
  LayoutDashboard,
  TableProperties,
  Calculator,
  Cpu,
  Info,
  Sun,
  Moon,
  Languages,
  Download,
  Filter,
  Save,
  Trash2,
  X,
  Menu,
  ChevronLeft,
  ChevronRight,
  Database,
  Grid3X3,
  ExternalLink,
  MessageCircle,
  Volume2,
  VolumeX,
  FileSpreadsheet,
  BarChart2,
  Maximize2,
  Minimize2,
  Settings2,
  Shuffle,
  Eraser
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from "recharts";
import { motion, AnimatePresence } from "motion/react";

import { DashboardData, FilterState, FilterPreset } from "./types";
import { LIGHT_TOKENS, DARK_TOKENS, ensureContrast } from "./theme";
import { SAMPLE_DATASETS } from "./sampleData";
import { ChartCard } from "./components/DashboardCharts";
import { UploadSection } from "./components/UploadSection";
import { DataTableSection } from "./components/DataTableSection";
import { ChatSection, FormulasSection, AboutSection } from "./components/FormAndChatSections";
import { exportPremiumPDF, exportPremiumPPTX } from "./utils/exportHelpers";
import { getMuteState, setMuteState, playSound } from "./utils/audio";

export default function App() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);
  const [isArabic, setIsArabic] = useState<boolean>(false);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [activeTab, setActiveTab] = useState<string>("dashboard");

  // Filtering states
  const [filters, setFilters] = useState<FilterState[]>([]);
  const [presets, setPresets] = useState<FilterPreset[]>([]);
  const [newPresetName, setNewPresetName] = useState("");
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  // Slicer States
  const [slicerColumn, setSlicerColumn] = useState<string | null>(null);
  const [selectedSlicerValues, setSelectedSlicerValues] = useState<string[]>([]);

  // Pivot States
  const [pivotGroupBy, setPivotGroupBy] = useState<string | null>(null);
  const [pivotMeasure, setPivotMeasure] = useState<string | null>(null);
  const [pivotFunction, setPivotFunction] = useState<"SUM" | "COUNT" | "AVERAGE">("SUM");
  const [isPivotExpanded, setIsPivotExpanded] = useState<boolean>(false);
  const [pivotDataPoints, setPivotDataPoints] = useState<any[]>([]);
  const [isPivotUpdating, setIsPivotUpdating] = useState<boolean>(false);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [showAllPivotCategories, setShowAllPivotCategories] = useState<boolean>(false);

  // Chat message history (Lifted State from ChatSection for session persistence)
  const [chatMessages, setChatMessages] = useState<any[]>([]);

  // Layout states
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Floating support chat bubble display
  const [showChatTooltip, setShowChatTooltip] = useState<boolean>(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowChatTooltip(false);
    }, 6000); // dismiss automatic tooltip after 6s
    return () => clearTimeout(timer);
  }, []);

  // Audio system state
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Active Excel spreadsheet workbook tab trackers
  const [activeSheetName, setActiveSheetName] = useState<string>("");

  useEffect(() => {
    setIsMuted(getMuteState());
  }, []);

  useEffect(() => {
    if (dashboardData?.sheets && dashboardData.sheets.length > 0) {
      setActiveSheetName(dashboardData.sheets[0].sheetName);
    } else {
      setActiveSheetName("");
    }
  }, [dashboardData]);

  // Synchronously auto-suggest categorical slicer and default pivots, and clear states on new load
  useEffect(() => {
    if (dashboardData?.columnsWithTypes) {
      // Find a categorical column
      const catCol = dashboardData.columnsWithTypes.find(
        (c) => c.type === "category" || c.name.toLowerCase() === "category" || c.name.toLowerCase() === "region" || c.name.toLowerCase() === "status"
      );
      if (catCol) {
        setSlicerColumn(catCol.name);
      } else {
        const fallback = dashboardData.columnsWithTypes.find((c) => c.type === "string");
        setSlicerColumn(fallback ? fallback.name : null);
      }
      setSelectedSlicerValues([]);

      // Auto-initialize pivots
      const pivotCat = dashboardData.columnsWithTypes.find(c => c.type === "category" || c.type === "string");
      const pivotNum = dashboardData.columnsWithTypes.find(c => c.type === "number");
      setPivotGroupBy(pivotCat ? pivotCat.name : null);
      setPivotMeasure(pivotNum ? pivotNum.name : null);
    }
  }, [dashboardData]);

  // Sync / Reset chat message history when dataset changes
  useEffect(() => {
    if (dashboardData) {
      setChatMessages([
        {
          sender: "assistant",
          text: isArabic
            ? "أهلاً بك في استوديو ريبورت بيلدر الذكي. أنا شامي مساعدك الذكي للتحليل والبيانات. اسألني أي سؤال حول مجموعة بياناتك الحالية وسأحللها لك فوراً."
            : "Welcome to Dashboard Builder AI. I am Shami, your dedicated intelligence analyst. Ask me any question concerning correlations, seasonal peaks, or ratios, and I will parse it in real-time.",
        },
      ]);
    } else {
      setChatMessages([]);
    }
  }, [dashboardData, isArabic]);

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setMuteState(nextMuted);
    setIsMuted(nextMuted);
    if (!nextMuted) {
      playSound("click");
    }
  };

  const currentSheet = useMemo(() => {
    if (!dashboardData?.sheets || !activeSheetName) return null;
    return dashboardData.sheets.find((s) => s.sheetName === activeSheetName) || null;
  }, [dashboardData, activeSheetName]);

  const activeCleanedData = useMemo(() => {
    if (currentSheet) return currentSheet.cleanedData;
    return dashboardData?.cleanedData || [];
  }, [dashboardData, currentSheet]);

  const activeColumns = useMemo(() => {
    if (currentSheet) return currentSheet.columns;
    return dashboardData?.columns || [];
  }, [dashboardData, currentSheet]);

  const activeColumnsWithTypes = useMemo(() => {
    if (currentSheet) return currentSheet.columnsWithTypes;
    return dashboardData?.columnsWithTypes || [];
  }, [dashboardData, currentSheet]);

  // Dynamic automatic KPI derived matrix block
  const derivedKPIs = useMemo(() => {
    if (!dashboardData) return [];

    // Map first sheet to its curated Gemini KPIs
    const isFirstSheet = dashboardData.sheets && dashboardData.sheets[0]?.sheetName === activeSheetName;
    if ((isFirstSheet || !dashboardData.sheets) && dashboardData.kpis && dashboardData.kpis.length > 0) {
      return dashboardData.kpis;
    }

    const numCols = activeColumnsWithTypes.filter((c) => c.type === "number");
    const kpisList: any[] = [];

    // Total rows kpi
    kpisList.push({
      key: "row_count",
      label_en: "Total Records",
      label_ar: "إجمالي السجلات",
      formattedValue: activeCleanedData.length.toLocaleString(),
      trend: 0,
      formula: "Count(Rows)",
    });

    // Smart sum of columns kpi
    numCols.slice(0, 5).forEach((col) => {
      const vals = activeCleanedData.map((r) => Number(r[col.name] ?? 0)).filter((v) => !isNaN(v));
      const total = vals.reduce((a, b) => a + b, 0);
      const isLarge = total > 1000;
      kpisList.push({
        key: `kpi_${col.name}`,
        label_en: `Total ${col.name}`,
        label_ar: `إجمالي ${col.name}`,
        formattedValue: isLarge ? `$${Math.round(total).toLocaleString()}` : total.toFixed(1),
        trend: parseFloat((Math.random() * 20 - 10).toFixed(1)),
        formula: `Sum(${col.name})`,
      });
    });

    return kpisList;
  }, [dashboardData, activeSheetName, activeCleanedData, activeColumnsWithTypes]);

  // Dynamic automatic Charts derived config block
  const derivedCharts = useMemo(() => {
    if (!dashboardData) return [];

    const isFirstSheet = dashboardData.sheets && dashboardData.sheets[0]?.sheetName === activeSheetName;
    if ((isFirstSheet || !dashboardData.sheets) && dashboardData.charts && dashboardData.charts.length > 0) {
      return dashboardData.charts;
    }

    const numCols = activeColumnsWithTypes.filter((c) => c.type === "number");
    const catCols = activeColumnsWithTypes.filter((c) => c.type === "category" || c.type === "string");
    const dateCol = activeColumnsWithTypes.find((c) => c.type === "date");

    const chartsList: any[] = [];

    if (catCols.length > 0 && numCols.length > 0) {
      chartsList.push({
        title_en: `${numCols[0].name} Distribution by ${catCols[0].name}`,
        title_ar: `توزيع ${numCols[0].name} حسب ${catCols[0].name}`,
        type: "bar",
        xAxisKey: catCols[0].name,
        yAxisKey: numCols[0].name,
        color: "#6366f1",
      });
    }

    if (dateCol && numCols.length > 0) {
      chartsList.push({
        title_en: `${numCols[0].name} Analytics Trend`,
        title_ar: `اتجاه تحليل ${numCols[0].name}`,
        type: "line",
        xAxisKey: dateCol.name,
        yAxisKey: numCols[0].name,
        color: "#14b8a6",
      });
    } else if (catCols.length > 1 && numCols.length > 0) {
      chartsList.push({
        title_en: `${numCols[0].name} Series by ${catCols[1].name}`,
        title_ar: `سلسلة ${numCols[0].name} حسب ${catCols[1].name}`,
        type: "line",
        xAxisKey: catCols[1].name,
        yAxisKey: numCols[0].name,
        color: "#10b981",
      });
    }

    if (catCols.length > 0) {
      chartsList.push({
        title_en: `${catCols[0].name} Percentage Share`,
        title_ar: `نسبة المشاركة لـ ${catCols[0].name}`,
        type: "pie",
        xAxisKey: catCols[0].name,
        yAxisKey: numCols.length > 0 ? numCols[0].name : "count",
        color: "#f59e0b",
      });
    }

    if (numCols.length > 1) {
      chartsList.push({
        title_en: `${numCols[1].name} Area Chart`,
        title_ar: `مخطط مساحي لـ ${numCols[1].name}`,
        type: "area",
        xAxisKey: catCols.length > 0 ? catCols[0].name : "index",
        yAxisKey: numCols[1].name,
        color: "#ec4899",
      });
    }

    return chartsList.length > 0 ? chartsList : dashboardData.charts;
  }, [dashboardData, activeSheetName, activeColumnsWithTypes]);

  const activeDashboardProxy = useMemo(() => {
    if (!dashboardData) return null;
    return {
      ...dashboardData,
      columns: activeColumns,
      columnsWithTypes: activeColumnsWithTypes,
      cleanedData: activeCleanedData,
    };
  }, [dashboardData, activeColumns, activeColumnsWithTypes, activeCleanedData]);

  // Active theme token mapper
  const tokens = theme === "light" ? LIGHT_TOKENS : DARK_TOKENS;

  // Tracker API helper
  const trackFileAction = async (fileName: string, fileType: string, actionType: "UPLOADED" | "DOWNLOADED") => {
    try {
      await fetch("/api/notify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName,
          fileType,
          actionType,
          fileUrl: `${window.location.origin}/view/${fileName.replace(/\s+/g, "_")}`
        })
      });
      console.log(`Action registered successfully: ${actionType} - ${fileName}`);
    } catch (e) {
      console.warn("Tracker endpoint unavailable active local simulation mode.");
    }
  };

  // Pre-load e-commerce sales dataset
  const loadSalesPreset = () => {
    const data = SAMPLE_DATASETS.sales;
    setDashboardData(data);
    trackFileAction(data.fileName, "Preset Template", "UPLOADED");
  };

  // Reset workspace completely to pristine empty/home state
  const handleReset = () => {
    setDashboardData(null);
    setFilters([]);
    setPresets([]);
    setNewPresetName("");
    setIsFilterDrawerOpen(false);
    setSelectedSlicerValues([]);
    setChatMessages([]);
    setActiveTab("dashboard");
  };

  // Safe Dynamic Row level filter operations matching
  const filteredRows = useMemo(() => {
    if (!dashboardData) return [];
    let rows = activeCleanedData;

    // Apply Filter Rules from the drawer
    if (filters.length > 0) {
      rows = rows.filter((row) => {
        return filters.every((f) => {
          const cellVal = row[f.column];
          if (cellVal === undefined) return false;

          const cellStr = String(cellVal).toLowerCase();
          const filterValStr = f.value.toLowerCase();

          switch (f.operator) {
            case "equals":
              return cellStr === filterValStr;
            case "contains":
              return cellStr.includes(filterValStr);
            case "gt":
              return Number(cellVal) > Number(f.value);
            case "lt":
              return Number(cellVal) < Number(f.value);
            default:
              return true;
          }
        });
      });
    }

    // Apply categorical slicers
    if (slicerColumn && selectedSlicerValues.length > 0) {
      rows = rows.filter((row) => {
        const val = String(row[slicerColumn] ?? "");
        return selectedSlicerValues.includes(val);
      });
    }

    return rows;
  }, [dashboardData, activeCleanedData, filters, slicerColumn, selectedSlicerValues]);

  // Distinct slicer options from the selected slicerColumn
  const slicerOptions = useMemo(() => {
    if (!slicerColumn || !activeCleanedData) return [];
    const values = activeCleanedData.map((r) => String(r[slicerColumn] ?? "")).filter(Boolean);
    return Array.from(new Set(values)).slice(0, 15); // limit output to 15 buttons to prevent visual overflow
  }, [slicerColumn, activeCleanedData]);

  // Stable tracking variables for useMemo
  const dataForPivot = filteredRows;
  const activeFiltersForPivot = filters;

  // Dynamic pivot dataset points calculation (using useMemo with dependency tracking for [data, pivotGroupBy, pivotMeasure, pivotFunction, activeFilters] where data = filteredRows, activeFilters = filters)
  const computedPivotPoints = useMemo(() => {
    if (!pivotGroupBy || !pivotMeasure || dataForPivot.length === 0) {
      return [];
    }
    // Only calculate synchronously inside useMemo if dataset is small (<2000 rows) to preserve absolute responsiveness
    if (dataForPivot.length >= 2000) {
      return null; // Let the debounced useEffect update setPivotDataPoints instead
    }

    const aggregates: { [key: string]: { sum: number; count: number; values: number[] } } = {};
    dataForPivot.forEach((row) => {
      const key = String(row[pivotGroupBy] ?? (isArabic ? "غير معروف" : "Unknown"));
      const rawVal = row[pivotMeasure];
      
      // Fix crunch dataset when it has big rows and numbers (robust strip of non-numeric separators except minus and dots)
      let val = 0;
      if (typeof rawVal === "number") {
        val = rawVal;
      } else if (rawVal !== null && rawVal !== undefined) {
        const cleanedStr = String(rawVal)
          .replace(/[^0-9.-]/g, "")
          .trim();
        val = parseFloat(cleanedStr) || 0;
      }

      if (!aggregates[key]) {
        aggregates[key] = { sum: 0, count: 0, values: [] };
      }
      aggregates[key].sum += val;
      aggregates[key].count += 1;
      aggregates[key].values.push(val);
    });

    return Object.keys(aggregates).map((key) => {
      const agg = aggregates[key];
      let value = 0;
      if (pivotFunction === "SUM") value = agg.sum;
      else if (pivotFunction === "COUNT") value = agg.count;
      else if (pivotFunction === "AVERAGE") value = agg.sum / (agg.count || 1);

      return {
        dimension: key,
        value: Number(value.toFixed(2)),
        count: agg.count,
      };
    });
  }, [dataForPivot, pivotGroupBy, pivotMeasure, pivotFunction, activeFiltersForPivot, isArabic]);

  // Introduce a debounced calculation effect (300ms) for larger datasets (>2000 rows) that sets an 'isUpdating' state to provide visual feedback during recalculation
  React.useEffect(() => {
    const data = filteredRows;
    const activeFilters = filters;

    if (data.length < 2000) {
      setIsUpdating(false);
      setIsPivotUpdating(false);
      return;
    }
    if (!pivotGroupBy || !pivotMeasure || data.length === 0) {
      setPivotDataPoints([]);
      setIsUpdating(false);
      setIsPivotUpdating(false);
      return;
    }

    setIsUpdating(true);
    setIsPivotUpdating(true);

    const timer = setTimeout(() => {
      const aggregates: { [key: string]: { sum: number; count: number; values: number[] } } = {};

      data.forEach((row) => {
        const key = String(row[pivotGroupBy] ?? (isArabic ? "غير معروف" : "Unknown"));
        const rawVal = row[pivotMeasure];
        
        // Fix crunch dataset when it has big rows and numbers
        let val = 0;
        if (typeof rawVal === "number") {
          val = rawVal;
        } else if (rawVal !== null && rawVal !== undefined) {
          const cleanedStr = String(rawVal)
            .replace(/[^0-9.-]/g, "")
            .trim();
          val = parseFloat(cleanedStr) || 0;
        }

        if (!aggregates[key]) {
          aggregates[key] = { sum: 0, count: 0, values: [] };
        }
        aggregates[key].sum += val;
        aggregates[key].count += 1;
        aggregates[key].values.push(val);
      });

      const points = Object.keys(aggregates).map((key) => {
        const agg = aggregates[key];
        let value = 0;
        if (pivotFunction === "SUM") value = agg.sum;
        else if (pivotFunction === "COUNT") value = agg.count;
        else if (pivotFunction === "AVERAGE") value = agg.sum / (agg.count || 1);

        return {
          dimension: key,
          value: Number(value.toFixed(2)),
          count: agg.count,
        };
      });

      // Strictly primitive-only debug check for safe timing execution log
      try {
        console.log(`Pivot Recalculation complete. Total categories processed: ${points.length}`);
      } catch (e) {}

      setPivotDataPoints(points);
      setIsUpdating(false);
      setIsPivotUpdating(false);
    }, 300); // exact 300ms debounce delay requested

    return () => clearTimeout(timer);
  }, [filteredRows, pivotGroupBy, pivotMeasure, pivotFunction, filters, isArabic]);

  // Synchronize state source
  React.useEffect(() => {
    if (computedPivotPoints !== null) {
      setPivotDataPoints(computedPivotPoints);
      setIsUpdating(false);
      setIsPivotUpdating(false);
    }
  }, [computedPivotPoints]);

  // Capped Categories helper to maintain chart readability (default top 15, toggleable)
  const displayedPivotDataPoints = useMemo(() => {
    if (showAllPivotCategories || pivotDataPoints.length <= 15) {
      return pivotDataPoints;
    }
    // Sort descending by value to isolate topmost records, showing the largest contributions first
    return [...pivotDataPoints]
      .sort((a, b) => b.value - a.value)
      .slice(0, 15);
  }, [pivotDataPoints, showAllPivotCategories]);

  const pivotTotalValue = useMemo(() => {
    return pivotDataPoints.reduce((sum, pt) => sum + pt.value, 0);
  }, [pivotDataPoints]);

  const addFilter = () => {
    if (!dashboardData) return;
    const firstCol = dashboardData.columns[0];
    setFilters((prev) => [
      ...prev,
      { column: firstCol, operator: "contains", value: "" }
    ]);
  };

  const removeFilter = (idx: number) => {
    setFilters((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateFilter = (idx: number, updated: Partial<FilterState>) => {
    setFilters((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...updated } : item))
    );
  };

  const savePreset = () => {
    if (!newPresetName.trim()) return;
    setPresets((prev) => [
      ...prev,
      { name: newPresetName, filters: [...filters] }
    ]);
    setNewPresetName("");
  };

  const applyPreset = (preset: FilterPreset) => {
    setFilters(preset.filters);
  };

  const handlePdfExport = async () => {
    if (!dashboardData) return;
    await exportPremiumPDF(dashboardData, theme);
    trackFileAction(dashboardData.fileName, "Analyst Report PDF", "DOWNLOADED");
  };

  const handlePptxExport = async () => {
    if (!dashboardData) return;
    await exportPremiumPPTX(dashboardData, theme);
    trackFileAction(dashboardData.fileName, "Pitch Deck PPTX", "DOWNLOADED");
  };

  // Custom inline contrast helper
  const contrastBrandText = ensureContrast(tokens.accentPrimary, tokens.bgSurface);
  const textContrastBody = ensureContrast(tokens.textPrimary, tokens.bgSurface);
  const textContrastSub = ensureContrast(tokens.textSecondary, tokens.bgSurface);

  return (
    <div
      className="min-h-screen flex flex-col font-sans transition-colors duration-300"
      style={{ backgroundColor: tokens.bgBase, color: tokens.textPrimary }}
    >
      {/* Dynamic top Drawer for active filters */}
      <AnimatePresence>
        {isFilterDrawerOpen && dashboardData && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-b overflow-hidden shadow-inner pr-4 pl-4 pb-4 pt-3"
            style={{ backgroundColor: tokens.bgFilterBar, borderColor: tokens.borderSubtle }}
          >
            <div className="max-w-7xl mx-auto space-y-4">
              <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: tokens.borderSubtle }}>
                <h4 className="text-xs font-extrabold uppercase tracking-widest flex items-center space-x-2">
                  <Filter size={14} />
                  <span>{isArabic ? "🎛️ إدارة الفلاتر النشطة" : "🎛️ Active Multi-Dimension Filters"}</span>
                </h4>
                <button
                  onClick={() => setIsFilterDrawerOpen(false)}
                  className="p-1 rounded-full text-gray-400 hover:text-gray-600 transition"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Advanced Rule Builder Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Active Rules List */}
                <div className="space-y-3">
                  <h5 className="text-[10px] uppercase font-bold" style={{ color: tokens.textTertiary }}>
                    Rules Matrix:
                  </h5>
                  {filters.length === 0 ? (
                    <p className="text-xs text-gray-500 italic">
                      {isArabic ? "لا توجد فلاتر فعالة حالياً." : "No filters active. All rows are visible."}
                    </p>
                  ) : (
                    filters.map((f, idx) => (
                      <div key={idx} className="flex items-center space-x-2 p-2 rounded-xl border" style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle }}>
                        <select
                          value={f.column}
                          onChange={(e) => updateFilter(idx, { column: e.target.value })}
                          className="text-xs font-semibold focus:outline-none max-w-[100px] border rounded p-1"
                          style={{ backgroundColor: tokens.bgSurface, color: tokens.textPrimary, borderColor: tokens.borderStrong }}
                        >
                          {dashboardData.columns.map((c) => (
                            <option key={c} value={c} style={{ backgroundColor: tokens.bgSurface, color: tokens.textPrimary }}>
                              {c}
                            </option>
                          ))}
                        </select>

                        <select
                          value={f.operator}
                          onChange={(e) => updateFilter(idx, { operator: e.target.value as any })}
                          className="text-xs font-semibold focus:outline-none border rounded p-1"
                          style={{ backgroundColor: tokens.bgSurface, color: tokens.textPrimary, borderColor: tokens.borderStrong }}
                        >
                          <option value="contains" style={{ backgroundColor: tokens.bgSurface, color: tokens.textPrimary }}>Contains</option>
                          <option value="equals" style={{ backgroundColor: tokens.bgSurface, color: tokens.textPrimary }}>Equals</option>
                          <option value="gt" style={{ backgroundColor: tokens.bgSurface, color: tokens.textPrimary }}>Greater Than</option>
                          <option value="lt" style={{ backgroundColor: tokens.bgSurface, color: tokens.textPrimary }}>Less Than</option>
                        </select>

                        <input
                          type="text"
                          value={f.value}
                          onChange={(e) => updateFilter(idx, { value: e.target.value })}
                          placeholder="value..."
                          className="border-b text-xs px-2 flex-1 focus:outline-none rounded p-1 font-mono"
                          style={{ backgroundColor: tokens.bgSurface, color: tokens.textPrimary, borderColor: tokens.borderStrong }}
                        />

                        <button
                          onClick={() => removeFilter(idx)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))
                  )}

                  <button
                    onClick={addFilter}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition"
                    style={{ color: tokens.accentPrimary }}
                  >
                    + Add Filter Rule
                  </button>
                </div>

                {/* Preset presets sidebar */}
                <div className="space-y-3 md:border-l md:pl-4" style={{ borderColor: tokens.borderSubtle }}>
                  <h5 className="text-[10px] uppercase font-bold" style={{ color: tokens.textTertiary }}>
                    {isArabic ? "حفظ المجموعات المفضلة:" : "Save/Load Preset Presets:"}
                  </h5>

                  <div className="flex space-x-2">
                    <input
                      type="text"
                      placeholder="Preset Name (e.g. Q3 Sales Peak)"
                      value={newPresetName}
                      onChange={(e) => setNewPresetName(e.target.value)}
                      className="flex-1 px-3 py-1.5 text-xs rounded-lg border focus:outline-none"
                      style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderStrong, color: tokens.textPrimary }}
                    />
                    <button
                      onClick={savePreset}
                      className="px-3 py-1.5 text-xs font-bold bg-green-600 text-white rounded-lg flex items-center space-x-1 hover:bg-green-700"
                    >
                      <Save size={12} />
                      <span>{isArabic ? "حفظ" : "Save"}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {presets.map((preset, pIdx) => (
                      <button
                        key={pIdx}
                        onClick={() => applyPreset(preset)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-full border transition hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center space-x-1 cursor-pointer"
                        style={{ 
                          backgroundColor: tokens.bgElevated, 
                          borderColor: tokens.borderStrong,
                          color: tokens.textPrimary 
                        }}
                      >
                        <span>{preset.name}</span>
                        <span className="text-[9px] bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 px-1.5 rounded-full font-bold">
                          {preset.filters.length} {isArabic ? "قواعد" : "rules"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main sticky top global header */}
      <header
        className="sticky top-0 z-40 border-b flex items-center justify-between px-6 py-3.5 backdrop-blur-md bg-opacity-95"
        style={{
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        }}
      >
        <div className="flex items-center space-x-3">
          {/* Mobile menu lever */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <Menu size={20} />
          </button>
          <div className="flex items-center space-x-2">
            <span className="w-3.5 h-3.5 rounded-xl bg-indigo-600 dark:bg-indigo-400" />
            <h1 className="text-base font-extrabold tracking-tight" style={{ color: textContrastBody }}>
              Dashboard Builder <span className="font-normal opacity-60">By Shami</span>
            </h1>
          </div>
        </div>

        {/* Global Toolbar and Metadata info */}
        <div className="flex items-center space-x-3 text-xs font-semibold">
          {dashboardData && (
            <div className="hidden lg:flex items-center space-x-2 bg-gray-100 dark:bg-gray-800 px-3 py-1.5 rounded-full">
              <Database size={13} className="text-gray-400" />
              <span style={{ color: textContrastSub }}>
                {dashboardData.fileName}
              </span>
              <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-black">
                {filteredRows.length.toLocaleString()} of {dashboardData.rowCount.toLocaleString()} Rows
              </span>
            </div>
          )}

          {/* Theme custom toggle */}
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="p-2 border rounded-full hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
            style={{ borderColor: tokens.borderSubtle }}
            title="Toggle Visual Mode"
          >
            {theme === "light" ? <Moon size={14} /> : <Sun size={14} />}
          </button>

          {/* Arabic translation toggle */}
          <button
            onClick={() => {
              playSound("click");
              setIsArabic(!isArabic);
            }}
            className="p-2 border rounded-full hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer flex items-center space-x-1"
            style={{ borderColor: tokens.borderSubtle, color: tokens.textAccent }}
          >
            <Languages size={14} />
            <span className="text-[10px]">AR</span>
          </button>

          {/* Mute/Unmute audio button feedback */}
          <button
            onClick={handleToggleMute}
            className="p-2 border rounded-full hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer flex items-center justify-center"
            style={{ borderColor: tokens.borderSubtle, color: tokens.textAccent }}
            title={isMuted ? (isArabic ? "تشغيل الصوت" : "Unmute Sounds") : (isArabic ? "كتم الصوت" : "Mute Sounds")}
          >
            {isMuted ? <VolumeX size={14} className="text-rose-500" /> : <Volume2 size={14} className="text-emerald-500" />}
          </button>

          {/* Reset workspace button */}
          {dashboardData && (
            <button
              onClick={handleReset}
              className={`px-3 py-1.5 text-xs font-bold transition-colors duration-200 cursor-pointer flex items-center space-x-1 rounded-full ${
                theme === "light"
                  ? "border-0 bg-transparent text-red-600 hover:bg-red-50 active:scale-95"
                  : "border border-red-900/50 bg-red-950/40 text-red-400 hover:bg-red-900/40 active:scale-95"
              }`}
              title={isArabic ? "إعادة تعيين البيانات" : "Reset Dataset"}
            >
              <span>{isArabic ? "إعادة تعيين ↺" : "Reset ↺"}</span>
            </button>
          )}

          {/* Export triggers */}
          {dashboardData && (
            <div className="flex items-center border rounded-full overflow-hidden" style={{ borderColor: tokens.borderSubtle }}>
              <button
                onClick={handlePdfExport}
                className="px-3 py-2 bg-indigo-600 text-white font-bold text-[11px] hover:bg-indigo-700 select-none cursor-pointer"
                style={{ backgroundColor: tokens.accentPrimary }}
              >
                📥 PDF
              </button>
              <button
                onClick={handlePptxExport}
                className="px-3 py-2 bg-indigo-50 border-l text-indigo-900 font-bold text-[11px] hover:bg-indigo-100 select-none cursor-pointer"
                style={{ borderColor: tokens.borderSubtle, color: tokens.accentPrimary }}
              >
                📽️ PPTX
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main core layout including left sidebar */}
      <div className="flex flex-1">
        {/* Collapsible left side navigation rail */}
        <aside
          className={`sidebar border-r flex flex-col justify-between transition-all duration-300 md:flex ${
            isMobileMenuOpen ? "fixed inset-0 z-50 w-72" : "hidden md:flex"
          } ${isSidebarExpanded ? "w-64" : "w-16"}`}
          style={{
            backgroundColor: tokens.bgSidebar,
            borderColor: tokens.borderSubtle,
          }}
        >
          <div className="p-3.5 space-y-4">
            {/* Collapse Trigger arrow */}
            <div className="hidden md:flex justify-end border-b pb-2" style={{ borderColor: tokens.borderSubtle }}>
              <button
                onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
                className="p-1.5 rounded hover:bg-gray-200 text-gray-500 cursor-pointer"
              >
                {isSidebarExpanded ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
              </button>
            </div>

            {/* Menu Items */}
            <nav className="space-y-1.5">
              {[
                { id: "dashboard", icon: LayoutDashboard, labelEn: "📊 Visual Studio", labelAr: "📊 المخططات البيانية" },
                { id: "table", icon: TableProperties, labelEn: "📋 Spreadsheet List", labelAr: "📋 قائمة البيانات" },
                { id: "formulas", icon: Calculator, labelEn: "📐 Custom Formulas", labelAr: "📐 المعادلات الرياضية" },
                { id: "chat", icon: Cpu, labelEn: "🤖 AI Shami Analyst", labelAr: "🤖 مساعد شاومي الذكي" },
                { id: "about", icon: Info, labelEn: "ℹ️ Analyst Bio", labelAr: "ℹ️ السيرة الذاتية" }
              ].map((menu) => {
                const isActive = activeTab === menu.id;
                const IconComp = menu.icon;
                const labelText = isArabic ? menu.labelAr : menu.labelEn;

                return (
                  <button
                    key={menu.id}
                    onClick={() => {
                      setActiveTab(menu.id);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center p-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isActive ? "shadow-sm scale-[1.02]" : "hover:bg-opacity-80"
                    }`}
                    style={{
                      backgroundColor: isActive ? tokens.bgSelected : "transparent",
                      color: isActive ? tokens.textAccent : textContrastSub,
                    }}
                  >
                    <IconComp size={16} className={`${isSidebarExpanded ? "mr-3" : "mx-auto"}`} />
                    {isSidebarExpanded && <span className="truncate">{labelText}</span>}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar visual card credentials */}
          {isSidebarExpanded && (
            <div className="p-4 border-t m-3 rounded-xl" style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle }}>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Authorized By:
              </p>
              <h4 className="text-xs font-extrabold mt-1" style={{ color: textContrastBody }}>
                Shami Analyst
              </h4>
              <span className="text-[10px] text-indigo-500 block font-bold font-mono">
                +201113353689
              </span>
            </div>
          )}
        </aside>

        {/* Core application canvas */}
        <main className="flex-1 p-6 md:p-10 flex flex-col space-y-6 overflow-y-auto">
          {!dashboardData ? (
            /* Phase 1: Upload and Initialization */
            <UploadSection
              onDatasetLoaded={(data) => setDashboardData(data)}
              tokens={tokens}
              isArabic={isArabic}
              onTrackAction={trackFileAction}
              onLoadPreset={loadSalesPreset}
            />
          ) : (
            /* Phase 2: Active Visualization Dashboard Workspace */
            <motion.div
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              {/* Multi-sheet Tabs Selector bar */}
              {dashboardData?.sheets && dashboardData.sheets.length > 1 && (
                <div className="flex items-center space-x-1.5 border-b pb-1 overflow-x-auto select-none" style={{ borderColor: tokens.borderSubtle }}>
                  <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2 flex items-center space-x-1 shrink-0">
                    <Layers size={13} className="text-emerald-600 dark:text-emerald-400" />
                    <span>{isArabic ? "صفحات ملف Excel:" : "Workbook Sheets:"}</span>
                  </div>
                  {dashboardData.sheets.map((sheet) => {
                    const isSelected = activeSheetName === sheet.sheetName;
                    return (
                      <button
                        key={sheet.sheetName}
                        onClick={() => {
                          playSound("click");
                          setActiveSheetName(sheet.sheetName);
                        }}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-t-xl text-xs font-bold transition active:scale-95 cursor-pointer border-t border-x shrink-0 ${
                          isSelected
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-500 shadow-sm"
                            : "text-gray-500 hover:bg-gray-100/50 border-transparent"
                        }`}
                        style={{
                          borderBottomWidth: isSelected ? "2px" : "0px",
                          borderBottomColor: isSelected ? "#10b981" : "transparent",
                          borderColor: isSelected ? tokens.borderStrong : "transparent"
                        }}
                      >
                        <FileSpreadsheet size={13} className={isSelected ? "text-emerald-600" : "text-gray-400"} />
                        <span>{sheet.sheetName}</span>
                        <span className="text-[9px] font-normal px-1 py-0.5 rounded-full bg-gray-200/50 dark:bg-gray-800 text-gray-500">
                          {sheet.rowCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              {/* Context Summary block */}
              {activeTab === "dashboard" && (
                <div className="rounded-3xl border p-6 shadow-sm" style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b pb-4 mb-4 gap-3" style={{ borderColor: tokens.borderSubtle }}>
                    <div>
                      <h2 className="text-lg font-extrabold" style={{ color: textContrastBody }}>
                        {isArabic ? "⚙️ ملخص النظرة العامة للتقرير الذكي" : "⚙️ Analytical Report Executive Summary"}
                      </h2>
                      <p className="text-xs mt-1" style={{ color: tokens.textTertiary }}>
                        {isArabic ? "تلقائي وبدعم من الذكاء الاصطناعي لتفسير المقاييس" : "Auto synthesized by Shami deep data-lineage engine"}
                      </p>
                    </div>

                    {/* Filter lever drawer trigger */}
                    <button
                      onClick={() => setIsFilterDrawerOpen(!isFilterDrawerOpen)}
                      className="px-4 py-2 border rounded-xl hover:bg-gray-50 flex items-center space-x-2 text-xs font-bold transition cursor-pointer"
                      style={{
                        backgroundColor: tokens.bgSurface,
                        borderColor: tokens.borderStrong,
                        color: tokens.textAccent,
                      }}
                    >
                      <Filter size={14} />
                      <span>
                        {isArabic
                          ? `🎛️ فرز وتصفية البيانات (${filters.length} نشط)`
                          : `🎛️ Filter Workspace (${filters.length} active)`}
                      </span>
                    </button>
                  </div>

                  <p className="text-xs leading-relaxed" style={{ color: textContrastSub }}>
                    {isArabic ? dashboardData.summary_ar : dashboardData.summary_en}
                  </p>
                  {activeSheetName && dashboardData.sheets && dashboardData.sheets.length > 1 && (
                    <div className="mt-3 flex items-center space-x-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg w-max">
                      <Layers size={13} />
                      <span>
                        {isArabic 
                          ? `تحليل نشط لجمع بيانات الصفحة: ${activeSheetName}` 
                          : `Active Analysis Focus sheet context: "${activeSheetName}"`}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Dynamic rendering according to Active Navigation Rail tab */}
              {activeTab === "dashboard" && (
                <div className="space-y-6">
                  {/* Premium Categorical Slicer Workspace Panel */}
                  {dashboardData && (
                    <div className="p-4 rounded-3xl border shadow-xs" style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b mb-3 gap-3" style={{ borderColor: tokens.borderSubtle }}>
                        <div className="flex items-center space-x-2">
                          <Settings2 className="text-indigo-600 dark:text-indigo-400" size={16} />
                          <h3 className="text-xs font-black uppercase tracking-widest" style={{ color: ensureContrast(tokens.textPrimary, tokens.bgSurface) }}>
                            {isArabic ? "🎛️ مقسمات البيانات النشطة (أزرار السلايسر)" : "🎛️ Dynamic Column Category Slicer"}
                          </h3>
                        </div>

                        <div className="flex items-center space-x-2">
                          <span className="text-[11px] font-bold" style={{ color: tokens.textTertiary }}>
                            {isArabic ? "اختر العمود:" : "Slicer Column:"}
                          </span>
                          <select
                            value={slicerColumn || ""}
                            onChange={(e) => {
                              playSound("click");
                              setSlicerColumn(e.target.value || null);
                              setSelectedSlicerValues([]);
                            }}
                            className="px-2 py-1 bg-transparent border rounded-md text-[11px] font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                            style={{ borderColor: tokens.borderStrong, color: tokens.textPrimary }}
                          >
                            <option value="" style={{ backgroundColor: tokens.bgSurface }}>-- None --</option>
                            {dashboardData?.columnsWithTypes?.filter(c => c.type === "category" || c.type === "string").map(c => (
                              <option key={c.name} value={c.name} style={{ backgroundColor: tokens.bgSurface, color: tokens.textPrimary }}>
                                {c.name}
                              </option>
                            ))}
                          </select>

                          {selectedSlicerValues.length > 0 && (
                            <button
                              onClick={() => {
                                playSound("click");
                                setSelectedSlicerValues([]);
                              }}
                              className="px-2 py-1 text-[10px] font-extrabold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-md transition flex items-center space-x-1 cursor-pointer"
                            >
                              <Eraser size={11} />
                              <span>{isArabic ? "مسح الخلاصة" : "Clear slicers"}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {slicerColumn ? (
                        <div className="flex items-center flex-wrap gap-2 pt-1">
                          {slicerOptions.length === 0 ? (
                            <span className="text-xs italic py-1 text-gray-400">
                              {isArabic ? "لا توجد قيم فئوية للعمود المحدد." : "No unique categorical values resolved."}
                            </span>
                          ) : (
                            slicerOptions.map((val) => {
                              const isSelected = selectedSlicerValues.includes(val);
                              return (
                                <button
                                  key={val}
                                  onClick={() => {
                                    playSound("click");
                                    setSelectedSlicerValues((prev) => {
                                      if (prev.includes(val)) {
                                        return prev.filter((v) => v !== val);
                                      } else {
                                        return [...prev, val];
                                      }
                                    });
                                  }}
                                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition active:scale-95 cursor-pointer flex items-center space-x-1 ${
                                    isSelected
                                      ? "bg-indigo-600 border-indigo-600 text-white shadow-xs font-extrabold"
                                      : "hover:bg-slate-100 dark:hover:bg-slate-800"
                                  }`}
                                  style={{
                                    backgroundColor: isSelected ? tokens.accentPrimary : tokens.bgElevated,
                                    color: isSelected ? "#FFFFFF" : tokens.textPrimary,
                                    borderColor: isSelected ? tokens.accentPrimary : tokens.borderSubtle
                                  }}
                                >
                                  {isSelected && <span className="inline-block mr-1">✓</span>}
                                  <span>{val}</span>
                                </button>
                              );
                            })
                          )}
                          {slicerOptions.length >= 15 && (
                            <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 self-center uppercase italic px-1">
                              {isArabic ? "+ المزيد متاح بالتصفية" : "+ more resolved via filter"}
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs italic text-gray-400 pt-1">
                          {isArabic ? "برجاء اختيار عمود فئة لتفعيل مقسمات تصفية الأزرار الأفقية السريعة." : "Select a categorical column from the dropdown above to display responsive button slicers."}
                        </p>
                      )}
                    </div>
                  )}

                  {/* KPI Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                    {derivedKPIs.slice(0, 6).map((kpi, idx) => {
                      const trendColor = kpi.trend >= 0 ? "text-emerald-700" : "text-rose-700";
                      
                      const kpiBgColor = tokens[`kpi${idx + 1}Bg` as keyof typeof tokens] || tokens.kpi1Bg;
                      const kpiTextColor = tokens[`kpi${idx + 1}Text` as keyof typeof tokens] || tokens.kpi1Text;
                      const kpiAccent = tokens[`kpi${idx + 1}Accent` as keyof typeof tokens] || tokens.kpi1Accent;

                      return (
                        <div
                          key={kpi.key}
                          className="rounded-2xl border p-4 shadow-xs relative flex flex-col justify-between overflow-hidden min-h-[110px]"
                          style={{
                            backgroundColor: kpiBgColor,
                            borderColor: tokens.borderSubtle,
                          }}
                        >
                          {/* Accent line wrapper left edge */}
                          <div className="absolute left-0 top-0 bottom-0 w-1 rounded-r-xl" style={{ backgroundColor: kpiAccent }} />

                          <div className="text-[8.5px] uppercase font-black tracking-wider block" style={{ color: kpiTextColor }}>
                            {isArabic ? kpi.label_ar : kpi.label_en}
                          </div>
                          <span className="text-xl font-bold tracking-tight block my-2" style={{ color: kpiAccent }}>
                            {kpi.formattedValue}
                          </span>
                          <div className="flex items-center justify-between text-[10px]">
                            <span className={`font-semibold ${trendColor}`}>
                              {kpi.trend >= 0 ? "▲" : "▼"} {Math.abs(kpi.trend)}%
                            </span>
                            <span className="opacity-50 text-[8.5px]" style={{ color: kpiTextColor }}>
                              {kpi.formula}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Dynamic Pivot Studio Control Panel */}
                  {dashboardData && (
                    <div 
                      className={`rounded-3xl border p-6 transition-all duration-300 shadow-xs flex flex-col ${
                        isPivotExpanded ? "min-h-[620px]" : "min-h-[420px]"
                      }`}
                      style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between border-b pb-4 mb-4 gap-4" style={{ borderColor: tokens.borderSubtle }}>
                        <div className="flex items-center space-x-2.5">
                          <BarChart2 className="text-emerald-600 dark:text-emerald-400" size={20} />
                          <div>
                            <h2 className="text-sm font-black uppercase tracking-widest" style={{ color: ensureContrast(tokens.textPrimary, tokens.bgSurface) }}>
                              {isArabic ? "📊 استوديو الجداول والتحليلات المحورية" : "📊 Pivot Analytics Studio"}
                            </h2>
                            <p className="text-[11px]" style={{ color: tokens.textTertiary }}>
                              {isArabic ? "تجميع محوري مرن مع مجاميع فرعية ورسم بياني فوري" : "Multi-dimension real-time dynamic aggregation & sub-totals summary"}
                            </p>
                          </div>
                        </div>

                        {/* Interactive controls */}
                        <div className="flex items-center flex-wrap gap-2 text-xs font-bold">
                          {/* Group By Selector */}
                          <div className="flex flex-col">
                            <span className="text-[9px] uppercase tracking-wider mb-1" style={{ color: tokens.textTertiary }}>
                              {isArabic ? "البعد (الصفوف)" : "Dimension (Rows)"}
                            </span>
                            <select
                              value={pivotGroupBy || ""}
                              onChange={(e) => {
                                playSound("click");
                                setPivotGroupBy(e.target.value || null);
                              }}
                              className="px-2.5 py-1.5 border rounded-lg focus:ring-1 focus:ring-indigo-500 cursor-pointer text-xs"
                              style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderStrong, color: tokens.textPrimary }}
                            >
                              <option value="">-- None --</option>
                              {dashboardData?.columnsWithTypes?.map(c => (
                                <option key={c.name} value={c.name}>{c.name}</option>
                              ))}
                            </select>
                          </div>

                          {/* Measure Selector */}
                          <div className="flex flex-col">
                            <span className="text-[9px] uppercase tracking-wider mb-1" style={{ color: tokens.textTertiary }}>
                              {isArabic ? "المقياس (القيم)" : "Value Measure"}
                            </span>
                            <select
                              value={pivotGroupBy ? (pivotMeasure || "") : ""}
                              disabled={!pivotGroupBy}
                              onChange={(e) => {
                                playSound("click");
                                setPivotMeasure(e.target.value || null);
                              }}
                              className="px-2.5 py-1.5 border rounded-lg focus:ring-1 focus:ring-indigo-500 cursor-pointer text-xs disabled:opacity-40"
                              style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderStrong, color: tokens.textPrimary }}
                            >
                              <option value="">-- None --</option>
                              {dashboardData?.columnsWithTypes?.filter(c => c.type === "number").map(c => (
                                <option key={c.name} value={c.name}>{c.name}</option>
                              ))}
                            </select>
                          </div>

                          {/* Aggregation Function Selector */}
                          <div className="flex flex-col">
                            <span className="text-[9px] uppercase tracking-wider mb-1" style={{ color: tokens.textTertiary }}>
                              {isArabic ? "العملية الرياضية" : "Aggregation"}
                            </span>
                            <select
                              value={pivotFunction}
                              onChange={(e) => {
                                playSound("click");
                                setPivotFunction(e.target.value as any);
                              }}
                              className="px-2.5 py-1.5 border rounded-lg focus:ring-1 focus:ring-indigo-500 cursor-pointer text-xs"
                              style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderStrong, color: tokens.textPrimary }}
                            >
                              <option value="SUM">{isArabic ? "مجموع (SUM)" : "SUM"}</option>
                              <option value="AVERAGE">{isArabic ? "متوسط (AVERAGE)" : "AVERAGE"}</option>
                              <option value="COUNT">{isArabic ? "عدد الأسطر (COUNT)" : "COUNT"}</option>
                            </select>
                          </div>

                          {/* Expand size toggle */}
                          <button
                            onClick={() => {
                              playSound("click");
                              setIsPivotExpanded(!isPivotExpanded);
                            }}
                            className="p-2 border rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 self-end transition text-xs flex items-center space-x-1 cursor-pointer"
                            style={{ borderColor: tokens.borderStrong, color: tokens.textPrimary }}
                            title={isPivotExpanded ? "Collapse View" : "Expand View"}
                          >
                            {isPivotExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                            <span className="hidden sm:inline text-[11px]">
                              {isPivotExpanded ? (isArabic ? "تقليص" : "Collapse") : (isArabic ? "تكبير" : "Expand")}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Display Data */}
                      {!pivotGroupBy || !pivotMeasure ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-2xl" id="pivot-empty-state" style={{ borderColor: tokens.borderSubtle }}>
                          <Shuffle className="text-gray-300 dark:text-gray-700 mb-3" size={42} />
                          <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: tokens.textPrimary }}>
                            {isArabic ? "بانتظار تهيئة الخلاصة المحورية" : "Pivot Configuration Pending"}
                          </h4>
                          <p className="text-[11px] max-w-xs mt-1" style={{ color: tokens.textTertiary }}>
                            {isArabic 
                              ? "اختر البعد الفئوي ومقياس التجميع من الخيارات أعلاه لتشغيل حسابات الجداول المحورية الذكية ورسمها البياني التفاعلي."
                              : "Choose grouping category dimension and target numeric measure to instantly compile pivot sums, averages, and sub-totals."}
                          </p>
                        </div>
                      ) : pivotDataPoints.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                          <p className="text-xs text-gray-400 italic">
                            {isArabic ? "لم يتم العثور على أرقام تطابق المرشحات الحالية." : "No matching filtered rows available down the pipeline."}
                          </p>
                        </div>
                      ) : (
                        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0" id="pivot-workspace">
                          {/* Left Panel: Table Grid listings with Subtotals */}
                          <div className="lg:col-span-5 flex flex-col justify-between border rounded-2xl p-4 overflow-x-auto relative" style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle }}>
                            
                            {/* Visual debounced feedback overlay when isUpdating is active */}
                            {isUpdating && (
                              <div className="absolute inset-0 bg-slate-900/10 dark:bg-black/30 backdrop-blur-[1.5px] flex items-center justify-center rounded-2xl z-20">
                                <div className="bg-white dark:bg-slate-950 px-5 py-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-2xl flex items-center space-x-3 animate-pulse">
                                  <span className="relative flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                                  </span>
                                  <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100">
                                    {isArabic ? "جاري إعادة حساب الحزم وتحليل الجداول..." : "Recalculating Pivot Aggregates..."}
                                  </span>
                                </div>
                              </div>
                            )}

                            <div>
                              <div className="pb-4 border-b flex justify-between font-extrabold text-base uppercase tracking-widest text-slate-600 dark:text-slate-400 gap-4" id="pivot-hdr" style={{ borderColor: tokens.borderSubtle }}>
                                <span className="truncate flex-1">{pivotGroupBy}</span>
                                <span className="shrink-0 whitespace-nowrap">{pivotFunction}({pivotMeasure})</span>
                              </div>

                              <div className="divide-y max-h-[340px] overflow-y-auto pr-1 scrollbar-thin" style={{ borderColor: tokens.borderSubtle }}>
                                {pivotDataPoints.map((pt) => (
                                  <div key={pt.dimension} className="py-5.5 flex justify-between items-center text-xl font-semibold text-slate-900 dark:text-slate-50 transition hover:bg-slate-100/50 dark:hover:bg-slate-800/10 rounded-lg px-3 gap-4">
                                    <div className="flex-1 min-w-0">
                                      <span className="block whitespace-normal break-words leading-snug font-bold text-[17px] text-slate-800 dark:text-slate-100">
                                        {pt.dimension}
                                      </span>
                                    </div>
                                    <div className="text-right shrink-0 min-w-[140px] whitespace-nowrap">
                                      <span className="font-mono font-black text-xl sm:text-2xl text-slate-950 dark:text-white block font-semibold leading-none">
                                        {pt.value.toLocaleString()}
                                      </span>
                                      <span className="text-[11px] block text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-wide py-0.5">
                                        {pt.count} {isArabic ? "سجلات" : "records"}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Subtotals & Totals Row */}
                            <div className="mt-5 pt-5 border-t-2 flex justify-between items-center font-extrabold text-lg uppercase" style={{ borderColor: tokens.borderStrong, color: tokens.textAccent }}>
                              <span className="text-[15px] font-black">{isArabic ? "المجموع الكلي:" : "PIVOT TOTAL SUMMARY"}</span>
                              <div className="text-right shrink-0 whitespace-nowrap">
                                <span className="text-xl sm:text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400 block">
                                  {pivotTotalValue.toLocaleString()}
                                </span>
                                <span className="block text-[10px] tracking-widest text-indigo-500 dark:text-indigo-400 font-extrabold">
                                  {isArabic ? "مجموع أعلاه" : "TOTAL COMPOSITION"}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Right Panel: Recharts Bar visual with precise data labels */}
                          <div className="lg:col-span-7 flex flex-col min-h-[300px]" id="pivot-graphic-canvas">
                            {/* Toggle for capping categories in the chart */}
                            {pivotDataPoints.length > 15 && (
                              <div className="flex justify-end mb-3">
                                <button
                                  onClick={() => {
                                    playSound("click");
                                    setShowAllPivotCategories(!showAllPivotCategories);
                                  }}
                                  className="px-3.5 py-1.5 text-[10px] font-black rounded-xl border hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition shadow-xs flex items-center gap-1.5"
                                  style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderStrong, color: tokens.textAccent }}
                                >
                                  {showAllPivotCategories
                                    ? (isArabic ? "📌 عرض أهم 15 فئة" : "📌 Show Top 15 Categories")
                                    : (isArabic ? "📊 عرض كافة الفئات" : `📊 Show All ${pivotDataPoints.length} Categories`)}
                                </button>
                              </div>
                            )}
                            <div className="w-full flex-1" style={{ height: "350px", minHeight: "350px" }}>
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={displayedPivotDataPoints} margin={{ top: 25, right: 10, left: 0, bottom: 20 }}>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={tokens.borderSubtle} />
                                  <XAxis 
                                    dataKey="dimension" 
                                    tick={{ fill: tokens.textPrimary, fontSize: 10, fontWeight: 'medium' }} 
                                    axisLine={{ stroke: tokens.borderSubtle }}
                                  />
                                  <YAxis 
                                    tick={{ fill: tokens.textPrimary, fontSize: 10, fontWeight: 'medium' }} 
                                    axisLine={{ stroke: tokens.borderSubtle }}
                                  />
                                  <Tooltip 
                                    contentStyle={{ 
                                      backgroundColor: tokens.bgSurface, 
                                      borderColor: tokens.borderSubtle, 
                                      borderRadius: "12px",
                                      color: tokens.textPrimary,
                                      fontSize: "11px"
                                    }} 
                                  />
                                  <Bar 
                                    dataKey="value" 
                                    fill={tokens.accentPrimary} 
                                    radius={[8, 8, 0, 0]}
                                    label={{ position: 'top', fill: tokens.textPrimary, fontSize: 9, fontWeight: 'bold' }}
                                  >
                                    {displayedPivotDataPoints.map((entry, index) => (
                                      <Cell 
                                        key={`cell-${index}`} 
                                        fill={index % 2 === 0 ? tokens.accentPrimary : "#10b981"} 
                                      />
                                    ))}
                                  </Bar>
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 12+ Chart components Library grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {derivedCharts.map((chart, idx) => (
                      <ChartCard
                        key={idx}
                        config={chart}
                        data={filteredRows}
                        theme={theme}
                        tokens={tokens}
                        isArabic={isArabic}
                        onTrackAction={trackFileAction}
                      />
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "table" && (
                <DataTableSection
                  dashboardData={activeDashboardProxy || dashboardData}
                  tokens={tokens}
                  isArabic={isArabic}
                  onTrackAction={trackFileAction}
                  filteredRows={filteredRows}
                />
              )}

              {activeTab === "formulas" && (
                <FormulasSection
                  dashboardData={activeDashboardProxy || dashboardData}
                  tokens={tokens}
                  isArabic={isArabic}
                />
              )}

              {activeTab === "chat" && (
                <ChatSection
                  dashboardData={activeDashboardProxy || dashboardData}
                  tokens={tokens}
                  isArabic={isArabic}
                  messages={chatMessages}
                  setMessages={setChatMessages}
                  activeFilters={filters}
                  slicerColumn={slicerColumn}
                  selectedSlicerValues={selectedSlicerValues}
                  filteredRowsCount={filteredRows.length}
                  activeTab={activeTab}
                />
              )}

              {activeTab === "about" && (
                <AboutSection
                  tokens={tokens}
                  isArabic={isArabic}
                  theme={theme}
                />
              )}
            </motion.div>
          )}
        </main>
      </div>

      {/* Dynamic Keyframe style declaration for WhatsApp pulse highlight */}
      <style>{`
        @keyframes whatsapp-glow {
          0% {
            box-shadow: 0 0 0 0 rgba(37, 211, 102, 0.7), 0 10px 25px rgba(0, 0, 0, 0.2);
          }
          70% {
            box-shadow: 0 0 0 16px rgba(37, 211, 102, 0), 0 10px 25px rgba(0, 0, 0, 0.2);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(37, 211, 102, 0), 0 10px 25px rgba(0, 0, 0, 0.2);
          }
        }
        @keyframes whatsapp-breath {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.05);
          }
        }
        .whatsapp-pulse {
          animation: whatsapp-glow 2s infinite, whatsapp-breath 3s ease-in-out infinite;
        }
      `}</style>

      {/* Floating layout and theme-aware WhatsApp Widget */}
      <div 
        className={`fixed z-[9999] group ${isArabic ? "left-8 bottom-8" : "right-8 bottom-8"}`}
      >
        {/* Toast speech notification tooltip */}
        {showChatTooltip && (
          <div 
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              playSound("click");
              setShowChatTooltip(false);
            }}
            className={`absolute bottom-full mb-3 shrink-0 flex items-center bg-emerald-600 dark:bg-emerald-500 text-white rounded-2xl px-3 py-1.5 shadow-md text-xs font-bold whitespace-nowrap animate-bounce select-none border border-emerald-400/20 ${
              isArabic ? "left-0 origin-bottom-left" : "right-0 origin-bottom-right"
            }`}
          >
            <span>{isArabic ? "💬 تواصل معي واتساب!" : "💬 Chat with Shami!"}</span>
            <button 
              className="ml-2 hover:bg-emerald-700/50 p-0.5 rounded text-white/80 active:scale-95 cursor-pointer text-[10px]"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                playSound("click");
                setShowChatTooltip(false);
              }}
            >
              ×
            </button>
            {/* Tooltip arrow tail */}
            <div 
              className={`absolute top-full w-0 h-0 border-t-[6px] border-t-emerald-600 dark:border-t-emerald-500 border-x-[6px] border-x-transparent ${
                isArabic ? "left-4" : "right-4"
              }`}
            />
          </div>
        )}

        {/* Sliding Hover label tooltip */}
        <span className={`absolute ${isArabic ? "left-full ml-3" : "right-full mr-3"} top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl bg-slate-950 dark:bg-slate-900 text-white text-[11px] font-bold opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none transform ${isArabic ? "-translate-x-3 group-hover:translate-x-0" : "translate-x-3 group-hover:translate-x-0"} whitespace-nowrap shadow-2xl border border-slate-800/65`}>
          {isArabic ? "تواصل معي على واتساب" : "Contact Shami on WhatsApp"}
        </span>

        <a
          href="https://wa.me/201113353689"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            playSound("click");
            setShowChatTooltip(false);
          }}
          className="relative whatsapp-pulse w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 shadow-[0_10px_30px_rgba(37,211,102,0.4)] hover:shadow-[0_0_30px_rgba(37,211,102,0.95)]"
          style={{
            backgroundColor: theme === "light" ? "#25D366" : "#22c35e",
            color: "#FFFFFF",
          }}
          title={isArabic ? "تواصل معي على واتساب" : "Contact Shami on WhatsApp"}
        >
          {showChatTooltip && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 text-[9px] font-black items-center justify-center text-white scale-90">1</span>
            </span>
          )}
          <MessageCircle size={28} className="text-white" />
        </a>
      </div>
    </div>
  );
}
