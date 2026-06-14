import React, { useState, useRef } from "react";
import { Upload, FileSpreadsheet, RefreshCw, Layers, CheckCircle2, AlertTriangle, Play, HelpCircle } from "lucide-react";
import { motion } from "motion/react";
import { DashboardData, ColumnInfo, SheetData } from "../types";
import { ensureContrast } from "../theme";
import { playSound } from "../utils/audio";
import Papa from "papaparse";
import * as XLSX from "xlsx";

interface UploadSectionProps {
  onDatasetLoaded: (data: DashboardData) => void;
  tokens: any;
  isArabic: boolean;
  onTrackAction: (name: string, type: string, action: string) => void;
  onLoadPreset: () => void;
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  onDatasetLoaded,
  tokens,
  isArabic,
  onTrackAction,
  onLoadPreset,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filePreview, setFilePreview] = useState<{
    fileName: string;
    rowCount: number;
    columnsWithTypes: ColumnInfo[];
    previewRows: any[];
    rawRows: any[];
    sheets?: SheetData[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const processUploadedFile = (file: File) => {
    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    if (extension === "csv") {
      processCSVFile(file);
    } else if (["xlsx", "xls", "xlsm", "xlsb"].includes(extension)) {
      processExcelFile(file);
    } else {
      setErrorMsg(
        isArabic
          ? "تنسيق غير مدعوم. يرجى إدخال ملف CSV أو Excel (.xlsx, .xls, .xlsm, .xlsb)"
          : "Unsupported format. Please upload CSV or Excel files (.xlsx, .xls, .xlsm, .xlsb)"
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    processUploadedFile(file);
  };

  const handleParsedData = (rawRows: any[], headers: string[], fileName: string, sourceFormat: "CSV" | "Excel", sheets?: SheetData[]) => {
    try {
      if (rawRows.length === 0) {
        throw new Error(isArabic ? "لم يتم قراءة أي سجل صالح من الملف." : "No valid data records could be extracted from this file.");
      }

      const cleanHeaders = headers.map(h => String(h || "").trim()).filter(Boolean);
      if (cleanHeaders.length === 0) {
        throw new Error(isArabic ? "لا توجد ترويسات أعمدة صالحة في الملف." : "No valid column headers found in the file.");
      }

      // Auto detect columns and types
      const columnsWithTypes: ColumnInfo[] = cleanHeaders.map((name) => {
        let isNum = true;
        let isDate = true;

        const samples = rawRows.slice(0, 15).map((r) => r[name]);
        const nonNullSamples = samples.filter((v) => v !== undefined && v !== null && v !== "");
        if (!nonNullSamples.length) {
          return { name, type: "string" };
        }

        nonNullSamples.forEach((v) => {
          if (isNaN(Number(v))) isNum = false;
          const parsedDate = Date.parse(String(v));
          if (isNaN(parsedDate) || String(v).length < 6) isDate = false;
        });

        let detectedType: "number" | "date" | "category" | "string" = "string";
        if (isNum) {
          detectedType = "number";
        } else if (isDate) {
          detectedType = "date";
        } else {
          // Check cardinality for Category vs String
          const uniqueVals = new Set(rawRows.map((r) => r[name]));
          if (uniqueVals.size < 12) {
            detectedType = "category";
          } else {
            detectedType = "string";
          }
        }

        return { name, type: detectedType };
      });

      // Format clean row records
      const cleanedData = rawRows.map((row) => {
        const clean: any = {};
        columnsWithTypes.forEach((col) => {
          const rawVal = row[col.name];
          if (col.type === "number") {
            clean[col.name] = rawVal !== undefined && rawVal !== null && rawVal !== "" ? Number(rawVal) : 0;
          } else {
            clean[col.name] = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : "";
          }
        });
        return clean;
      });

      setFilePreview({
        fileName,
        rowCount: cleanedData.length,
        columnsWithTypes,
        previewRows: cleanedData.slice(0, 5),
        rawRows: cleanedData,
        sheets,
      });

      // Play short file-upload success tune
      playSound("success");

      setErrorMsg(null);
      onTrackAction(fileName, `${sourceFormat} Dataset`, "UPLOADED");

    } catch (err: any) {
      setErrorMsg(err.message || "Unrecognized document structure.");
    }
  };

  const processCSVFile = (file: File) => {
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors && results.errors.length > 0 && results.data.length === 0) {
          setErrorMsg(isArabic ? "فشل تحليل ملف CSV." : "Failed to parse CSV file using PapaParse.");
          return;
        }
        handleParsedData(results.data, results.meta.fields || [], file.name, "CSV");
      },
      error: (err: any) => {
        setErrorMsg(isArabic ? `فشل التحليل: ${err.message}` : `Parse error: ${err.message}`);
      }
    });
  };

  const processExcelFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        
        if (workbook.SheetNames.length === 0) {
          throw new Error(isArabic ? "ملف Excel لا يحتوي على أي صفحات." : "Excel file does not contain any sheets.");
        }
        
        const sheetsArray: SheetData[] = [];
        let primaryRows: any[] = [];
        let primaryHeaders: string[] = [];
        
        workbook.SheetNames.forEach((sheetName, sIdx) => {
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
          if (jsonData.length === 0) return;
          
          const headers = (jsonData[0] as any[]).map((h) => String(h || "").trim()).filter(Boolean);
          if (headers.length === 0) return;
          
          const rawRows: any[] = [];
          for (let i = 1; i < jsonData.length; i++) {
            const rowArr = jsonData[i] as any[];
            if (!rowArr || rowArr.length === 0) continue;
            
            const rowObj: any = {};
            headers.forEach((header, colIdx) => {
              rowObj[header] = rowArr[colIdx] !== undefined ? rowArr[colIdx] : "";
            });
            const hasVal = Object.values(rowObj).some(val => val !== "");
            if (hasVal) {
              rawRows.push(rowObj);
            }
          }

          if (rawRows.length === 0) return;

          // Determine column types
          const columnsWithTypes: ColumnInfo[] = headers.map((name) => {
            let isNum = true;
            let isDate = true;

            const samples = rawRows.slice(0, 15).map((r) => r[name]);
            const nonNullSamples = samples.filter((v) => v !== undefined && v !== null && v !== "");
            if (!nonNullSamples.length) return { name, type: "string" };

            nonNullSamples.forEach((v) => {
              if (isNaN(Number(v))) isNum = false;
              const parsedDate = Date.parse(String(v));
              if (isNaN(parsedDate) || String(v).length < 6) isDate = false;
            });

            let typeVal: "number" | "date" | "category" | "string";
            if (isNum) typeVal = "number";
            else if (isDate) typeVal = "date";
            else {
              const uniqueVals = new Set(rawRows.map(r => r[name]));
              typeVal = uniqueVals.size < 12 ? "category" : "string";
            }

            return { name, type: typeVal };
          });

          // Build cleaned data rows
          const cleanedData = rawRows.map((row) => {
            const clean: any = {};
            columnsWithTypes.forEach((col) => {
              const rawVal = row[col.name];
              if (col.type === "number") {
                clean[col.name] = rawVal !== undefined && rawVal !== null && rawVal !== "" ? Number(rawVal) : 0;
              } else {
                clean[col.name] = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : "";
              }
            });
            return clean;
          });

          sheetsArray.push({
            sheetName,
            cleanedData,
            columns: headers,
            columnsWithTypes,
            rowCount: cleanedData.length
          });

          // First sheet is primary view data
          if (sIdx === 0 || primaryRows.length === 0) {
            primaryRows = rawRows;
            primaryHeaders = headers;
          }
        });

        if (sheetsArray.length === 0) {
          throw new Error(isArabic ? "لم يتم قراءة أي سجل صالح من صفحات ملف Excel." : "No sheet could be loaded with valid tabular format.");
        }
        
        handleParsedData(primaryRows, primaryHeaders, file.name, "Excel", sheetsArray);
      } catch (err: any) {
        setErrorMsg(isArabic ? `فشل تحليل ملف Excel: ${err.message}` : `Excel parse error: ${err.message}`);
      }
    };
    reader.onerror = () => {
      setErrorMsg(isArabic ? "فشل قراءة دفق ملف Excel." : "Error reading Excel file stream.");
    };
    reader.readAsArrayBuffer(file);
  };

  const executeAnalysis = async () => {
    if (!filePreview) return;
    setLoading(true);
    try {
      const response = await fetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dataSample: filePreview.rawRows.slice(0, 30),
          columns: filePreview.columnsWithTypes.map((c) => c.name),
          columnsWithTypes: filePreview.columnsWithTypes,
          rowCount: filePreview.rowCount,
          fileName: filePreview.fileName,
        }),
      });

      if (!response.ok) {
        throw new Error("Analysis engine failed or timeout.");
      }

      const analyzedPayload = await response.json();
      
      onDatasetLoaded({
        fileName: filePreview.fileName,
        rowCount: filePreview.rowCount,
        colCount: filePreview.columnsWithTypes.length,
        datasetType: filePreview.fileName.toLowerCase().endsWith(".csv") ? "CSV Dataset" : "Excel Spreadsheet",
        geminiSummary: analyzedPayload.summary_en || analyzedPayload.summary_ar,
        summary_en: analyzedPayload.summary_en,
        summary_ar: analyzedPayload.summary_ar,
        columns: filePreview.columnsWithTypes.map((c) => c.name),
        columnsWithTypes: filePreview.columnsWithTypes,
        cleanedData: filePreview.rawRows,
        kpis: analyzedPayload.kpis || [],
        charts: analyzedPayload.charts || [],
        pivots: analyzedPayload.pivots || [{
          headers: filePreview.columnsWithTypes.slice(0, 4).map((c) => c.name),
          rows: filePreview.rawRows.slice(0, 10).map((r) => filePreview.columnsWithTypes.slice(0, 4).map((c) => String(r[c.name])))
        }],
        sheets: filePreview.sheets,
      });

    } catch (e) {
      console.error("Gemini failed, using smart local fallback engine...", e instanceof Error ? e.message : String(e));
      // Fallback
      onDatasetLoaded({
        fileName: filePreview.fileName,
        rowCount: filePreview.rowCount,
        colCount: filePreview.columnsWithTypes.length,
        datasetType: filePreview.fileName.toLowerCase().endsWith(".csv") ? "CSV Dataset" : "Excel Spreadsheet",
        geminiSummary: isArabic ? "فشل الاتصال بمحرك الذكاء الاصطناعي. تم تحميل البيانات محلياً." : "AI Engine connection failed. Data loaded locally.",
        summary_en: "AI Engine connection failed. Data loaded locally.",
        summary_ar: "فشل الاتصال بمحرك الذكاء الاصطناعي. تم تحميل البيانات محلياً.",
        columns: filePreview.columnsWithTypes.map((c) => c.name),
        columnsWithTypes: filePreview.columnsWithTypes,
        cleanedData: filePreview.rawRows,
        kpis: [],
        charts: [],
        pivots: [{
          headers: filePreview.columnsWithTypes.slice(0, 4).map((c) => c.name),
          rows: filePreview.rawRows.slice(0, 10).map((r) => filePreview.columnsWithTypes.slice(0, 4).map((c) => String(r[c.name])))
        }],
        sheets: filePreview.sheets,
      });
    } finally {
      setLoading(false);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    processUploadedFile(file);
  };

  const textContrastBody = ensureContrast(tokens.textPrimary, tokens.bgSurface);

  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      {/* Visual Header */}
      <div className="text-center mb-10">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="inline-flex p-3 rounded-full mb-3"
          style={{ backgroundColor: tokens.kpi1Bg }}
        >
          <FileSpreadsheet size={40} style={{ color: tokens.kpi1Accent }} />
        </motion.div>
        <h2 className="text-3xl font-extrabold tracking-tight" style={{ color: textContrastBody }}>
          {isArabic ? "لوحة بناء التقارير الذكية بلمسة واحدة" : "Smart One-Click Dashboard Studio"}
        </h2>
        <p className="mt-2 text-sm" style={{ color: tokens.textSecondary }}>
          {isArabic
            ? "قم بإسقاط أي ملف مبيعات أو مصفوفة بيانات Excel/CSV لتوليد تقرير تحليلي احترافي يعتمد على الذكاء الاصطناعي مجهز بـ ١٢ مخططاً بيانياً ومجموعة تصديرات متميزة."
            : "Drop any Excel or CSV list here to synthesize a premium, customized master report with 12 dynamic charts, instant pivot tables, and pristine analyst summaries."}
        </p>

        {/* Action Presets */}
        <div className="flex items-center justify-center space-x-3 mt-4">
          <button
            onClick={onLoadPreset}
            className="px-4 py-2 text-xs font-semibold rounded-lg flex items-center space-x-2 border transition-all cursor-pointer hover:scale-105 shadow-sm"
            style={{
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderStrong,
              color: tokens.textAccent,
            }}
          >
            <Layers size={14} />
            <span>{isArabic ? "📈 تشغيل نسخة تجريبية فورية (متكاملة)" : "📈 Load E-Commerce Sales Preview"}</span>
          </button>
        </div>
      </div>

      {/* Main Drag & Drop Zone */}
      {!filePreview ? (
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className="flex flex-col items-center justify-center border-2 border-dashed rounded-3xl p-12 text-center transition-all min-h-[300px]"
          style={{
            backgroundColor: isDragging ? tokens.bgSelected : tokens.bgSurface,
            borderColor: isDragging ? tokens.borderAccent : tokens.borderDefault,
          }}
        >
          {/* Hidden File Input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept=".csv, .xlsx, .xls, .xlsm, .xlsb"
          />

          <Upload size={48} className="animate-bounce mb-4 text-blue-500" />
          <h3 className="text-lg font-bold mb-2" style={{ color: tokens.textPrimary }}>
            {isArabic ? "اختر ملفاً من حاسوبك أو أسقطه هنا" : "Choose dataset file or drag and drop"}
          </h3>
          <p className="text-xs text-gray-500 mb-6">
            {isArabic
              ? "يدعم ملفات CSV أو Excel بجميع أنواعها (.xlsx, .xls, .xlsm, .xlsb)"
              : "Supports CSV or Excel spreadsheets (.xlsx, .xls, .xlsm, .xlsb)"}
          </p>

          {/* Interactive Upload Button */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center w-full max-w-sm">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-md active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center space-x-2 w-full"
              style={{ backgroundColor: tokens.accentPrimary }}
            >
              <Upload size={14} />
              <span>{isArabic ? "تحميل ملف (CSV / Excel)" : "Upload File (CSV / Excel)"}</span>
            </button>
          </div>

          <div className="mt-6 px-4 py-2 rounded-xl bg-orange-50 text-[11px] font-medium text-orange-800 flex items-center space-x-2 border border-orange-100">
            <HelpCircle size={14} className="flex-shrink-0" />
            <span>
              {isArabic
                ? "🚀 تقدير زمن المعالجة: أقل من ٤ ثوانٍ لـ ١٢,٠٠٠ سجل مبيعات وهرم البيانات"
                : "🚀 Estimated overhead: ~4 seconds for 12,000 tabular data rows"}
            </span>
          </div>
        </div>
      ) : (
        /* Preview Before Processing Stage */
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border p-6 flex flex-col space-y-5"
          style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
        >
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: tokens.borderSubtle }}>
            <div className="flex items-center space-x-3">
              <CheckCircle2 size={24} className="text-emerald-500" />
              <div>
                <h3 className="text-base font-bold" style={{ color: tokens.textPrimary }}>
                  {filePreview.fileName}
                </h3>
                <p className="text-xs text-gray-500">
                  {isArabic
                    ? `تم رصد ${filePreview.rowCount.toLocaleString()} صفاً بنجاح`
                    : `Discovered ${filePreview.rowCount.toLocaleString()} data lines correctly`}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setFilePreview(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="p-1.5 rounded-lg border text-xs font-semibold hover:bg-red-50 hover:text-red-600 transition flex items-center space-x-1 cursor-pointer"
              style={{ borderColor: tokens.borderDefault, color: tokens.textSecondary }}
            >
              <RefreshCw size={12} />
              <span>{isArabic ? "تغيير الملف" : "Re-upload"}</span>
            </button>
          </div>

          {/* Column Dimension Type Chips */}
          <div>
            <h4 className="text-xs font-semibold mb-2" style={{ color: tokens.textTertiary }}>
              {isArabic ? "🏷️ الكشف التلقائي عن أبعاد البيانات:" : "🏷️ Auto Detected Column Dimensions:"}
            </h4>
            <div className="flex flex-wrap gap-2">
              {filePreview.columnsWithTypes.map((col, idx) => {
                const colors = {
                  number: { bg: "#DBEAFE", text: "#1E3A8A", label: isArabic ? "🔢 رقم" : "🔢 Number" },
                  date: { bg: "#FEF3C7", text: "#78350F", label: isArabic ? "📅 تاريخ" : "📅 Date" },
                  category: { bg: "#D1FAE5", text: "#064E3B", label: isArabic ? "📍 فئة محددة" : "📍 Category" },
                  string: { bg: "#F3F4F6", text: "#374151", label: isArabic ? "🔤 نص حر" : "🔤 Text" },
                }[col.type];

                return (
                  <div
                    key={idx}
                    className="px-2.5 py-1 rounded-full text-xs font-bold flex items-center space-x-1.5"
                    style={{ backgroundColor: colors.bg, color: colors.text }}
                  >
                    <span>{col.name}</span>
                    <span className="opacity-60 font-normal text-[10px]">({colors.label})</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* First 5 rows Preview Table */}
          <div>
            <h4 className="text-xs font-semibold mb-2" style={{ color: tokens.textTertiary }}>
              {isArabic ? "📋 معاينة أولية لـ ٥ صفوف:" : "📋 First 5 Rows Preview:"}
            </h4>
            <div className="overflow-x-auto rounded-xl border" style={{ borderColor: tokens.borderSubtle }}>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr style={{ backgroundColor: tokens.bgElevated }}>
                    {filePreview.columnsWithTypes.map((col, idx) => (
                      <th
                        key={idx}
                        className="p-2 border-b font-extrabold truncate"
                        style={{ color: tokens.textPrimary, borderColor: tokens.borderSubtle }}
                      >
                        {col.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filePreview.previewRows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      style={{ backgroundColor: rIdx % 2 === 0 ? tokens.bgSurface : tokens.bgElevated }}
                    >
                      {filePreview.columnsWithTypes.map((col, cIdx) => (
                        <td
                          key={cIdx}
                          className="p-2 border-b truncate max-w-[150px]"
                          style={{ color: tokens.textSecondary, borderColor: tokens.borderSubtle }}
                        >
                          {String(row[col.name] ?? "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Build Master Studio Button */}
          <button
            onClick={executeAnalysis}
            disabled={loading}
            className="w-full py-4 bg-indigo-600 rounded-xl font-bold text-white hover:bg-indigo-700 active:scale-[0.99] transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-md"
            style={{
              backgroundColor: tokens.accentPrimary,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? (
              <>
                <RefreshCw className="animate-spin" size={18} />
                <span>
                  {isArabic
                    ? "✨ جاري معالجة البيانات وبناء الرسوم البيانية..."
                    : "✨ Engineering Dashboard & Formulating Insights..."}
                </span>
              </>
            ) : (
              <>
                <Play size={18} />
                <span>
                  {isArabic
                    ? "⚡ توليد الاستوديو وإنشاء التقرير الذكي"
                    : "⚡ Synthesize Studio & Construct Visualizer"}
                </span>
              </>
            )}
          </button>
        </motion.div>
      )}

      {/* Error Message rendering card */}
      {errorMsg && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-6 p-4 rounded-xl border flex items-start space-x-3 bg-red-50 text-red-800 border-red-200"
        >
          <AlertTriangle size={20} className="flex-shrink-0 mt-0.5 text-red-600" />
          <div>
            <h4 className="font-bold text-sm">
              {isArabic ? "تنبيه هيكل البيانات:" : "Data Parsing Alert:"}
            </h4>
            <p className="text-xs mt-1">{errorMsg}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
};
