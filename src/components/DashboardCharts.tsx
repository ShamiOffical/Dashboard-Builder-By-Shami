import React, { useState, useRef, useEffect } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Treemap,
  RadialBarChart,
  RadialBar,
} from "recharts";
import { Maximize2, Minimize2, Download, Info } from "lucide-react";
import html2canvas from "html2canvas";
import { motion, AnimatePresence } from "motion/react";
import { ChartConfig } from "../types";
import { ensureContrast } from "../theme";

interface ChartCardProps {
  config: ChartConfig;
  data: any[];
  theme: "light" | "dark";
  tokens: any;
  isArabic: boolean;
  onTrackAction: (name: string, type: string, action: string) => void;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  config,
  data,
  theme,
  tokens,
  isArabic,
  onTrackAction,
}) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Lazy loading scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.1 }
    );
    if (cardRef.current) {
      observer.observe(cardRef.current);
    }
    return () => observer.disconnect();
  }, []);

  const downloadPNG = async () => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: theme === "dark" ? "#161929" : "#FFFFFF",
        scale: 2,
        useCORS: true,
      });
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `${config.title_en.replace(/\s+/g, "_")}.png`;
      link.href = dataUrl;
      link.click();
      
      onTrackAction(
        `${config.title_en}.png`,
        "Image Asset",
        "DOWNLOADED"
      );
    } catch (e) {
      console.error("Failed to export chart image:", e instanceof Error ? e.message : String(e));
    }
  };

  const title = isArabic ? config.title_ar : config.title_en;
  const insight = isArabic ? config.insight_ar : config.insight_en;

  // Custom colors list matching tokens
  const palette = [
    tokens.chart1,
    tokens.chart2,
    tokens.chart3,
    tokens.chart4,
    tokens.chart5,
    tokens.chart6,
    tokens.chart7,
    tokens.chart8,
  ];

  // Tooltip theme bindings
  const tooltipContentStyle = {
    backgroundColor: tokens.bgNav,
    borderColor: tokens.borderSubtle,
    borderRadius: "10px",
    color: tokens.textInverse,
  };

  const renderChart = (height: number) => {
    const xKey = config.xAxisKey || config.xKey || "name";
    const yKeys = config.yKeys && config.yKeys.length 
      ? config.yKeys 
      : config.yAxisKey 
      ? [config.yAxisKey] 
      : ["value"];

    // Correctly parse formatted number strings like "$40,000,000" or "10M" to float numbers
    const cleanNum = (val: any): number => {
      if (val === null || val === undefined) return 0;
      if (typeof val === "number") return val;
      const str = String(val).trim().replace(/[$,\s]/g, "");
      if (/m$/i.test(str)) {
        return (parseFloat(str.replace(/m$/i, "")) || 0) * 1000000;
      }
      if (/k$/i.test(str)) {
        return (parseFloat(str.replace(/k$/i, "")) || 0) * 1000;
      }
      const parsed = parseFloat(str);
      return isNaN(parsed) ? 0 : parsed;
    };

    const sanitizedData = data.map(d => {
      const cleanRow = { ...d };
      yKeys.forEach(yk => {
        cleanRow[yk] = cleanNum(d[yk]);
      });
      if (cleanRow["value"] === undefined || isNaN(Number(cleanRow["value"]))) {
        cleanRow["value"] = 0;
      }
      return cleanRow;
    });

    // Check if the chart needs categorical data aggregation
    const shouldAggregate = [
      "groupedBar", "stackedBar", "line", "area", 
      "pie", "radar", "treemap", "funnel", "waterfall"
    ].includes(config.type);

    let chartData = [...sanitizedData];

    if (shouldAggregate && xKey) {
      const groups: { [key: string]: { [key: string]: number; count: number } } = {};
      
      sanitizedData.forEach(row => {
        const rawKey = row[xKey];
        // Ensure elegant string key representation for grouping
        const keyVal = rawKey !== undefined && rawKey !== null && String(rawKey).trim() !== ""
          ? String(rawKey).trim()
          : (isArabic ? "أخرى" : "Other");

        if (!groups[keyVal]) {
          groups[keyVal] = { count: 0 };
          yKeys.forEach(yk => { groups[keyVal][yk] = 0; });
        }
        groups[keyVal].count += 1;
        yKeys.forEach(yk => {
          groups[keyVal][yk] += cleanNum(row[yk]);
        });
      });

      // Transform groups back to array of objects
      let aggregatedList = Object.keys(groups).map(keyVal => {
        const item: any = { [xKey]: keyVal, count: groups[keyVal].count };
        yKeys.forEach(yk => {
          const sumVal = groups[keyVal][yk];
          // If the numerical sum of this metric is 0 (i.e. non-numeric column), fallback to row occurrence count
          item[yk] = sumVal === 0 ? groups[keyVal].count : sumVal;
        });
        
        // Populate standard value parameter
        const primaryYKey = yKeys[0];
        item.value = primaryYKey ? item[primaryYKey] : groups[keyVal].count;
        return item;
      });

      // Filter empty labels out
      aggregatedList = aggregatedList.filter(item => item[xKey] !== "undefined" && item[xKey] !== "null" && item[xKey] !== "");

      // Sort descending by value representation to get the largest topmost fields
      aggregatedList.sort((a, b) => b.value - a.value);

      // Capping categories to top 15 by aggregate value to preserve readability and eliminate any label dumps on XAxis
      chartData = aggregatedList.slice(0, 15);
    }

    switch (config.type) {
      case "groupedBar":
        return (
          <BarChart data={chartData} margin={{ top: 15, right: 10, left: 0, bottom: 25 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={tokens.borderSubtle} opacity={0.3} vertical={false} />
            <XAxis 
              dataKey={xKey} 
              stroke={tokens.textSecondary} 
              fontSize={10} 
              tickLine={false}
              tick={{ fill: tokens.textSecondary, fontWeight: "medium" }}
            />
            <YAxis stroke={tokens.textSecondary} fontSize={10} tickLine={false} />
            <Tooltip contentStyle={tooltipContentStyle} />
            <Legend wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
            {yKeys.map((key, index) => (
              <Bar
                key={`${key}_${index}`}
                dataKey={key}
                fill={palette[index % palette.length]}
                radius={[4, 4, 0, 0]}
                barSize={32}
              />
            ))}
          </BarChart>
        );

      case "stackedBar":
        return (
          <BarChart data={chartData} margin={{ top: 15, right: 10, left: 0, bottom: 25 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={tokens.borderSubtle} opacity={0.3} vertical={false} />
            <XAxis 
              dataKey={xKey} 
              stroke={tokens.textSecondary} 
              fontSize={10} 
              tickLine={false}
              tick={{ fill: tokens.textSecondary, fontWeight: "medium" }}
            />
            <YAxis stroke={tokens.textSecondary} fontSize={10} tickLine={false} />
            <Tooltip contentStyle={tooltipContentStyle} />
            <Legend wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
            {yKeys.map((key, index) => (
              <Bar
                key={`${key}_${index}`}
                dataKey={key}
                stackId="a"
                fill={palette[index % palette.length]}
                radius={index === yKeys.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                barSize={32}
              />
            ))}
          </BarChart>
        );

      case "line":
        return (
          <LineChart data={chartData} margin={{ top: 15, right: 15, left: 0, bottom: 25 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={tokens.borderSubtle} opacity={0.3} />
            <XAxis 
              dataKey={xKey} 
              stroke={tokens.textSecondary} 
              fontSize={10} 
              tickLine={false}
              tick={{ fill: tokens.textSecondary, fontWeight: "medium" }}
            />
            <YAxis stroke={tokens.textSecondary} fontSize={10} tickLine={false} />
            <Tooltip contentStyle={tooltipContentStyle} />
            <Legend wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
            {yKeys.map((key, index) => (
              <Line
                key={`${key}_${index}`}
                type="monotone"
                dataKey={key}
                stroke={palette[index % palette.length]}
                strokeWidth={2.5}
                dot={{ r: 4, strokeWidth: 1.5 }}
                activeDot={{ r: 6 }}
              />
            ))}
          </LineChart>
        );

      case "area":
        return (
          <AreaChart data={chartData} margin={{ top: 15, right: 15, left: 0, bottom: 25 }}>
            <defs>
              {yKeys.map((key, index) => (
                <linearGradient key={`${key}_${index}`} id={`grade_${key}_${index}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={palette[index % palette.length]} stopOpacity={0.4} />
                  <stop offset="95%" stopColor={palette[index % palette.length]} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={tokens.borderSubtle} opacity={0.3} />
            <XAxis 
              dataKey={xKey} 
              stroke={tokens.textSecondary} 
              fontSize={10} 
              tickLine={false}
              tick={{ fill: tokens.textSecondary, fontWeight: "medium" }}
            />
            <YAxis stroke={tokens.textSecondary} fontSize={10} tickLine={false} />
            <Tooltip contentStyle={tooltipContentStyle} />
            <Legend wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
            {yKeys.map((key, index) => (
              <Area
                key={`${key}_${index}`}
                type="monotone"
                dataKey={key}
                stroke={palette[index % palette.length]}
                strokeWidth={2.5}
                fillOpacity={1}
                fill={`url(#grade_${key}_${index})`}
              />
            ))}
          </AreaChart>
        );

      case "pie":
        const pieData = chartData.slice(0, 8).map((d) => {
          return {
            name: String(d[xKey] || ""),
            value: Number(d.value || 0),
          };
        });
        return (
          <PieChart>
            <Tooltip contentStyle={tooltipContentStyle} />
            <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
            <Pie
              data={pieData}
              cx="50%"
              cy="45%"
              innerRadius={height * 0.22}
              outerRadius={height * 0.35}
              paddingAngle={3}
              dataKey="value"
            >
              {pieData.map((_entry, index) => (
                <Cell key={`cell-${index}`} fill={palette[index % palette.length]} />
              ))}
            </Pie>
          </PieChart>
        );

      case "radar":
        const radarData = chartData.slice(0, 8);
        return (
          <RadarChart cx="50%" cy="45%" outerRadius="65%" data={radarData}>
            <PolarGrid stroke={tokens.borderSubtle} />
            <PolarAngleAxis dataKey={xKey} stroke={tokens.textSecondary} fontSize={9} />
            <PolarRadiusAxis angle={30} domain={[0, "auto"]} stroke={tokens.textSecondary} fontSize={8} />
            {yKeys.map((key, index) => (
              <Radar
                key={`${key}_${index}`}
                name={key}
                dataKey={key}
                stroke={palette[index % palette.length]}
                fill={palette[index % palette.length]}
                fillOpacity={0.2}
              />
            ))}
            <Tooltip contentStyle={tooltipContentStyle} />
            <Legend wrapperStyle={{ fontSize: 9, paddingTop: 10 }} />
          </RadarChart>
        );

      case "scatter":
        const scatterData = sanitizedData.slice(0, 40).map((d) => {
          const rx = Number(d[xKey] || 0);
          const ry = Number(d[yKeys[0]] || 0);
          return {
            x: isNaN(rx) ? 0 : rx,
            y: isNaN(ry) ? 0 : ry,
            name: String(d[config.xKey || config.xAxisKey] || ""),
          };
        });
        return (
          <ScatterChart margin={{ top: 15, right: 15, left: 0, bottom: 15 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={tokens.borderSubtle} opacity={0.3} />
            <XAxis type="number" dataKey="x" name={xKey} stroke={tokens.textSecondary} fontSize={10} />
            <YAxis type="number" dataKey="y" name={yKeys[0]} stroke={tokens.textSecondary} fontSize={10} />
            <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={tooltipContentStyle} />
            <Legend wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
            <Scatter name="Scatter Plot Points" data={scatterData} fill={tokens.accentPrimary} />
          </ScatterChart>
        );

      case "treemap":
        const treeData = chartData.slice(0, 10).map((d) => {
          return {
            name: String(d[xKey] || ""),
            size: Number(d.value || 0),
          };
        }).filter(d => d.size > 0);
        return (
          <ResponsiveContainer width="100%" height="100%">
            <Treemap
              data={treeData}
              dataKey="size"
              aspectRatio={4 / 3}
              stroke={tokens.bgSurface}
              fill={tokens.accentPrimary}
            >
              <Tooltip contentStyle={tooltipContentStyle} />
            </Treemap>
          </ResponsiveContainer>
        );

      case "funnel":
        // Sorting distribution metrics to build a beautiful step-by-step ratio pipeline funnel
        const funnelData = chartData.slice(0, 5).map((d) => {
          return {
            stage: String(d[xKey] || ""),
            value: Number(d.value || 0),
          };
        }).sort((a, b) => b.value - a.value);

        const maxValue = funnelData[0]?.value || 1;

        return (
          <div className="flex flex-col justify-center h-full space-y-3.5 px-4 py-3 select-none">
            {funnelData.map((item, idx) => {
              const pct = maxValue > 0 ? Math.round((item.value / maxValue) * 100) : 0;
              return (
                <div key={idx} className="flex items-center space-x-3">
                  <div className="w-1/4 text-[11px] font-bold truncate text-left" style={{ color: tokens.textSecondary }}>
                    {item.stage}
                  </div>
                  <div className="flex-1 bg-gray-100 dark:bg-slate-800/60 rounded-full h-8 overflow-hidden relative border border-slate-200 dark:border-slate-800/80 shadow-xs">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, delay: idx * 0.1 }}
                      className="h-full flex items-center pl-3.5 rounded-full"
                      style={{
                        background: `linear-gradient(90deg, ${tokens.accentPrimary} 0%, ${tokens.accentSecondary} 100%)`,
                      }}
                    >
                      <span className="text-[10px] font-black text-white z-10 drop-shadow-sm whitespace-nowrap">
                        {item.value.toLocaleString()} ({pct}%)
                      </span>
                    </motion.div>
                  </div>
                </div>
              );
            })}
          </div>
        );

      case "heatmap":
        // Expert dynamic 2D Cross-Tabulation visualizer (e.g., Release Year x Rating)
        const categoryYKey = yKeys[0] || "";
        const numericMetricYKey = yKeys[1] || "";

        // Find top 6 keys for Rows (X-axis, e.g., Release Year)
        const xFreqs: { [key: string]: number } = {};
        sanitizedData.forEach(d => {
          const xVal = String(d[xKey] ?? "").trim();
          if (xVal) xFreqs[xVal] = (xFreqs[xVal] || 0) + 1;
        });
        const topXRows = Object.keys(xFreqs).sort((a, b) => xFreqs[b] - xFreqs[a]).slice(0, 5);

        // Find top 4 keys for Columns (Y-axis, e.g., Rating)
        const yFreqs: { [key: string]: number } = {};
        if (categoryYKey) {
          sanitizedData.forEach(d => {
            const yVal = String(d[categoryYKey] ?? "").trim();
            if (yVal) yFreqs[yVal] = (yFreqs[yVal] || 0) + 1;
          });
        }
        const topYCols = Object.keys(yFreqs).sort((a, b) => yFreqs[b] - yFreqs[a]).slice(0, 4);

        if (topYCols.length === 0) {
          // If no categorical column detected, fallback to hardcoded keys
          topYCols.push(...yKeys.slice(0, 4));
        }

        // Calculate crosstab cell values
        const matrixObj: { [key: string]: { [key: string]: number } } = {};
        topXRows.forEach(r => {
          matrixObj[r] = {};
          topYCols.forEach(c => {
            matrixObj[r][c] = 0;
          });
        });

        sanitizedData.forEach(d => {
          const rVal = String(d[xKey] ?? "").trim();
          const cVal = categoryYKey ? String(d[categoryYKey] ?? "").trim() : "";
          
          if (topXRows.includes(rVal)) {
            if (categoryYKey) {
              if (topYCols.includes(cVal)) {
                // If there's an associated numeric metric like profit or budget, aggregate it, else count count occurrences
                const metricVal = numericMetricYKey ? cleanNum(d[numericMetricYKey]) : 1;
                matrixObj[rVal][cVal] += metricVal > 0 ? metricVal : 1;
              }
            } else {
              topYCols.forEach(m => {
                matrixObj[rVal][m] += cleanNum(d[m]);
              });
            }
          }
        });

        // Isolate max cellular value for opacity color scaling
        let maxCellValue = 1;
        topXRows.forEach(r => {
          topYCols.forEach(c => {
            if (matrixObj[r][c] > maxCellValue) maxCellValue = matrixObj[r][c];
          });
        });

        const gridColsClassWidth = 1 + topYCols.length;

        return (
          <div className="flex flex-col justify-center h-full px-2 py-0.5 select-none w-full">
            <div 
              className="grid gap-2" 
              style={{ gridTemplateColumns: `repeat(${gridColsClassWidth}, minmax(0, 1fr))` }}
            >
              {/* Header Corner designation */}
              <div className="text-[9px] uppercase font-black tracking-widest truncate self-center text-left pl-1" style={{ color: tokens.textTertiary }}>
                {xKey}
              </div>
              {/* Header metrics/categories listing */}
              {topYCols.map((colName) => (
                <div key={colName} className="text-[9px] uppercase font-black tracking-widest text-center truncate px-1 self-center" style={{ color: tokens.textTertiary }}>
                  {colName}
                </div>
              ))}

              {/* Rows generation */}
              {topXRows.map((rowVal) => (
                <React.Fragment key={rowVal}>
                  {/* Row Axis Label */}
                  <div className="text-[10px] font-black truncate self-center py-1.5 pr-1 border-r border-dashed" style={{ color: tokens.textSecondary, borderColor: tokens.borderSubtle }}>
                    {rowVal}
                  </div>
                  {/* Correlation cells */}
                  {topYCols.map((colName) => {
                    const cellVal = matrixObj[rowVal][colName] || 0;
                    const opacityScale = maxCellValue > 0 ? Math.min(1, Math.max(0.12, cellVal / maxCellValue)) : 0.12;
                    return (
                      <div
                        key={colName}
                        className="rounded-lg flex flex-col items-center justify-center text-[10px] font-mono font-black h-10 transition-all duration-300 hover:scale-[1.06] hover:shadow-md cursor-help border border-slate-200/50 dark:border-slate-800/50"
                        style={{
                          backgroundColor: tokens.accentPrimary,
                          color: "#FFFFFF",
                          opacity: opacityScale,
                        }}
                        title={`${rowVal} ✕ ${colName}: ${cellVal.toLocaleString()}`}
                      >
                        <span className="leading-none drop-shadow-xs">{cellVal > 1000 ? `${(cellVal / 1000).toFixed(1)}k` : cellVal}</span>
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        );

      case "waterfall":
        const rawWater = chartData.slice(0, 6).map((d, i) => {
          return {
            name: String(d[xKey] || ""),
            change: Number(d.value || 0) * (i % 2 === 0 ? 1 : -0.3),
          };
        });

        let runningSum = 0;
        const waterData = rawWater.map((d) => {
          const start = runningSum;
          runningSum += d.change;
          return {
            name: d.name,
            start: start,
            end: runningSum,
            displayVal: Math.round(d.change),
          };
        });

        return (
          <BarChart data={waterData} margin={{ top: 15, right: 10, left: 0, bottom: 25 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={tokens.borderSubtle} opacity={0.3} vertical={false} />
            <XAxis dataKey="name" stroke={tokens.textSecondary} fontSize={10} tickLine={false} />
            <YAxis stroke={tokens.textSecondary} fontSize={10} tickLine={false} />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const payloadData = payload[0].payload;
                  return (
                    <div className="p-2.5 text-xs rounded-xl shadow-xl border border-slate-700/50" style={{ backgroundColor: tokens.bgNav, color: tokens.textInverse }}>
                      <p className="font-bold pb-1">{payloadData.name}</p>
                      <p className="text-[11px] font-medium text-emerald-400">{isArabic ? "صافي التغيير" : "Net Change"}: {payloadData.displayVal.toLocaleString()}</p>
                      <p className="text-[11px] font-medium text-indigo-400">{isArabic ? "المجموع الجاري" : "Running Sum"}: {Math.round(payloadData.end).toLocaleString()}</p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar dataKey="start" stackId="a" fill="transparent" />
            <Bar dataKey="displayVal" stackId="a">
              {waterData.map((entry, index) => {
                const color = entry.displayVal >= 0 ? "#0D9488" : "#EF4444";
                return <Cell key={`cell-${index}`} fill={color} />;
              })}
            </Bar>
          </BarChart>
        );

      case "gauge":
        const currentSum = sanitizedData.reduce((sum, d) => {
          const rVal = cleanNum(d[yKeys[0]] ?? 0);
          return sum + rVal;
        }, 0);
        const average = sanitizedData.length ? currentSum / sanitizedData.length : 0;
        
        let rawGaugeVal = 0;
        if (yKeys[0] && currentSum > 0) {
          if (average <= 1 && average > 0) {
            rawGaugeVal = Math.round(average * 100);
          } else {
            const maxVal = Math.max(...sanitizedData.map(d => cleanNum(d[yKeys[0]] || 0)), 1);
            rawGaugeVal = Math.round((average / maxVal) * 100);
          }
        } else {
          rawGaugeVal = Math.round((sanitizedData.length / (data.length || 1)) * 100);
        }
        const gaugeVal = Math.min(100, Math.max(0, isNaN(rawGaugeVal) ? 0 : rawGaugeVal));

        // SVG parameters for 100% responsive, beautiful, overlap-free dial visualizer
        const radialRadius = 55;
        const strokeWidthGauge = 14;
        const strokeCircumference = 2 * Math.PI * radialRadius;
        const strokeDashOffsetGauge = strokeCircumference - (gaugeVal / 100) * (strokeCircumference * 0.5);
        
        const dialProgressColor = gaugeVal > 75 ? "#0D9488" : gaugeVal > 40 ? "#EAB308" : "#EF4444";

        return (
          <div className="flex flex-col items-center justify-center h-full py-4 select-none">
            <div className="relative w-44 h-24 flex items-center justify-center">
              <svg className="absolute inset-0 w-full h-full transform -rotate-180" viewBox="0 0 140 80">
                {/* Background track circle */}
                <circle
                  cx="70"
                  cy="70"
                  r={radialRadius}
                  fill="none"
                  stroke={theme === "dark" ? "#1E293B" : "#F1F5F9"}
                  strokeWidth={strokeWidthGauge}
                  strokeDasharray={`${strokeCircumference * 0.5} ${strokeCircumference * 0.5}`}
                  strokeLinecap="round"
                />
                {/* Progress arc */}
                <circle
                  cx="70"
                  cy="70"
                  r={radialRadius}
                  fill="none"
                  stroke={dialProgressColor}
                  strokeWidth={strokeWidthGauge}
                  strokeDasharray={`${strokeCircumference * 0.5} ${strokeCircumference * 0.5}`}
                  strokeDashoffset={strokeDashOffsetGauge}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              {/* Inner content display text layout */}
              <div className="absolute bottom-1.5 text-center">
                <span className="text-3xl font-black font-mono tracking-tight" style={{ color: tokens.textPrimary }}>
                  {gaugeVal}%
                </span>
                <p className="text-[10px] uppercase tracking-widest font-extrabold mt-0.5" style={{ color: tokens.textTertiary }}>
                  {isArabic ? "معدل الإنجاز" : "Target Progress"}
                </p>
              </div>
            </div>
            {/* Design legend */}
            <div className="flex space-x-3 mt-1.5 justify-center text-[9px] font-black uppercase tracking-wider" style={{ color: tokens.textSecondary }}>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-teal-600"></span>{isArabic ? "ممتاز" : "Target"}</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span>{isArabic ? "متوسط" : "Warning"}</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>{isArabic ? "حرج" : "Critical"}</span>
            </div>
          </div>
        );

      default:
        return (
          <div className="flex items-center justify-center h-full text-xs" style={{ color: tokens.textTertiary }}>
            Rendering chart preview...
          </div>
        );
    }
  };

  const textContrastOnCard = ensureContrast(tokens.textPrimary, tokens.bgSurface);
  const secondaryContrastText = ensureContrast(tokens.textSecondary, tokens.bgSurface);
  const accentContrastText = ensureContrast(tokens.accentPrimary, tokens.bgSurface);

  return (
    <>
      <motion.div
        ref={cardRef}
        className="dashboard-chart flex flex-col justify-between rounded-xl border p-4 shadow-sm w-full h-[400px] transition-all duration-500 overflow-hidden"
        style={{
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
          transform: isVisible ? "none" : "translateY(24px)",
          opacity: isVisible ? 1 : 0,
        }}
        data-title={title}
        data-insight={insight}
      >
        {/* Header toolbar */}
        <div className="flex items-center justify-between border-b pb-2-mb-2" style={{ borderColor: tokens.borderSubtle }}>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tokens.accentPrimary }} />
            <h4 className="text-sm font-bold truncate max-w-[200px]" style={{ color: textContrastOnCard }}>
              {title}
            </h4>
          </div>
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setIsMaximized(true)}
              className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition text-gray-500"
              title="Expand Chart"
            >
              <Maximize2 size={14} />
            </button>
            <button
              onClick={downloadPNG}
              className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition text-gray-500"
              title="Download PNG"
            >
              <Download size={14} />
            </button>
          </div>
        </div>

        {/* Chart Canvas */}
        <div className="flex-1 w-full my-3" style={{ height: "260px", minHeight: "260px" }}>
          <ResponsiveContainer width="100%" height="100%">
            {renderChart(280)}
          </ResponsiveContainer>
        </div>

        {/* Footer Insight */}
        {insight && (
          <div className="flex items-start space-x-2 pt-2 border-t mt-auto text-xs italic" style={{ borderColor: tokens.borderSubtle, color: accentContrastText }}>
            <Info size={14} className="flex-shrink-0 mt-0.5" />
            <span>{insight}</span>
          </div>
        )}
      </motion.div>

      {/* Maximized Zoom Modal */}
      <AnimatePresence>
        {isMaximized && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-55 flex items-center justify-center p-4 md:p-8"
          >
            <motion.div
              initial={{ scale: 0.9, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 15 }}
              className="w-full max-w-5xl rounded-2xl p-6 shadow-2xl flex flex-col h-[650px] relative"
              style={{ backgroundColor: tokens.bgSurface, border: `1px solid ${tokens.borderSubtle}` }}
            >
              {/* Close Button */}
              <button
                onClick={() => setIsMaximized(false)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition"
              >
                <Minimize2 size={20} />
              </button>

              <div className="flex items-center space-x-2 pb-3 border-b mb-4" style={{ borderColor: tokens.borderSubtle }}>
                <span className="w-3.5 h-3.5 rounded-full animate-pulse" style={{ backgroundColor: tokens.accentPrimary }} />
                <h3 className="text-xl font-bold" style={{ color: textContrastOnCard }}>
                  {title}
                </h3>
              </div>

              <div className="flex-1 w-full my-4" style={{ height: "420px", minHeight: "420px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  {renderChart(450)}
                </ResponsiveContainer>
              </div>

              {insight && (
                <div className="flex items-start space-x-2 pt-3 border-t text-sm italic" style={{ borderColor: tokens.borderSubtle, color: accentContrastText }}>
                  <Info size={18} className="flex-shrink-0 mt-0.5" />
                  <span>{insight}</span>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
