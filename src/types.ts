export interface ColumnInfo {
  name: string;
  type: "date" | "number" | "string" | "category";
}

export interface KPIData {
  key: string;
  label_en: string;
  label_ar: string;
  value: number;
  formattedValue: string;
  trend: number;
  formula: string;
}

export interface ChartConfig {
  type: "groupedBar" | "stackedBar" | "line" | "area" | "pie" | "scatter" | "radar" | "treemap" | "funnel" | "heatmap" | "waterfall" | "gauge";
  title_en: string;
  title_ar: string;
  xKey?: string;
  yKeys?: string[];
  xAxisKey?: string;
  yAxisKey?: string;
  color?: string;
  insight_en?: string;
  insight_ar?: string;
}

export interface SheetData {
  sheetName: string;
  cleanedData: any[];
  columns: string[];
  columnsWithTypes: ColumnInfo[];
  rowCount: number;
}

export interface DashboardData {
  fileName: string;
  rowCount: number;
  colCount: number;
  datasetType: string;
  companyLogo?: string;
  geminiSummary: string; // fallback or AI
  summary_en: string;
  summary_ar: string;
  columns: string[];
  columnsWithTypes: ColumnInfo[];
  cleanedData: any[];
  kpis: KPIData[];
  charts: ChartConfig[];
  pivots: any[];
  sheets?: SheetData[];
}

export interface FilterState {
  column: string;
  operator: "equals" | "contains" | "gt" | "lt";
  value: string;
}

export interface FilterPreset {
  name: string;
  filters: FilterState[];
}

export interface FormulaItem {
  name: string;
  expression: string; // e.g. "SUM([Sales])"
  calculatedValue: string;
}
