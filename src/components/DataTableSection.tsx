import React, { useState, useMemo } from "react";
import { Search, ChevronDown, Download, Eye, EyeOff, LayoutGrid, ArrowUpDown, ChevronRight, X, Filter, ChevronLeft } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { DashboardData } from "../types";
import { ensureContrast } from "../theme";
import { playSound } from "../utils/audio";

interface DataTableSectionProps {
  dashboardData: DashboardData;
  tokens: any;
  isArabic: boolean;
  onTrackAction: (name: string, type: string, action: string) => void;
  filteredRows: any[];
}

export const DataTableSection: React.FC<DataTableSectionProps> = ({
  dashboardData,
  tokens,
  isArabic,
  onTrackAction,
  filteredRows,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" | "none" }>({
    key: "",
    direction: "none",
  });
  const [selectedRow, setSelectedRow] = useState<any | null>(null);
  const [visibleColumns, setVisibleColumns] = useState<string[]>(dashboardData.columns);
  const [showColToggleDropdown, setShowColToggleDropdown] = useState(false);

  // Column width values (default: 160px)
  const [colWidths, setColWidths] = useState<{ [key: string]: number }>(
    dashboardData.columns.reduce((acc, col) => ({ ...acc, [col]: 160 }), {})
  );

  // Spreadsheet-style Per-Column Filters state
  const [colFilters, setColFilters] = useState<{
    [colName: string]: {
      textSearch: string;
      checkedValues: string[];
      minVal?: number;
      maxVal?: number;
    };
  }>({});

  const [openFilterCol, setOpenFilterCol] = useState<string | null>(null);
  const [checklistSearch, setChecklistSearch] = useState("");

  // Central Header-Level Filter Popover States
  const [showHeaderFiltersPopover, setShowHeaderFiltersPopover] = useState(false);
  const [selectedFilterCol, setSelectedFilterCol] = useState<string | null>(null);
  const [headerChecklistSearch, setHeaderChecklistSearch] = useState("");

  // Virtualization Scroll & Heights States
  const [scrollTop, setScrollTop] = useState(0);
  const [tableContainerHeight, setTableContainerHeight] = useState(400);
  const tableContainerRef = React.useRef<HTMLDivElement>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(50);

  // Reset page when queries change or active filtration updates
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, colFilters, rowsPerPage, filteredRows]);

  const columnsSignature = (dashboardData.columns || []).join(",");

  // Sync state automatically when the dataset or its columns change
  React.useEffect(() => {
    setVisibleColumns(dashboardData.columns || []);
    if (dashboardData.columns) {
      setColWidths(
        dashboardData.columns.reduce((acc: { [key: string]: number }, col) => ({ ...acc, [col]: 160 }), {})
      );
    } else {
      setColWidths({});
    }
    setColFilters({});
    setSortConfig({ key: "", direction: "none" });
    setSelectedRow(null);
    setCurrentPage(1);
    if (dashboardData.columns && dashboardData.columns.length > 0) {
      setSelectedFilterCol(dashboardData.columns[0]);
    } else {
      setSelectedFilterCol(null);
    }
  }, [columnsSignature]);

  // Sync table scroll container actual client height
  React.useEffect(() => {
    if (tableContainerRef.current) {
      setTableContainerHeight(tableContainerRef.current.clientHeight || 400);
    }
  }, [columnsSignature]);

  // 3-way sort toggle loop (none -> asc -> desc -> none)
  const handleSort = (columnName: string) => {
    if (sortConfig.key !== columnName) {
      setSortConfig({ key: columnName, direction: "asc" });
    } else if (sortConfig.direction === "asc") {
      setSortConfig({ key: columnName, direction: "desc" });
    } else if (sortConfig.direction === "desc") {
      setSortConfig({ key: columnName, direction: "none" });
    } else {
      setSortConfig({ key: columnName, direction: "asc" });
    }
  };

  // Safe client filter query highlight helper
  const renderHighlightedCell = (val: any) => {
    const textStr = String(val ?? "");
    if (!searchQuery) return textStr;
    const parts = textStr.split(new RegExp(`(${searchQuery})`, "gi"));
    return (
      <span>
        {parts.map((p, idx) =>
          p.toLowerCase() === searchQuery.toLowerCase() ? (
            <mark key={idx} className="bg-yellow-200 text-black px-0.5 rounded font-bold">
              {p}
            </mark>
          ) : (
            p
          )
        )}
      </span>
    );
  };

  // Perform searching + sorting + column-filtering sequentially on tabular lines
  const sortedAndSearchedRows = useMemo(() => {
    let result = [...filteredRows];

    // 1. Column filters application
    Object.keys(colFilters).forEach((colName) => {
      const f = colFilters[colName];
      if (!f) return;

      const colInfo = dashboardData.columnsWithTypes.find(c => c.name === colName);
      const isNumeric = colInfo?.type === "number" || typeof result[0]?.[colName] === "number";

      // A. Text search on this column
      if (f.textSearch && f.textSearch.trim()) {
        const query = f.textSearch.toLowerCase();
        result = result.filter(row => String(row[colName] ?? "").toLowerCase().includes(query));
      }

      // B. Checklist values (only filters when checked subset is defined)
      if (f.checkedValues && f.checkedValues.length > 0) {
        const setOfChecked = new Set(f.checkedValues);
        result = result.filter(row => setOfChecked.has(String(row[colName] ?? "")));
      }

      // C. Numeric values range bounds
      if (isNumeric) {
        if (f.minVal !== undefined) {
          result = result.filter(row => Number(row[colName] ?? 0) >= f.minVal!);
        }
        if (f.maxVal !== undefined) {
          result = result.filter(row => Number(row[colName] ?? 0) <= f.maxVal!);
        }
      }
    });

    // 2. Text Query Matching across ALL active line cells
    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter((row) =>
        dashboardData.columns.some((col) => {
          const val = row[col];
          return val !== undefined && String(val).toLowerCase().includes(lowerQuery);
        })
      );
    }

    // 3. Perform Sort loops
    if (sortConfig.key && sortConfig.direction !== "none") {
      const { key, direction } = sortConfig;
      result.sort((a, b) => {
        const valA = a[key];
        const valB = b[key];

        if (typeof valA === "number" && typeof valB === "number") {
          return direction === "asc" ? valA - valB : valB - valA;
        }

        const strA = String(valA || "").toLowerCase();
        const strB = String(valB || "").toLowerCase();
        if (strA < strB) return direction === "asc" ? -1 : 1;
        if (strA > strB) return direction === "asc" ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [filteredRows, searchQuery, sortConfig, dashboardData.columns, colFilters, dashboardData.columnsWithTypes]);

  // Paginated rows projection
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return sortedAndSearchedRows.slice(startIndex, startIndex + rowsPerPage);
  }, [sortedAndSearchedRows, currentPage, rowsPerPage]);

  // Real scroll-aware virtualization logic for paginated list row rendering
  const ROW_HEIGHT = 42;
  const BUFFER = 6;

  const { startIndex, endIndex } = useMemo(() => {
    const sIdx = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER);
    const eIdx = Math.min(paginatedRows.length, Math.ceil((scrollTop + tableContainerHeight) / ROW_HEIGHT) + BUFFER);
    return { startIndex: sIdx, endIndex: eIdx };
  }, [scrollTop, tableContainerHeight, paginatedRows.length]);

  // Export current filtered/searched view as instant CSV
  const exportCSV = () => {
    try {
      const headersStr = visibleColumns.join(",");
      const rowsStr = sortedAndSearchedRows
        .map((row) => visibleColumns.map((col) => `"${String(row[col] ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\n");

      const blob = new Blob([`${headersStr}\n${rowsStr}`], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `Filtered_Report_By_Shami_${Date.now()}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Play soft download sound accent
      playSound("download");

      onTrackAction(
        `Filtered_Report_By_Shami_${Date.now()}.csv`,
        "CSV Spreadsheet Export",
        "DOWNLOADED"
      );
    } catch (e) {
      console.error("CSV Export failed", e instanceof Error ? e.message : String(e));
    }
  };

  // Resize handler simulation
  const handleResizeStart = (colName: string, e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.pageX;
    const startWidth = colWidths[colName] || 160;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const currentX = moveEvent.pageX;
      const newWidth = Math.max(80, startWidth + (currentX - startX));
      setColWidths((prev) => ({ ...prev, [colName]: newWidth }));
    };

    const onMouseUp = () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  };

  const toggleColumnVisibility = (col: string) => {
    if (visibleColumns.includes(col)) {
      if (visibleColumns.length > 1) {
        setVisibleColumns(visibleColumns.filter((c) => c !== col));
      }
    } else {
      setVisibleColumns([...visibleColumns, col]);
    }
  };

  const textContrastBody = ensureContrast(tokens.textPrimary, tokens.bgSurface);
  const textContrastSub = ensureContrast(tokens.textSecondary, tokens.bgSurface);

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Search and Columns Filters Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-lg">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder={isArabic ? "البحث المطابق لجميع الخلايا..." : "Search matching values in any cell..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border focus:outline-none focus:ring-2"
            style={{
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderStrong,
              color: textContrastBody,
            }}
          />
        </div>

        {/* Action button groupings */}
        <div className="flex items-center space-x-2 relative">
          {/* Export CSV button */}
          <button
            onClick={exportCSV}
            className="px-3 py-2 border rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-800/50 flex items-center space-x-1.5 text-xs font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: tokens.bgSurface,
              color: tokens.textAccent,
              borderColor: tokens.borderStrong,
            }}
          >
            <Download size={14} />
            <span>{isArabic ? "تصدير CSV مصفى" : "Export Filtered CSV"}</span>
          </button>

          {/* Header-Level Central Filtering UI Button */}
          <button
            onClick={() => {
              playSound("click");
              setShowHeaderFiltersPopover(!showHeaderFiltersPopover);
              setShowColToggleDropdown(false);
            }}
            className="px-3 py-2 border rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-800/50 flex items-center space-x-1.5 text-xs font-semibold cursor-pointer relative transition-colors"
            style={{
              backgroundColor: tokens.bgSurface,
              color: Object.keys(colFilters).length > 0 ? tokens.accentPrimary : textContrastSub,
              borderColor: tokens.borderStrong,
            }}
          >
            <Filter size={14} className={Object.keys(colFilters).length > 0 ? "text-indigo-600 dark:text-indigo-400 scale-110" : "text-gray-500"} />
            <span>{isArabic ? "التصفية العامة" : "Master Filters"}</span>
            {Object.keys(colFilters).length > 0 && (
              <span className="bg-indigo-600 text-white rounded-full px-1.5 py-0.5 text-[9px] font-bold">
                {Object.keys(colFilters).length}
              </span>
            )}
            <ChevronDown size={12} />
          </button>

          {/* Toggle column dropdown panel */}
          <button
            onClick={() => {
              setShowColToggleDropdown(!showColToggleDropdown);
              setShowHeaderFiltersPopover(false);
            }}
            className="px-3 py-2 border rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-800/50 flex items-center space-x-1.5 text-xs font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: tokens.bgSurface,
              color: textContrastSub,
              borderColor: tokens.borderStrong,
            }}
          >
            <LayoutGrid size={14} />
            <span>{isArabic ? "أعمدة الجدول" : "Table Columns"}</span>
            <ChevronDown size={12} />
          </button>

          {/* Giant Header-Level Master Filter Popover */}
          {showHeaderFiltersPopover && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-11 p-4 rounded-2xl border shadow-2xl z-30 w-72 flex flex-col space-y-3 cursor-default font-normal text-left bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100"
              style={{
                backgroundColor: tokens.bgSurface,
                borderColor: tokens.borderStrong,
                color: tokens.textPrimary,
              }}
            >
              <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: tokens.borderSubtle }}>
                <span className="text-xs font-black uppercase tracking-wider" style={{ color: tokens.textAccent }}>
                  {isArabic ? "أداة التصفية المركزية" : "Central Filtering Hub"}
                </span>
                <button
                  onClick={() => {
                    playSound("click");
                    setShowHeaderFiltersPopover(false);
                  }}
                  className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-gray-400 hover:text-red-500 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Central Column Dropdown Selection */}
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold uppercase tracking-wide text-gray-400">
                  {isArabic ? "اختر العمود للتعديل:" : "Select Column to Filter:"}
                </label>
                <select
                  value={selectedFilterCol || ""}
                  onChange={(e) => {
                    playSound("click");
                    setSelectedFilterCol(e.target.value);
                    setHeaderChecklistSearch("");
                  }}
                  className="w-full px-2.5 py-1.5 border rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  style={{
                    backgroundColor: tokens.bgElevated,
                    borderColor: tokens.borderSubtle,
                    color: tokens.textPrimary,
                  }}
                >
                  {dashboardData.columns.map((c) => (
                    <option key={c} value={c}>
                      {c} {colFilters[c] ? "•" : ""}
                    </option>
                  ))}
                </select>
              </div>

              {selectedFilterCol && (
                <div className="space-y-3 pt-2 border-t" style={{ borderColor: tokens.borderSubtle }}>
                  {/* String Search Filter Row */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider block text-gray-500">
                      {isArabic ? "البحث عن نص:" : "Text Search:"}
                    </span>
                    <input
                      type="text"
                      placeholder={isArabic ? "اكتب للفلترة بنص معين..." : "Match containing string..."}
                      value={colFilters[selectedFilterCol]?.textSearch || ""}
                      onChange={(e) => {
                        const txt = e.target.value;
                        setColFilters(prev => ({
                          ...prev,
                          [selectedFilterCol]: { ...(prev[selectedFilterCol] || { checkedValues: [] }), textSearch: txt }
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 border rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      style={{
                        backgroundColor: tokens.bgElevated,
                        borderColor: tokens.borderSubtle,
                        color: tokens.textPrimary,
                      }}
                    />
                  </div>

                  {/* Range Slider Filter Row */}
                  {(() => {
                    const colInfo = dashboardData.columnsWithTypes?.find(c => c.name === selectedFilterCol);
                    const isNumeric = colInfo?.type === "number" || (dashboardData.cleanedData.length > 0 && typeof dashboardData.cleanedData[0][selectedFilterCol] === "number");
                    if (!isNumeric) return null;

                    const allVals = dashboardData.cleanedData
                      .map(r => Number(r[selectedFilterCol]))
                      .filter(v => !isNaN(v));
                    const minLimit = allVals.length > 0 ? Math.min(...allVals) : 0;
                    const maxLimit = allVals.length > 0 ? Math.max(...allVals) : 100;

                    const currentMin = colFilters[selectedFilterCol]?.minVal !== undefined ? colFilters[selectedFilterCol]?.minVal : minLimit;
                    const currentMax = colFilters[selectedFilterCol]?.maxVal !== undefined ? colFilters[selectedFilterCol]?.maxVal : maxLimit;

                    return (
                      <div className="space-y-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider block text-gray-500">
                          {isArabic ? "النطاق الرقمي الشامل:" : "Sliding Value Range:"}
                        </span>
                        
                        <div className="space-y-2 p-2 rounded-xl border" style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle }}>
                          {/* Min range Slider */}
                          <div className="space-y-0.5">
                            <div className="flex justify-between text-[10px] text-gray-500">
                              <span>Min: <b className="text-xs">{currentMin.toLocaleString()}</b></span>
                              <span>Limit: {minLimit.toLocaleString()}</span>
                            </div>
                            <input
                              type="range"
                              min={minLimit}
                              max={maxLimit}
                              value={currentMin}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setColFilters(prev => ({
                                  ...prev,
                                  [selectedFilterCol]: { ...(prev[selectedFilterCol] || { textSearch: "", checkedValues: [] }), minVal: val }
                                }));
                              }}
                              className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 dark:bg-slate-700"
                            />
                          </div>

                          {/* Max range Slider */}
                          <div className="space-y-0.5">
                            <div className="flex justify-between text-[10px] text-gray-500">
                              <span>Max: <b className="text-xs">{currentMax.toLocaleString()}</b></span>
                              <span>Limit: {maxLimit.toLocaleString()}</span>
                            </div>
                            <input
                              type="range"
                              min={minLimit}
                              max={maxLimit}
                              value={currentMax}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setColFilters(prev => ({
                                  ...prev,
                                  [selectedFilterCol]: { ...(prev[selectedFilterCol] || { textSearch: "", checkedValues: [] }), maxVal: val }
                                }));
                              }}
                              className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 dark:bg-slate-700"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Value Checklist Row */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                      <span>{isArabic ? "خيارات التحديد:" : "Checklist Options:"}</span>
                      <div className="space-y-1 flex space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            playSound("click");
                            const set = new Set<string>();
                            dashboardData.cleanedData.forEach(r => {
                              if (r[selectedFilterCol] !== undefined && r[selectedFilterCol] !== null && r[selectedFilterCol] !== "") {
                                set.add(String(r[selectedFilterCol]));
                              }
                            });
                            const unique = Array.from(set).sort();
                            setColFilters(prev => ({
                              ...prev,
                              [selectedFilterCol]: { ...(prev[selectedFilterCol] || { textSearch: "" }), checkedValues: unique }
                            }));
                          }}
                          className="text-[9px] text-indigo-500 hover:underline cursor-pointer"
                        >
                          {isArabic ? "الكل" : "All"}
                        </button>
                        <span>/</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound("click");
                            setColFilters(prev => ({
                              ...prev,
                              [selectedFilterCol]: { ...(prev[selectedFilterCol] || { textSearch: "" }), checkedValues: [] }
                            }));
                          }}
                          className="text-[9px] text-red-500 hover:underline cursor-pointer"
                        >
                          {isArabic ? "مسح" : "None"}
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={headerChecklistSearch}
                      onChange={(e) => setHeaderChecklistSearch(e.target.value)}
                      placeholder={isArabic ? "البحث في عناصر التصفية..." : "Filter choices..."}
                      className="w-full px-2.5 py-1 border rounded-lg text-[11px] mb-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      style={{
                        backgroundColor: tokens.bgElevated,
                        borderColor: tokens.borderSubtle,
                        color: tokens.textPrimary,
                      }}
                    />

                    <div className="max-h-24 overflow-y-auto border rounded-xl p-2 text-slate-800 dark:text-slate-100" style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle }}>
                      {(() => {
                        const set = new Set<string>();
                        dashboardData.cleanedData.forEach(r => {
                          if (r[selectedFilterCol] !== undefined && r[selectedFilterCol] !== null && r[selectedFilterCol] !== "") {
                            set.add(String(r[selectedFilterCol]));
                          }
                        });
                        const uniqueVals = Array.from(set).sort();
                        const filteredVal = uniqueVals.filter(v => v.toLowerCase().includes(headerChecklistSearch.toLowerCase()));

                        if (filteredVal.length === 0) {
                          return <div className="text-[10px] text-gray-400 text-center py-1">{isArabic ? "لا نتائج" : "No match"}</div>;
                        }

                        return filteredVal.slice(0, 50).map(v => {
                          const isChecked = !colFilters[selectedFilterCol]?.checkedValues || colFilters[selectedFilterCol]?.checkedValues.includes(v);
                          return (
                            <label key={v} className="flex items-center space-x-1.5 text-[10px] cursor-pointer select-none py-0.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  playSound("click");
                                  const current = colFilters[selectedFilterCol]?.checkedValues || [...uniqueVals];
                                  let next: string[];
                                  if (current.includes(v)) {
                                    next = current.filter(item => item !== v);
                                  } else {
                                    next = [...current, v];
                                  }
                                  setColFilters(prev => ({
                                    ...prev,
                                    [selectedFilterCol]: { ...(prev[selectedFilterCol] || { textSearch: "" }), checkedValues: next }
                                  }));
                                }}
                                className="rounded text-indigo-500 scale-90 cursor-pointer"
                              />
                              <span className="truncate" style={{ color: tokens.textPrimary }}>{v}</span>
                            </label>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* Central Actions Footer */}
              <div className="flex items-center justify-between pt-2 border-t mt-1" style={{ borderColor: tokens.borderSubtle }}>
                <button
                  type="button"
                  onClick={() => {
                    playSound("click");
                    setColFilters({});
                    setShowHeaderFiltersPopover(false);
                  }}
                  className="text-[10px] text-red-500 font-bold hover:underline cursor-pointer"
                >
                  {isArabic ? "إعادة ضبط الكُل" : "Reset All"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound("click");
                    setShowHeaderFiltersPopover(false);
                  }}
                  className="px-3 py-1 text-[10px] text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg font-bold cursor-pointer"
                >
                  {isArabic ? "موافق" : "Close"}
                </button>
              </div>
            </div>
          )}

          {showColToggleDropdown && (
            <div
              className="absolute right-0 top-11 p-3 rounded-xl border shadow-xl z-20 w-52 flex flex-col space-y-2"
              style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderStrong }}
            >
              <h4 className="text-[10px] uppercase font-extrabold tracking-wider" style={{ color: tokens.textTertiary }}>
                {isArabic ? "إظهار/إخفاء الأعمدة:" : "Show/Hide Columns:"}
              </h4>
              {dashboardData.columns.map((col) => {
                const visible = visibleColumns.includes(col);
                return (
                  <label key={col} className="flex items-center space-x-2 text-xs cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={visible}
                      onChange={() => toggleColumnVisibility(col)}
                      className="rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <span style={{ color: textContrastBody }}>{col}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Main Table view layout with vertical column listing */}
      <div className="flex flex-col flex-1 overflow-hidden relative space-y-4">
        <div 
          ref={tableContainerRef}
          onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          className="flex-1 overflow-x-auto overflow-y-auto border rounded-xl min-h-[400px] max-h-[600px] relative scrollbar-thin" 
          style={{ borderColor: tokens.borderSubtle }}
        >
          <table className="w-full border-collapse text-xs table-fixed">
            <thead className="sticky top-0 z-10" style={{ backgroundColor: tokens.bgElevated }}>
              <tr>
                {visibleColumns.map((col) => {
                  const sorted = sortConfig.key === col;
                  const directionIcon =
                    sorted && sortConfig.direction === "asc"
                      ? " ▴"
                      : sorted && sortConfig.direction === "desc"
                      ? " ▾"
                      : "";

                  return (
                    <th
                      key={col}
                      style={{
                        width: colWidths[col] || 160,
                        color: tokens.textPrimary,
                        borderBottom: `2px solid ${tokens.borderSubtle}`,
                      }}
                      className="p-3 font-extrabold text-left relative group select-none hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="truncate pr-1 cursor-pointer flex-1" onClick={() => handleSort(col)}>
                          {col}
                        </span>
                        
                        <div className="flex items-center space-x-1.5 flex-shrink-0">
                          {/* Column Filter Icon Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playSound("click");
                              setChecklistSearch("");
                              setOpenFilterCol(openFilterCol === col ? null : col);
                            }}
                            className={`p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 transition cursor-pointer ${
                              colFilters[col]
                                ? "text-indigo-600 dark:text-indigo-400 opacity-100 font-black scale-110"
                                : "opacity-40 group-hover:opacity-100 text-gray-500"
                            }`}
                            title="Filter Column"
                          >
                            <Filter size={11} />
                          </button>

                          <span className="text-[10px] filter saturate-50 cursor-pointer" onClick={() => handleSort(col)} style={{ color: tokens.accentPrimary }}>
                            <ArrowUpDown size={10} className="inline opacity-0 group-hover:opacity-100 mr-0.5" />
                            {directionIcon}
                          </span>
                        </div>
                      </div>

                      {/* Spreadsheet Column Filter Popover */}
                      {openFilterCol === col && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute top-11 right-1 z-30 w-64 p-3.5 rounded-xl shadow-2xl border flex flex-col space-y-3 cursor-default font-normal text-left bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100"
                          style={{
                            backgroundColor: tokens.bgSurface,
                            borderColor: tokens.borderStrong,
                            color: tokens.textPrimary,
                          }}
                        >
                          <div className="flex items-center justify-between border-b pb-1.5" style={{ borderColor: tokens.borderSubtle }}>
                            <span className="text-xs font-bold" style={{ color: tokens.textAccent }}>
                              {isArabic ? `تصفية ${col}` : `Filter ${col}`}
                            </span>
                            <button
                              onClick={() => {
                                playSound("click");
                                setOpenFilterCol(null);
                              }}
                              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-gray-400 hover:text-red-500 cursor-pointer"
                            >
                              <X size={12} />
                            </button>
                          </div>

                          {/* 1. Text Search */}
                          <div className="space-y-1">
                            <input
                              type="text"
                              placeholder={isArabic ? "تصفية النص..." : "Filter by text..."}
                              value={colFilters[col]?.textSearch || ""}
                              onChange={(e) => {
                                const txt = e.target.value;
                                setColFilters(prev => ({
                                  ...prev,
                                  [col]: { ...(prev[col] || { checkedValues: [] }), textSearch: txt }
                                }));
                              }}
                              className="w-full px-2.5 py-1 border rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle, color: tokens.textPrimary }}
                            />
                          </div>

                          {/* 2. Numerical Range Bounds with range sliders */}
                          {(() => {
                            const colInfo = dashboardData.columnsWithTypes?.find(c => c.name === col);
                            const isNumeric = colInfo?.type === "number" || (dashboardData.cleanedData.length > 0 && typeof dashboardData.cleanedData[0][col] === "number");
                            if (!isNumeric) return null;

                            const allVals = dashboardData.cleanedData
                              .map(r => Number(r[col]))
                              .filter(v => !isNaN(v));
                            const minLimit = allVals.length > 0 ? Math.min(...allVals) : 0;
                            const maxLimit = allVals.length > 0 ? Math.max(...allVals) : 100;

                            const currentMin = colFilters[col]?.minVal !== undefined ? colFilters[col]?.minVal : minLimit;
                            const currentMax = colFilters[col]?.maxVal !== undefined ? colFilters[col]?.maxVal : maxLimit;

                            return (
                              <div className="space-y-2">
                                <span className="text-[9px] uppercase font-bold tracking-wider block" style={{ color: tokens.textTertiary }}>
                                  {isArabic ? "نطاق القيم المنزلق:" : "Value Range Sliders:"}
                                </span>
                                <div className="space-y-2.5 p-2 rounded-lg border" style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle }}>
                                  
                                  {/* Min Slider */}
                                  <div className="space-y-0.5">
                                    <div className="flex justify-between text-[9px] text-gray-500">
                                      <span>Min: <b>{currentMin.toLocaleString()}</b></span>
                                      <span>Limit: {minLimit.toLocaleString()}</span>
                                    </div>
                                    <input
                                      type="range"
                                      min={minLimit}
                                      max={maxLimit}
                                      value={currentMin}
                                      onChange={(e) => {
                                        const val = Number(e.target.value);
                                        setColFilters(prev => ({
                                          ...prev,
                                          [col]: { ...(prev[col] || { textSearch: "", checkedValues: [] }), minVal: val }
                                        }));
                                      }}
                                      className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 dark:bg-slate-700"
                                    />
                                  </div>

                                  {/* Max Slider */}
                                  <div className="space-y-0.5">
                                    <div className="flex justify-between text-[9px] text-gray-500">
                                      <span>Max: <b>{currentMax.toLocaleString()}</b></span>
                                      <span>Limit: {maxLimit.toLocaleString()}</span>
                                    </div>
                                    <input
                                      type="range"
                                      min={minLimit}
                                      max={maxLimit}
                                      value={currentMax}
                                      onChange={(e) => {
                                        const val = Number(e.target.value);
                                        setColFilters(prev => ({
                                          ...prev,
                                          [col]: { ...(prev[col] || { textSearch: "", checkedValues: [] }), maxVal: val }
                                        }));
                                      }}
                                      className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 dark:bg-slate-700"
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })()}

                          {/* 3. Value Checklist */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] font-bold pb-1 text-gray-500">
                              <span>Checklist:</span>
                              <div className="space-x-1 flex">
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSound("click");
                                    const set = new Set<string>();
                                    dashboardData.cleanedData.forEach(r => {
                                      if (r[col] !== undefined && r[col] !== null && r[col] !== "") {
                                        set.add(String(r[col]));
                                      }
                                    });
                                    const unique = Array.from(set).sort();
                                    setColFilters(prev => ({
                                      ...prev,
                                      [col]: { ...(prev[col] || { textSearch: "" }), checkedValues: unique }
                                    }));
                                  }}
                                  className="text-[9px] text-indigo-500 hover:underline cursor-pointer"
                                >
                                  {isArabic ? "الكل" : "All"}
                                </button>
                                <span>/</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSound("click");
                                    setColFilters(prev => ({
                                      ...prev,
                                      [col]: { ...(prev[col] || { textSearch: "" }), checkedValues: [] }
                                    }));
                                  }}
                                  className="text-[9px] text-red-500 hover:underline cursor-pointer"
                                >
                                  {isArabic ? "مسح" : "None"}
                                </button>
                              </div>
                            </div>

                            {/* Search sub-checklist */}
                            <input
                              type="text"
                              value={checklistSearch}
                              onChange={(e) => setChecklistSearch(e.target.value)}
                              placeholder={isArabic ? "بحث في القائمة..." : "Filter checklist list..."}
                              className="w-full px-2 py-0.5 border rounded text-[10px] mb-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle, color: tokens.textPrimary }}
                            />

                            <div className="max-h-24 overflow-y-auto border rounded p-1.5 space-y-1 text-slate-800 dark:text-slate-100" style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle }}>
                              {(() => {
                                const set = new Set<string>();
                                dashboardData.cleanedData.forEach(r => {
                                  if (r[col] !== undefined && r[col] !== null && r[col] !== "") {
                                    set.add(String(r[col]));
                                  }
                                });
                                const uniqueVals = Array.from(set).sort();
                                const filteredVal = uniqueVals.filter(v => v.toLowerCase().includes(checklistSearch.toLowerCase()));

                                if (filteredVal.length === 0) {
                                  return <div className="text-[10px] text-gray-400 text-center py-1">{isArabic ? "لا نتائج" : "No match"}</div>;
                                }

                                return filteredVal.slice(0, 50).map(v => {
                                  const isChecked = !colFilters[col]?.checkedValues || colFilters[col]?.checkedValues.includes(v);
                                  return (
                                    <label key={v} className="flex items-center space-x-1.5 text-[10px] cursor-pointer select-none">
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => {
                                          playSound("click");
                                          const current = colFilters[col]?.checkedValues || [...uniqueVals];
                                          let next: string[];
                                          if (current.includes(v)) {
                                            next = current.filter(item => item !== v);
                                          } else {
                                            next = [...current, v];
                                          }
                                          setColFilters(prev => ({
                                            ...prev,
                                            [col]: { ...(prev[col] || { textSearch: "" }), checkedValues: next }
                                          }));
                                        }}
                                        className="rounded text-indigo-500 scale-90 cursor-pointer"
                                      />
                                      <span className="truncate" style={{ color: tokens.textPrimary }}>{v}</span>
                                    </label>
                                  );
                                });
                              })()}
                            </div>
                          </div>

                          {/* Footer Reset & Apply */}
                          <div className="flex items-center justify-between pt-1.5 border-t" style={{ borderColor: tokens.borderSubtle }}>
                            <button
                              type="button"
                              onClick={() => {
                                playSound("click");
                                const updated = { ...colFilters };
                                delete updated[col];
                                setColFilters(updated);
                                setOpenFilterCol(null);
                              }}
                              className="text-[10px] text-red-500 font-semibold hover:underline cursor-pointer"
                            >
                              {isArabic ? "مسح العمود" : "Reset Column"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                playSound("click");
                                setOpenFilterCol(null);
                              }}
                              className="px-2.5 py-1 text-[10px] text-white bg-indigo-600 hover:bg-indigo-700 rounded font-bold cursor-pointer"
                            >
                              {isArabic ? "موافق" : "Apply"}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Resize Handle node */}
                      <div
                        onMouseDown={(e) => handleResizeStart(col, e)}
                        onClick={(e) => e.stopPropagation()} // prevents sorting while resizing
                        className="absolute right-0 top-0 bottom-0 w-2.5 cursor-col-resize hover:bg-indigo-500/10 active:bg-indigo-600"
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sortedAndSearchedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={visibleColumns.length}
                    className="p-10 text-center"
                    style={{ color: tokens.textTertiary }}
                  >
                    {isArabic ? "لم يتم رصد نتائج مُطابقة." : "No matching records found in this dataset subset."}
                  </td>
                </tr>
              ) : (
                <>
                  {/* Virtualized List Top Spacer height */}
                  {startIndex > 0 && (
                    <tr style={{ height: startIndex * ROW_HEIGHT }}>
                      <td colSpan={visibleColumns.length} className="p-0 border-0" />
                    </tr>
                  )}

                  {/* Sliced Visible Virtualized Rows */}
                  {paginatedRows.slice(startIndex, endIndex).map((row, relativeIdx) => {
                    const rIdx = startIndex + relativeIdx;
                    const isSelected = selectedRow === row;
                    return (
                      <tr
                        key={rIdx}
                        onClick={() => setSelectedRow(isSelected ? null : row)}
                        className="cursor-pointer transition-colors hover:bg-gray-100/30"
                        style={{
                          height: ROW_HEIGHT,
                          backgroundColor: isSelected
                            ? tokens.bgSelected
                            : rIdx % 2 === 0
                            ? tokens.bgSurface
                            : tokens.bgElevated,
                          borderBottom: `1px solid ${tokens.borderSubtle}`,
                        }}
                      >
                        {visibleColumns.map((col) => (
                          <td
                            key={col}
                            className="p-3 truncate block-cell"
                            style={{
                              width: colWidths[col] || 160,
                              color: textContrastSub,
                            }}
                          >
                            {col === "Profit" || col === "Sales" ? (
                              <span className="font-semibold" style={{ color: Number(row[col]) < 0 ? tokens.textDanger : tokens.textSuccess }}>
                                {Number(row[col]) < 0 ? "-" : ""}
                                ${Math.abs(Number(row[col] || 0)).toLocaleString()}
                              </span>
                            ) : (
                              renderHighlightedCell(row[col])
                            )}
                          </td>
                        ))}
                      </tr>
                    );
                  })}

                  {/* Virtualized List Bottom Spacer height */}
                  {endIndex < paginatedRows.length && (
                    <tr style={{ height: (paginatedRows.length - endIndex) * ROW_HEIGHT }}>
                      <td colSpan={visibleColumns.length} className="p-0 border-0" />
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* Dynamic Spreadsheet-style Footer Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between border rounded-xl p-3 gap-3" style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle, color: textContrastBody }}>
          <div className="flex items-center space-x-2 text-xs">
            <span style={{ color: textContrastSub }}>
              {isArabic ? "الصفوف في الصفحة:" : "Rows per page:"}
            </span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                playSound("click");
                setRowsPerPage(Number(e.target.value));
              }}
              className="px-2 py-1 rounded border text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle, color: tokens.textPrimary }}
            >
              {[50, 100, 200, 500].map(sz => (
                <option key={sz} value={sz}>{sz}</option>
              ))}
            </select>
            <span className="ml-4" style={{ color: textContrastSub }}>
              {isArabic 
                ? `عرض ${sortedAndSearchedRows.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1} إلى ${Math.min(sortedAndSearchedRows.length, currentPage * rowsPerPage)} من أصل ${sortedAndSearchedRows.length.toLocaleString()} صف`
                : `Showing ${sortedAndSearchedRows.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1} to ${Math.min(sortedAndSearchedRows.length, currentPage * rowsPerPage)} of ${sortedAndSearchedRows.length.toLocaleString()} rows`
              }
            </span>
          </div>

          <div className="flex items-center space-x-1.5 flex-wrap">
            {/* First Button */}
            <button
              onClick={() => {
                if (currentPage > 1) {
                  playSound("click");
                  setCurrentPage(1);
                }
              }}
              disabled={currentPage === 1}
              className={`px-2 py-1.5 rounded border text-[10px] uppercase font-black cursor-pointer tracking-wider transition ${
                currentPage === 1 ? "opacity-30 cursor-not-allowed" : "hover:bg-slate-300 dark:hover:bg-slate-700"
              }`}
              style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle, color: tokens.textPrimary }}
            >
              {isArabic ? "الأولى" : "First"}
            </button>

            {/* Previous Button */}
            <button
              onClick={() => {
                if (currentPage > 1) {
                  playSound("click");
                  setCurrentPage(prev => Math.max(1, prev - 1));
                }
              }}
              disabled={currentPage === 1}
              className={`p-1.5 rounded border text-xs cursor-pointer flex items-center justify-center transition ${
                currentPage === 1 ? "opacity-30 cursor-not-allowed" : "hover:bg-slate-300 dark:hover:bg-slate-700"
              }`}
              style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle, color: tokens.textPrimary }}
            >
              <ChevronLeft size={14} />
            </button>

            {/* Current Page Manual Number Keyboard Input */}
            <div className="flex items-center space-x-1.5 text-xs">
              <span style={{ color: textContrastSub }}>{isArabic ? "صفحة" : "Page"}</span>
              <input
                type="number"
                min={1}
                max={Math.max(1, Math.ceil(sortedAndSearchedRows.length / rowsPerPage))}
                value={currentPage}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  const maxPage = Math.max(1, Math.ceil(sortedAndSearchedRows.length / rowsPerPage));
                  if (!isNaN(val) && val >= 1 && val <= maxPage) {
                    setCurrentPage(val);
                  }
                }}
                className="w-12 px-1.5 py-1 text-center font-bold border rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
                style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle, color: tokens.textPrimary }}
              />
              <span style={{ color: textContrastSub }}>
                {isArabic 
                  ? `من أصل ${Math.max(1, Math.ceil(sortedAndSearchedRows.length / rowsPerPage))}` 
                  : `of ${Math.max(1, Math.ceil(sortedAndSearchedRows.length / rowsPerPage))}`
                }
              </span>
            </div>

            {/* Next Button */}
            <button
              onClick={() => {
                const maxPage = Math.max(1, Math.ceil(sortedAndSearchedRows.length / rowsPerPage));
                if (currentPage < maxPage) {
                  playSound("click");
                  setCurrentPage(prev => Math.min(maxPage, prev + 1));
                }
              }}
              disabled={currentPage >= Math.max(1, Math.ceil(sortedAndSearchedRows.length / rowsPerPage))}
              className={`p-1.5 rounded border text-xs cursor-pointer flex items-center justify-center transition ${
                currentPage >= Math.max(1, Math.ceil(sortedAndSearchedRows.length / rowsPerPage)) ? "opacity-30 cursor-not-allowed" : "hover:bg-slate-300 dark:hover:bg-slate-700"
              }`}
              style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle, color: tokens.textPrimary }}
            >
              <ChevronRight size={14} />
            </button>

            {/* Last Button */}
            <button
              onClick={() => {
                const maxPage = Math.max(1, Math.ceil(sortedAndSearchedRows.length / rowsPerPage));
                if (currentPage < maxPage) {
                  playSound("click");
                  setCurrentPage(maxPage);
                }
              }}
              disabled={currentPage >= Math.max(1, Math.ceil(sortedAndSearchedRows.length / rowsPerPage))}
              className={`px-2 py-1.5 rounded border text-[10px] uppercase font-black cursor-pointer tracking-wider transition ${
                currentPage >= Math.max(1, Math.ceil(sortedAndSearchedRows.length / rowsPerPage)) ? "opacity-30 cursor-not-allowed" : "hover:bg-slate-300 dark:hover:bg-slate-700"
              }`}
              style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle, color: tokens.textPrimary }}
            >
              {isArabic ? "الأخيرة" : "Last"}
            </button>
          </div>
        </div>

        {/* Real-time Row detail visual sidebar */}
        <AnimatePresence>
          {selectedRow && (
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className="absolute right-0 top-0 bottom-0 w-80 shadow-2xl border-l z-30 p-5 flex flex-col space-y-4"
              style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderStrong }}
            >
              <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: tokens.borderSubtle }}>
                <h3 className="text-sm font-extrabold uppercase tracking-widest" style={{ color: tokens.textPrimary }}>
                  {isArabic ? "📋 تفاصيل السجل المحدد" : "📋 Selected Record Details"}
                </h3>
                <button
                  onClick={() => setSelectedRow(null)}
                  className="p-1 rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-600 transition"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3">
                {dashboardData.columns.map((col) => (
                  <div key={col} className="p-2 ml-1 rounded-lg" style={{ backgroundColor: tokens.bgElevated }}>
                    <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: tokens.textTertiary }}>
                      {col}
                    </div>
                    <div className="text-xs font-semibold mt-1" style={{ color: textContrastBody }}>
                      {col === "Profit" || col === "Sales"
                        ? `$${Number(selectedRow[col] || 0).toLocaleString()}`
                        : String(selectedRow[col] ?? "N/A")}
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-[10px] text-center font-bold italic" style={{ color: tokens.accentSecondary }}>
                Dashboard Builder By Shami
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
