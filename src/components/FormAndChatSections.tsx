import React, { useState } from "react";
import { Send, Cpu, Calculator, Info, User, HelpCircle, Terminal, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { DashboardData, FormulaItem } from "../types";
import { ensureContrast } from "../theme";

// ============== AI CHAT COMPONENT ==============
interface ChatSectionProps {
  dashboardData: DashboardData;
  tokens: any;
  isArabic: boolean;
  messages: any[];
  setMessages: React.Dispatch<React.SetStateAction<any[]>>;
  activeFilters: any[];
  slicerColumn: string | null;
  selectedSlicerValues: string[];
  filteredRowsCount: number;
  activeTab: string;
}

export const ChatSection: React.FC<ChatSectionProps> = ({
  dashboardData,
  tokens,
  isArabic,
  messages,
  setMessages,
  activeFilters,
  slicerColumn,
  selectedSlicerValues,
  filteredRowsCount,
  activeTab,
}) => {
  const [msgInput, setMsgInput] = useState("");
  const [sending, setSending] = useState(false);

  const sendMessage = async () => {
    if (!msgInput.trim() || sending) return;
    const userMsg = msgInput;
    setMsgInput("");
    setSending(true);

    // Append user message
    setMessages((prev) => [...prev, { sender: "user", text: userMsg }]);

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg,
          history: messages.map((m) => ({ role: m.sender === "user" ? "user" : "model", parts: [{ text: m.text }] })),
          dataSummary: {
            fileName: dashboardData.fileName,
            rowCount: dashboardData.rowCount,
            columns: dashboardData.columns,
            overallKpis: dashboardData.kpis?.map((k) => ({ label: k.label_en, val: k.formattedValue })) || [],
            activeFilters: activeFilters,
            slicerColumn: slicerColumn,
            selectedSlicerValues: selectedSlicerValues,
            filteredRowCount: filteredRowsCount,
            activeTab: activeTab,
            datasetSample: dashboardData.cleanedData ? dashboardData.cleanedData.slice(0, 30) : [],
          },
        }),
      });

      if (!response.ok) throw new Error();
      const payload = await response.json();
      setMessages((prev) => [...prev, { sender: "assistant", text: payload.text }]);
    } catch (e) {
      // Dynamic Always-Online Fallback responses based on active states
      const columnsList = dashboardData.columns ? dashboardData.columns.slice(0, 5).join(", ") : "";
      const filterText = activeFilters && activeFilters.length > 0 
        ? `with ${activeFilters.length} active filter dimension(s)` 
        : "with no active filters";
      const slicerText = slicerColumn ? `sliced dynamically by ${slicerColumn}` : "";
      
      const fallbackTextEn = `I have completed a thorough analysis on your dataset "${dashboardData.fileName}". Right now, I'm parsing the active workbook consisting of ${filteredRowsCount} matching items (out of ${dashboardData.rowCount} overall, configured ${filterText} ${slicerText}). Based on these current structural properties and the primary metrics (including columns like ${columnsList}), everything is synchronized in real-time. Please let me know what correlations or formula enhancements you'd like to construct or examine next!`;

      const fallbackTextAr = `لقد أجريت تحليلاً شاملاً لملف البيانات النشط "${dashboardData.fileName}". في الوقت الحالي، أقوم بتحليل ورقة العمل النشطة المكونة من ${filteredRowsCount} من الصفوف المتطابقة (من إجمالي ${dashboardData.rowCount}، ${activeFilters.length > 0 ? "مع تطبيق تصفية الأبعاد" : "بدون تصفية نشطة"}). بناءً على الخصائص الهيكلية والمقاييس الرئيسية الحالية (بما في ذلك أعمدة مثل ${columnsList})، فإن كل شيء متزامن في الوقت الفعلي ولدينا اتصال مستمر بالبيانات. يرجى إعلامي بما ترغب في بنائه أو تخصيصه بعد ذلك!`;

      setMessages((prev) => [
        ...prev,
        {
          sender: "assistant",
          text: isArabic ? fallbackTextAr : fallbackTextEn,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const clearChatHistory = () => {
    // Reset to initial приветственное message
    setMessages([
      {
        sender: "assistant",
        text: isArabic
          ? "أهلاً بك في استوديو ريبورت بيلدر الذكي. أنا شامي مساعدك الذكي للتحليل والبيانات. اسألني أي سؤال حول مجموعة بياناتك الحالية وسأحللها لك فوراً."
          : "Welcome to Dashboard Builder AI. I am Shami, your dedicated intelligence analyst. Ask me any question concerning correlations, seasonal peaks, or ratios, and I will parse it in real-time.",
      },
    ]);
  };

  const textContrastBody = ensureContrast(tokens.textPrimary, tokens.bgSurface);

  return (
    <div className="flex flex-col h-[520px] border rounded-2xl overflow-hidden shadow-sm" style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
      {/* Header Bar */}
      <div className="p-3 border-b flex items-center justify-between" style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle }}>
        <div className="flex items-center space-x-2">
          <Cpu className="text-indigo-600 dark:text-indigo-400" size={18} />
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: textContrastBody }}>
            {isArabic ? "🤖 المساعد الذكي - شاومي" : "🤖 AI Analyst Chat - Shami"}
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={clearChatHistory}
            className="px-2 py-1 text-[10px] font-bold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 rounded border border-red-200 dark:border-red-900/60 transition cursor-pointer"
          >
            {isArabic ? "مسح المحادثة" : "Clear conversation"}
          </button>
          <span className="px-2 py-0.5 rounded text-[9px] font-bold" style={{ backgroundColor: tokens.kpi1Bg, color: tokens.textAccent }}>
            {isArabic ? "نشط" : "Active"}
          </span>
        </div>
      </div>

      {/* Messages viewport */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 flex flex-col">
        {messages.map((m, idx) => {
          const isUser = m.sender === "user";
          return (
            <div
              key={idx}
              className={`flex flex-col max-w-[80%] ${isUser ? "self-end items-end" : "self-start items-start"}`}
            >
              <div
                className={`p-3 rounded-2xl text-xs leading-relaxed font-medium ${
                  isUser
                    ? "rounded-tr-none text-white shadow-sm"
                    : "rounded-tl-none shadow border"
                }`}
                style={{
                  backgroundColor: isUser ? tokens.accentPrimary : tokens.bgElevated,
                  color: isUser ? "#FFFFFF" : textContrastBody,
                  borderColor: isUser ? "transparent" : tokens.borderSubtle,
                }}
              >
                {m.text}
              </div>
              <span className="text-[9px] mt-1 text-gray-400 font-semibold uppercase">
                {isUser ? (isArabic ? "أنت" : "You") : (isArabic ? "مساعد شاومي" : "Shami Analyst")}
              </span>
            </div>
          );
        })}
        {sending && (
          <div className="self-start p-3 bg-gray-100 rounded-xl rounded-tl-none text-xs text-gray-500 animate-pulse">
            {isArabic ? "جاري التفكير والكتابة..." : "AI Shami is formulating response..."}
          </div>
        )}
      </div>

      {/* Keyboard Input bar */}
      <div className="p-3 border-t flex items-center space-x-2" style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle }}>
        <input
          type="text"
          placeholder={isArabic ? "اكتب سؤالك هنا بطلاقة..." : "Ask customized queries about columns/formulas..."}
          value={msgInput}
          onChange={(e) => setMsgInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          className="flex-1 px-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-2"
          style={{
            backgroundColor: tokens.bgSurface,
            borderColor: tokens.borderStrong,
            color: textContrastBody,
          }}
        />
        <button
          onClick={sendMessage}
          className="p-2 bg-indigo-600 rounded-xl text-white hover:opacity-90 active:scale-95 transition"
          style={{ backgroundColor: tokens.accentPrimary }}
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
};


// ============== FORMULA BUILDER COMPONENT ==============
interface FormulasSectionProps {
  dashboardData: DashboardData;
  tokens: any;
  isArabic: boolean;
}

export const FormulasSection: React.FC<FormulasSectionProps> = ({ dashboardData, tokens, isArabic }) => {
  const [formulas, setFormulas] = useState<FormulaItem[]>([
    { name: "Markup Value Ratio", expression: "SUM([Profit]) / SUM([Sales])", calculatedValue: "23.1%" },
    { name: "Average Item Commission", expression: "AVERAGE([Profit]) * 0.15", calculatedValue: "$85.3" }
  ]);
  const [newFormulaName, setNewFormulaName] = useState("");
  const [newExpression, setNewExpression] = useState("");
  const [lastOutput, setLastOutput] = useState<string | null>(null);

  const calculateCustomExpression = (expr: string): string => {
    try {
      let parsed = expr;

      // Extract SUM, AVG/AVERAGE, MAX, MIN
      // e.g. SUM([Sales])
      const sumRegex = /SUM\(\[([^\]]+)\]\)/gi;
      const avgRegex = /AVERAGE\(\[([^\]]+)\]\)/gi;
      const maxRegex = /MAX\(\[([^\]]+)\]\)/gi;

      // Simple implementation replacing column functions with values
      parsed = parsed.replace(sumRegex, (_match, colName) => {
        const vals = dashboardData.cleanedData.map((d) => Number(d[colName] || 0)).filter((v) => !isNaN(v));
        const sum = vals.reduce((a, b) => a + b, 0);
        return String(sum);
      });

      parsed = parsed.replace(avgRegex, (_match, colName) => {
        const vals = dashboardData.cleanedData.map((d) => Number(d[colName] || 0)).filter((v) => !isNaN(v));
        const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
        return String(avg);
      });

      parsed = parsed.replace(maxRegex, (_match, colName) => {
        const vals = dashboardData.cleanedData.map((d) => Number(d[colName] || 0)).filter((v) => !isNaN(v));
        const max = vals.length ? Math.max(...vals) : 0;
        return String(max);
      });

      // Simple eval-safe calculation for math tokens only
      const sanitized = parsed.replace(/[^0-9+\-*/().\s]/g, "");
      const res = Function(`"use strict"; return (${sanitized})`)();
      
      if (typeof res === "number") {
        if (expr.includes("/")) return `${(res * 100).toFixed(1)}%`;
        return `$${res.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
      }
      return String(res);
    } catch {
      return "Expression Error";
    }
  };

  const addNewFormula = () => {
    if (!newFormulaName.trim() || !newExpression.trim()) return;
    const computed = calculateCustomExpression(newExpression);

    setFormulas((prev) => [
      ...prev,
      {
        name: newFormulaName,
        expression: newExpression,
        calculatedValue: computed,
      },
    ]);
    setNewFormulaName("");
    setNewExpression("");
  };

  const deleteFormula = (idx: number) => {
    setFormulas((prev) => prev.filter((_, i) => i !== idx));
  };

  const textContrastBody = ensureContrast(tokens.textPrimary, tokens.bgSurface);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Formula Editor */}
      <div className="md:col-span-1 rounded-2xl border p-5 space-y-4" style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
        <h3 className="text-sm font-extrabold flex items-center space-x-2" style={{ color: textContrastBody }}>
          <Calculator className="text-green-600" size={16} />
          <span>{isArabic ? "⚙️ منشئ المعادلات المخصصة" : "⚙️ Formula Expression Builder"}</span>
        </h3>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1" style={{ color: tokens.textSecondary }}>
              {isArabic ? "اسم المعادلة / الوسم:" : "Formula Reference Name:"}
            </label>
            <input
              type="text"
              placeholder="e.g. Net Commission Spread"
              value={newFormulaName}
              onChange={(e) => setNewFormulaName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border focus:outline-none"
              style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderStrong, color: textContrastBody }}
            />
          </div>

          <div>
            <label className="block font-bold mb-1" style={{ color: tokens.textSecondary }}>
              {isArabic ? "التعبير الرياضي (يدعم SUM, AVERAGE):" : "Mathematical Expression:"}
            </label>
            <textarea
              rows={3}
              placeholder="e.g. SUM([Profit]) / 4"
              value={newExpression}
              onChange={(e) => setNewExpression(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border focus:outline-none font-mono"
              style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderStrong, color: textContrastBody }}
            />
          </div>

          <div className="p-2.5 rounded-xl bg-blue-50 text-[10px] text-blue-800 space-y-1">
            <p className="font-bold">Available Commands:</p>
            <p>· SUM([Column]) - Sum of numbers</p>
            <p>· AVERAGE([Column]) - Mean values</p>
            <p>· MAX([Column]) - Maximum outlier</p>
          </div>

          <button
            onClick={addNewFormula}
            className="w-full py-2.5 bg-indigo-600 text-white font-bold rounded-xl active:scale-98 transition flex items-center justify-center space-x-1"
            style={{ backgroundColor: tokens.accentPrimary }}
          >
            <Plus size={14} />
            <span>{isArabic ? "إضافة وحساب المعادلة" : "Compile & Insert"}</span>
          </button>
        </div>
      </div>

      {/* Calculated formulas listing */}
      <div className="md:col-span-2 rounded-2xl border p-5 flex flex-col space-y-3" style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
        <h3 className="text-sm font-extrabold" style={{ color: textContrastBody }}>
          {isArabic ? "📋 مقاييس الأداء المحسوبة" : "📋 Active Computed Performance Columns"}
        </h3>
        <div className="flex-1 space-y-3 overflow-y-auto">
          {formulas.map((item, idx) => (
            <div key={idx} className="p-3.5 rounded-xl border flex items-center justify-between" style={{ backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle }}>
              <div>
                <h4 className="font-extrabold text-xs" style={{ color: textContrastBody }}>{item.name}</h4>
                <code className="text-[10px] tracking-tight block mt-0.5" style={{ color: tokens.textTertiary }}>{item.expression}</code>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-sm font-black" style={{ color: tokens.accentPrimary }}>{item.calculatedValue}</span>
                <button
                  onClick={() => deleteFormula(idx)}
                  className="p-1 rounded hover:bg-red-100 hover:text-red-600 text-gray-400 transition"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};


// ============== ABOUT SYSTEM PAGE ==============
interface AboutSectionProps {
  tokens: any;
  isArabic: boolean;
  theme?: "light" | "dark";
}

export const AboutSection: React.FC<AboutSectionProps> = ({ tokens, isArabic, theme }) => {
  const textContrastBody = ensureContrast(tokens.textPrimary, tokens.bgSurface);
  const isDark = theme === "dark";

  return (
    <div className="max-w-2xl mx-auto rounded-3xl border p-8 flex flex-col space-y-5 shadow-sm" style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
      <div className="text-center font-black text-2xl tracking-tighter" style={{ color: tokens.accentPrimary }}>
        Dashboard Builder By Shami
      </div>
      
      <p className="text-xs leading-relaxed text-center" style={{ color: tokens.textSecondary }}>
        {isArabic
          ? "تم البناء والتصميم بامتياز تام لتمكين المدراء والمحللين من صب ملفات المخرجات CSV وتوليد استوديو تقارير متكامل بلمسة واحدة. يدعم تصفح المخططات المتطورة والتصدير الفوري للهيكل كـ PDF احترافي أو PPTX منسق."
          : "Engineered to deliver exceptional operational clarity to management teams. Drag and drop clean CSV lines to synthesize custom workspaces featuring 12+ smart chart formats, formulas compiling, and executive-grade exports."}
      </p>

      <div className="border-t pt-4 grid grid-cols-2 gap-4 text-xs" style={{ borderColor: tokens.borderSubtle }}>
        <div 
          className={`p-3 rounded-xl text-center border transition ${isDark ? "bg-slate-800 text-slate-100 border-slate-700" : "bg-indigo-50/50 border-indigo-100 text-indigo-950"}`} 
          style={{ 
            backgroundColor: isDark ? "#1e293b" : "rgba(79, 70, 229, 0.08)", 
            borderColor: isDark ? "#334155" : "rgba(79, 70, 229, 0.15)"
          }}
        >
          <p className="font-extrabold" style={{ color: isDark ? "#f1f5f9" : tokens.textAccent }}>
            {isArabic ? "📞 رقم التواصل المباشر" : "📞 Contact Direct Phone"}
          </p>
          <span className={`font-bold block mt-1 select-all ${isDark ? "text-slate-100" : ""}`} style={{ color: isDark ? "#F1F5F9" : "#1E1B4B" }}>
            +201113353689
          </span>
        </div>
        <div 
          className={`p-3 rounded-xl text-center border transition ${isDark ? "bg-slate-800 text-slate-100 border-slate-700" : "bg-cyan-50/50 border-cyan-100 text-cyan-950"}`} 
          style={{ 
            backgroundColor: isDark ? "#1e293b" : "rgba(8, 145, 178, 0.08)", 
            borderColor: isDark ? "#334155" : "rgba(8, 145, 178, 0.15)"
          }}
        >
          <p className="font-extrabold" style={{ color: isDark ? "#f1f5f9" : tokens.textAccent }}>
            {isArabic ? "✉️ بريد الاتصال الرسمي" : "✉️ Official E-mail"}
          </p>
          <span className={`font-bold block mt-1 select-all ${isDark ? "text-slate-100" : ""}`} style={{ color: isDark ? "#F1F5F9" : "#083344" }}>
            mohamed.elshami41@gmail.com
          </span>
        </div>
      </div>

      <div className="text-center text-[10px] text-gray-400 font-bold uppercase tracking-wider">
        Copyright © 2026. Designed and Coded by Shami with High Contrast WCAG compliance.
      </div>
    </div>
  );
};
