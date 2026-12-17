import React, { useState, useEffect, useMemo, useRef } from 'react';
import Chart from 'chart.js/auto';
import { useData } from '../../context/DataContext';
import { useTheme } from '../../context/ThemeContext';
import {
  formatCOP,
  formatTimeOnly,
  isMaterialCriticalStock,
} from '../../utils/formatters';

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const DAYS_MAP = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const WEEKDAY_LABELS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

function clampDayToMonth(yearStr, monthStr, dayStr) {
  const y = parseInt(yearStr, 10) || new Date().getFullYear();
  const m = parseInt(monthStr, 10) || 1;
  const d = parseInt(dayStr, 10) || 1;
  const maxDay = new Date(y, m, 0).getDate();
  return String(Math.min(Math.max(1, d), maxDay)).padStart(2, '0');
}

export default function DashboardView() {
  const { rawMaterials, formulas, salesHistory, expenses, lowStockItems, globalSearch } = useData();
  const { isDark } = useTheme();

  // Live Clock
  const [liveClock, setLiveClock] = useState(() =>
    new Date().toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setLiveClock(
        new Date().toLocaleTimeString('es-CO', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Calendar Controls State
  const initialNow = useMemo(() => new Date(), []);
  const initialYear = initialNow.getFullYear();
  const initialMonth = String(initialNow.getMonth() + 1).padStart(2, '0');
  const initialDateStr = initialNow.toISOString().split('T')[0];

  const [activePreset, setActivePreset] = useState('today');
  const [selectedDate, setSelectedDate] = useState(initialDateStr);
  const [selectedMonth, setSelectedMonth] = useState(`${initialYear}-${initialMonth}`);
  const [selectedYear, setSelectedYear] = useState(String(initialYear));

  // Dynamic Fiscal Years from salesHistory + surrounding years
  const availableYears = useMemo(() => {
    const curYr = new Date().getFullYear();
    const set = new Set([curYr, curYr - 1, curYr + 1]);
    salesHistory.forEach((s) => {
      if (s.timestamp) {
        const yr = new Date(s.timestamp).getFullYear();
        if (!Number.isNaN(yr)) set.add(yr);
      }
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [salesHistory]);

  const handleDateChange = (val) => {
    setSelectedDate(val);
    setActivePreset(null);
    if (val) {
      const [yr, mn] = val.split('-');
      setSelectedMonth(`${yr}-${mn}`);
      setSelectedYear(yr);
    }
  };

  const handleMonthChange = (val) => {
    setSelectedMonth(val);
    setActivePreset(null);
    if (val) {
      const [yr, mn] = val.split('-');
      setSelectedYear(yr);
      const rawDay = selectedDate ? selectedDate.split('-')[2] : '01';
      const safeDay = clampDayToMonth(yr, mn, rawDay);
      setSelectedDate(`${yr}-${mn}-${safeDay}`);
    }
  };

  const handleYearChange = (yr) => {
    setSelectedYear(yr);
    setActivePreset(null);
    const mn = selectedMonth ? selectedMonth.split('-')[1] : initialMonth;
    const rawDay = selectedDate ? selectedDate.split('-')[2] : '01';
    const safeDay = clampDayToMonth(yr, mn, rawDay);
    setSelectedMonth(`${yr}-${mn}`);
    setSelectedDate(`${yr}-${mn}-${safeDay}`);
  };

  const handlePresetClick = (preset) => {
    setActivePreset(preset);
    const n = new Date();
    const cYr = String(n.getFullYear());
    const cMn = String(n.getMonth() + 1).padStart(2, '0');
    const tStr = n.toISOString().split('T')[0];

    if (preset === 'today' || preset === '15days') {
      setSelectedDate(tStr);
      setSelectedMonth(`${cYr}-${cMn}`);
      setSelectedYear(cYr);
    } else if (preset === 'month' || preset === 'year') {
      setSelectedMonth(`${cYr}-${cMn}`);
      setSelectedYear(cYr);
    }
  };

  // Top KPI & Secondary Inventory Calculations
  const todayStr = new Date().toISOString().split('T')[0];
  const {
    esenciasStock,
    basesStock,
    frascosStock,
    totalCapital,
    salesTotalToday,
    profitToday,
    bottlesToday,
  } = useMemo(() => {
    const esencias = rawMaterials
      .filter((r) => r.type === 'esencia')
      .reduce((acc, curr) => acc + (curr.stock || 0), 0);
    const bases = rawMaterials
      .filter((r) => r.type === 'alcohol' || r.type === 'agua')
      .reduce((acc, curr) => acc + (curr.stock || 0), 0);
    const frascos = rawMaterials
      .filter((r) => r.type === 'frasco' || r.type === 'tapa')
      .reduce((acc, curr) => acc + (curr.stock || 0), 0);
    const capital = rawMaterials.reduce(
      (acc, curr) => acc + (curr.stock || 0) * (curr.cost || 0),
      0
    );

    const salesTodayArr = salesHistory.filter(
      (s) => s.timestamp && s.timestamp.startsWith(todayStr)
    );
    const totalToday = salesTodayArr.reduce((acc, s) => acc + (s.total || 0), 0);
    const pToday = salesTodayArr.reduce((acc, s) => {
      const cost = s.ticketInfo
        ? s.ticketInfo.reduce((a, b) => a + (b.cost || 0), 0)
        : 0;
      return acc + ((s.total || 0) - cost);
    }, 0);
    const bToday = salesTodayArr.reduce(
      (acc, s) => acc + (s.ticketInfo ? s.ticketInfo.length : 0),
      0
    );

    return {
      esenciasStock: esencias,
      basesStock: bases,
      frascosStock: frascos,
      totalCapital: capital,
      salesTotalToday: totalToday,
      profitToday: pToday,
      bottlesToday: bToday,
    };
  }, [rawMaterials, salesHistory, todayStr]);

  // Analytics Hub Calculations
  const analytics = useMemo(() => {
    const [selYr, selMn] = (selectedMonth || `${initialYear}-${initialMonth}`).split('-');
    const selectedDateObj = new Date(`${selectedDate || todayStr}T12:00:00`);
    const selectedDayName = DAYS_MAP[selectedDateObj.getDay()] || '--';
    const monthNameStr = MONTH_NAMES[(parseInt(selMn, 10) || 1) - 1] || '';

    // 1. Selected Day
    const salesDayArr = salesHistory.filter(
      (s) => s.timestamp && s.timestamp.startsWith(selectedDate)
    );
    const totalDay = salesDayArr.reduce((acc, s) => acc + (s.total || 0), 0);
    const bottlesDay = salesDayArr.reduce(
      (acc, s) => acc + (s.ticketInfo ? s.ticketInfo.length : 0),
      0
    );

    // 2. Last 15 Days from selectedDate
    const fifteenDaysAgo = new Date(selectedDateObj.getTime() - 15 * 24 * 60 * 60 * 1000);
    const dayEnd = new Date(selectedDateObj.getTime() + 24 * 60 * 60 * 1000);
    const sales15DaysArr = salesHistory.filter((s) => {
      if (!s.timestamp) return false;
      const d = new Date(s.timestamp);
      return d >= fifteenDaysAgo && d <= dayEnd;
    });
    const total15Days = sales15DaysArr.reduce((acc, s) => acc + (s.total || 0), 0);
    const profit15Days = sales15DaysArr.reduce((acc, s) => {
      const cost = s.ticketInfo
        ? s.ticketInfo.reduce((a, b) => a + (b.cost || 0), 0)
        : 0;
      return acc + ((s.total || 0) - cost);
    }, 0);

    // 3. Selected Month
    const salesMonthArr = salesHistory.filter(
      (s) => s.timestamp && s.timestamp.startsWith(selectedMonth)
    );
    const totalMonth = salesMonthArr.reduce((acc, s) => acc + (s.total || 0), 0);
    const profitMonth = salesMonthArr.reduce((acc, s) => {
      const cost = s.ticketInfo
        ? s.ticketInfo.reduce((a, b) => a + (b.cost || 0), 0)
        : 0;
      return acc + ((s.total || 0) - cost);
    }, 0);

    // 4. Selected Fiscal Year
    const salesYearArr = salesHistory.filter(
      (s) => s.timestamp && s.timestamp.startsWith(String(selectedYear))
    );
    const totalYear = salesYearArr.reduce((acc, s) => acc + (s.total || 0), 0);
    const countYear = salesYearArr.length;

    // 5. Day of Week Chart Data (Mon..Sun for selected month)
    const daysData = [0, 0, 0, 0, 0, 0, 0];
    salesMonthArr.forEach((s) => {
      if (!s.timestamp) return;
      const d = new Date(s.timestamp);
      const dayIdx = d.getDay();
      const customIdx = dayIdx === 0 ? 6 : dayIdx - 1;
      daysData[customIdx] += s.total || 0;
    });
    let peakVal = -1;
    let peakDayIndex = 0;
    daysData.forEach((val, idx) => {
      if (val > peakVal) {
        peakVal = val;
        peakDayIndex = idx;
      }
    });

    // 6. Monthly Chart Data (Jan..Dec for selected year)
    const monthsData = new Array(12).fill(0);
    salesYearArr.forEach((s) => {
      if (!s.timestamp) return;
      const d = new Date(s.timestamp);
      monthsData[d.getMonth()] += s.total || 0;
    });
    let maxMonthVal = -1;
    let maxMonthIdx = 0;
    monthsData.forEach((v, i) => {
      if (v > maxMonthVal) {
        maxMonthVal = v;
        maxMonthIdx = i;
      }
    });

    // 7. BI: Olfactory Lines, Top Fragrance, Profit Margin
    let damaSum = 0;
    let cabSum = 0;
    let uniSum = 0;
    let totalCostMonth = 0;
    const formulaSalesMap = {};

    salesMonthArr.forEach((s) => {
      if (s.ticketInfo) {
        s.ticketInfo.forEach((item) => {
          totalCostMonth += item.cost || 0;
          const fname = item.desc || 'Fragancia ScentCore';
          if (!formulaSalesMap[fname]) {
            formulaSalesMap[fname] = { count: 0, revenue: 0 };
          }
          formulaSalesMap[fname].count += 1;
          formulaSalesMap[fname].revenue += item.price || 0;

          const matchedFormula = formulas.find(
            (f) =>
              f.fbId === item.formulaId ||
              (f.name || '').toLowerCase() === fname.toLowerCase() ||
              fname.toLowerCase().startsWith((f.name || '__').toLowerCase() + ' (')
          );
          const gender = item.gender || (matchedFormula ? matchedFormula.gender : 'Unisex');

          if (gender === 'Dama') damaSum += item.price || 0;
          else if (gender === 'Caballero') cabSum += item.price || 0;
          else uniSum += item.price || 0;
        });
      }
    });

    const totalCategorySum = damaSum + cabSum + uniSum || 1;
    const damaPct = Math.round((damaSum / totalCategorySum) * 100);
    const cabPct = Math.round((cabSum / totalCategorySum) * 100);
    const uniPct = Math.round((uniSum / totalCategorySum) * 100);

    let topName = '--';
    let topCount = 0;
    let topRevenue = 0;
    Object.keys(formulaSalesMap).forEach((fname) => {
      if (formulaSalesMap[fname].revenue > topRevenue) {
        topName = fname;
        topCount = formulaSalesMap[fname].count;
        topRevenue = formulaSalesMap[fname].revenue;
      }
    });

    const expensesMonthArr = expenses.filter(
      (ex) => ex.timestamp && ex.timestamp.startsWith(selectedMonth)
    );
    const expensesMonth = expensesMonthArr.reduce((acc, ex) => acc + Number(ex.amount || 0), 0);
    const netAfterExpensesMonth = profitMonth - expensesMonth;

    const marginPct =
      totalMonth > 0
        ? Math.round(((totalMonth - totalCostMonth) / totalMonth) * 100)
        : 0;

    return {
      selYr,
      monthNameStr,
      selectedDayName,
      totalDay,
      bottlesDay,
      total15Days,
      profit15Days,
      totalMonth,
      profitMonth,
      expensesMonth,
      netAfterExpensesMonth,
      totalYear,
      countYear,
      daysData,
      peakVal: Math.max(0, peakVal),
      peakDayLabel: WEEKDAY_LABELS[peakDayIndex],
      monthsData,
      bestMonthLabel: MONTH_NAMES[maxMonthIdx],
      damaSum,
      cabSum,
      uniSum,
      damaPct,
      cabPct,
      uniPct,
      topName,
      topCount,
      topRevenue,
      totalCostMonth,
      marginPct,
    };
  }, [
    salesHistory,
    formulas,
    expenses,
    selectedDate,
    selectedMonth,
    selectedYear,
    initialYear,
    initialMonth,
    todayStr,
  ]);

  // Chart.js Instances
  const dayChartCanvasRef = useRef(null);
  const yearChartCanvasRef = useRef(null);
  const dayChartInstanceRef = useRef(null);
  const yearChartInstanceRef = useRef(null);

  useEffect(() => {
    const ctx = dayChartCanvasRef.current;
    if (!ctx) return;

    if (dayChartInstanceRef.current) {
      dayChartInstanceRef.current.destroy();
    }

    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : '#e5e7eb';
    const tickColor = isDark ? '#a1a7b3' : '#525866';

    dayChartInstanceRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: WEEKDAY_LABELS,
        datasets: [
          {
            label: `Ventas en ${analytics.monthNameStr} ($ COP)`,
            data: analytics.daysData,
            backgroundColor: [
              '#0066ff',
              '#0033a0',
              '#0066ff',
              '#0033a0',
              '#0066ff',
              isDark ? '#ffffff' : '#0a0a0a',
              '#0033a0',
            ],
            borderWidth: 0,
            borderRadius: 6,
            barPercentage: 0.55,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => ` Total: ${formatCOP(context.raw)}`,
            },
          },
        },
        scales: {
          y: {
            grid: { color: gridColor },
            border: { display: false },
            ticks: {
              color: tickColor,
              callback: (val) => `$${val / 1000}k`,
            },
          },
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: tickColor },
          },
        },
      },
    });

    return () => {
      if (dayChartInstanceRef.current) {
        dayChartInstanceRef.current.destroy();
        dayChartInstanceRef.current = null;
      }
    };
  }, [analytics.daysData, analytics.monthNameStr, isDark]);

  useEffect(() => {
    const ctx = yearChartCanvasRef.current;
    if (!ctx) return;

    if (yearChartInstanceRef.current) {
      yearChartInstanceRef.current.destroy();
    }

    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : '#e5e7eb';
    const tickColor = isDark ? '#a1a7b3' : '#525866';

    yearChartInstanceRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
        datasets: [
          {
            label: `Ventas ${selectedYear} ($ COP)`,
            data: analytics.monthsData,
            borderColor: '#0066ff',
            backgroundColor: isDark ? 'rgba(0, 102, 255, 0.2)' : 'rgba(0, 102, 255, 0.1)',
            borderWidth: 3,
            fill: true,
            tension: 0.38,
            pointBackgroundColor: isDark ? '#ffffff' : '#0a0a0a',
            pointBorderColor: '#0066ff',
            pointBorderWidth: 2,
            pointRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => ` Ventas: ${formatCOP(context.raw)}`,
            },
          },
        },
        scales: {
          y: {
            grid: { color: gridColor },
            border: { display: false },
            ticks: {
              color: tickColor,
              callback: (val) => `$${val / 1000}k`,
            },
          },
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: tickColor },
          },
        },
      },
    });

    return () => {
      if (yearChartInstanceRef.current) {
        yearChartInstanceRef.current.destroy();
        yearChartInstanceRef.current = null;
      }
    };
  }, [analytics.monthsData, selectedYear, isDark]);

  // Recent 5 sales filtered by globalSearch
  const recentSales = useMemo(() => {
    const latest5 = salesHistory.slice(0, 5);
    const q = globalSearch.toLowerCase().trim();
    if (!q) return latest5;
    return latest5.filter((s) => {
      const timeStr = formatTimeOnly(s.timestamp).toLowerCase();
      const mainProd =
        s.ticketInfo && s.ticketInfo[0] ? s.ticketInfo[0] : { desc: 'Perfume', conc: 'N/A' };
      const seller = s.seller ? s.seller.split('@')[0] : 'POS';
      return (
        timeStr.includes(q) ||
        (mainProd.desc || '').toLowerCase().includes(q) ||
        (mainProd.conc || '').toLowerCase().includes(q) ||
        seller.toLowerCase().includes(q) ||
        String(s.total).includes(q)
      );
    });
  }, [salesHistory, globalSearch]);

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Compact Executive Hero Strip */}
      <div className="sc-card p-4 sm:px-6 sm:py-5 flex justify-between items-center flex-wrap gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase bg-[#0066ff]/10 text-[#0066ff] border border-[#0066ff]/20">
              <i className="fa-solid fa-flask" aria-hidden="true" /> ScentCore · Alta Perfumería
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border"
              style={{
                backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb',
                color: isDark ? '#ffffff' : '#0a0a0a',
                borderColor: isDark ? 'rgba(255,255,255,0.18)' : '#d1d5db',
              }}
            >
              <i className="fa-regular fa-clock text-[#0066ff]" aria-hidden="true" /> {liveClock}
            </span>
          </div>
          <h2 className="text-xl sm:text-[22px] font-extrabold m-0">Resumen General</h2>
          <p className="text-xs sm:text-[13px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Monitoreo en tiempo real de facturación, rentabilidad neta por fragancia y métricas
            operativas de bodega.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-white text-xs font-bold shrink-0"
          style={{ backgroundColor: isDark ? '#0066ff' : '#0a0a0a' }}
        >
          <span className="pulse-dot" aria-hidden="true" />
          <span>
            <i className="fa-solid fa-signal mr-1" aria-hidden="true" /> POS Laboratorio en Vivo
          </span>
        </div>
      </div>

      {/* 4 Primary KPI Hero Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-[18px]">
        <div
          className="rounded-[18px] p-5 sm:p-6 flex justify-between items-start border transition-transform hover:-translate-y-0.5 shadow-xs"
          style={{
            background: isDark ? '#1f2430' : 'var(--bg-kpi-gray)',
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
          }}
        >
          <div className="min-w-0">
            <span
              className="text-[13px] font-bold block mb-2.5"
              style={{ color: isDark ? '#ffffff' : '#1f2937' }}
            >
              Ventas Hoy (Bruto)
            </span>
            <h3
              className="text-2xl sm:text-[30px] font-extrabold leading-tight mb-1.5 tracking-tight truncate"
              style={{ color: isDark ? '#ffffff' : '#0a0a0a' }}
            >
              {formatCOP(salesTotalToday)}
            </h3>
            <span
              className="text-[11px] font-semibold inline-flex items-center gap-1.5"
              style={{ color: isDark ? '#a1a7b3' : '#374151' }}
            >
              <i className="fa-solid fa-arrow-trend-up" aria-hidden="true" /> Facturado en
              mostrador
            </span>
          </div>
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-lg shrink-0"
            style={{
              background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(10,10,10,0.08)',
              color: isDark ? '#ffffff' : '#0a0a0a',
            }}
            aria-hidden="true"
          >
            <i className="fa-solid fa-sack-dollar" />
          </div>
        </div>

        <div
          className="rounded-[18px] p-5 sm:p-6 flex justify-between items-start border transition-transform hover:-translate-y-0.5 shadow-xs"
          style={{
            background: isDark ? '#1f2430' : 'var(--bg-kpi-gray)',
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
          }}
        >
          <div className="min-w-0">
            <span
              className="text-[13px] font-bold block mb-2.5"
              style={{ color: isDark ? '#ffffff' : '#1f2937' }}
            >
              Utilidad Neta Hoy
            </span>
            <h3
              className="text-2xl sm:text-[30px] font-extrabold leading-tight mb-1.5 tracking-tight truncate"
              style={{ color: isDark ? '#ffffff' : '#0a0a0a' }}
            >
              {formatCOP(profitToday)}
            </h3>
            <span
              className="text-[11px] font-semibold inline-flex items-center gap-1.5"
              style={{ color: isDark ? '#a1a7b3' : '#374151' }}
            >
              <i className="fa-solid fa-shield-halved" aria-hidden="true" /> Ganancia limpia real
            </span>
          </div>
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-lg shrink-0"
            style={{
              background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(10,10,10,0.08)',
              color: isDark ? '#ffffff' : '#0a0a0a',
            }}
            aria-hidden="true"
          >
            <i className="fa-solid fa-hand-holding-dollar" />
          </div>
        </div>

        <div className="rounded-[18px] p-5 sm:p-6 flex justify-between items-start bg-[#0066ff] border border-[#0066ff] text-white transition-transform hover:-translate-y-0.5 shadow-xs">
          <div className="min-w-0">
            <span className="text-[13px] font-bold block mb-2.5 text-white">
              Perfumes Despachados
            </span>
            <h3 className="text-2xl sm:text-[30px] font-extrabold leading-tight mb-1.5 tracking-tight text-white!">
              {bottlesToday} perfumes
            </h3>
            <span className="text-[11px] font-semibold inline-flex items-center gap-1.5 text-white/95">
              <i className="fa-solid fa-flask" aria-hidden="true" /> Dosificados en laboratorio
            </span>
          </div>
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-lg shrink-0 bg-white/18 text-white"
            aria-hidden="true"
          >
            <i className="fa-solid fa-spray-can-sparkles" />
          </div>
        </div>

        <div className="rounded-[18px] p-5 sm:p-6 flex justify-between items-start bg-[#0033a0] border border-[#0033a0] text-white transition-transform hover:-translate-y-0.5 shadow-xs">
          <div className="min-w-0">
            <span className="text-[13px] font-bold block mb-2.5 text-white">
              Alertas de Bodega
            </span>
            <h3 className="text-2xl sm:text-[30px] font-extrabold leading-tight mb-1.5 tracking-tight text-white!">
              {lowStockItems.length}
            </h3>
            <span className="text-[11px] font-semibold inline-flex items-center gap-1.5 text-white/95">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /> Insumos en
              nivel crítico
            </span>
          </div>
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-lg shrink-0 bg-white/16 text-white"
            aria-hidden="true"
          >
            <i className="fa-solid fa-boxes-packing" />
          </div>
        </div>
      </div>

      {/* Secondary Inventory Asset Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="sc-card px-5 py-4 flex items-center gap-3.5">
          <div
            className="w-[42px] h-[42px] rounded-xl flex items-center justify-center text-[17px] shrink-0 bg-[#0066ff]/10 text-[#0066ff]"
            aria-hidden="true"
          >
            <i className="fa-solid fa-vial" />
          </div>
          <div className="min-w-0">
            <p
              className="text-[11px] font-bold uppercase tracking-wider mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Esencias en Stock
            </p>
            <h4 className="text-xl font-extrabold m-0">{(esenciasStock / 1000).toFixed(2)} L</h4>
          </div>
        </div>

        <div className="sc-card px-5 py-4 flex items-center gap-3.5">
          <div
            className="w-[42px] h-[42px] rounded-xl flex items-center justify-center text-[17px] shrink-0"
            style={{
              background: isDark ? 'rgba(59,130,246,0.16)' : 'rgba(0,51,160,0.1)',
              color: 'var(--cobalt-adaptive)',
            }}
            aria-hidden="true"
          >
            <i className="fa-solid fa-droplet" />
          </div>
          <div className="min-w-0">
            <p
              className="text-[11px] font-bold uppercase tracking-wider mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Bases (Alcohol/Agua)
            </p>
            <h4 className="text-xl font-extrabold m-0">{(basesStock / 1000).toFixed(2)} L</h4>
          </div>
        </div>

        <div className="sc-card px-5 py-4 flex items-center gap-3.5">
          <div
            className="w-[42px] h-[42px] rounded-xl flex items-center justify-center text-[17px] shrink-0"
            style={{
              background: isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb',
              color: isDark ? '#ffffff' : '#0a0a0a',
            }}
            aria-hidden="true"
          >
            <i className="fa-solid fa-box-open" />
          </div>
          <div className="min-w-0">
            <p
              className="text-[11px] font-bold uppercase tracking-wider mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Envases / Válvulas
            </p>
            <h4 className="text-xl font-extrabold m-0">{Math.round(frascosStock)} und</h4>
          </div>
        </div>

        <div className="sc-card px-5 py-4 flex items-center gap-3.5">
          <div
            className="w-[42px] h-[42px] rounded-xl flex items-center justify-center text-[17px] shrink-0 bg-[#0a0a0a] text-white"
            aria-hidden="true"
          >
            <i className="fa-solid fa-vault" />
          </div>
          <div className="min-w-0">
            <p
              className="text-[11px] font-bold uppercase tracking-wider mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Capital Valorizado
            </p>
            <h4 className="text-xl font-extrabold m-0 truncate">{formatCOP(totalCapital)}</h4>
          </div>
        </div>
      </div>

      {/* FULL ANALYTICS & REAL CALENDAR CONTROL HUB */}
      <div className="sc-card p-4 sm:p-6">
        <div
          className="flex justify-between items-center flex-wrap gap-4 border-b pb-4 mb-4"
          style={{ borderColor: 'var(--border-glass)' }}
        >
          <div>
            <h3 className="m-0 text-lg sm:text-[19px] font-extrabold flex items-center gap-2.5">
              <i className="fa-solid fa-calendar-days text-[#0066ff]" aria-hidden="true" /> Centro de
              Estadísticas & Calendario Real
            </h3>
            <p className="text-[13px] mt-1 mb-0" style={{ color: 'var(--text-muted)' }}>
              Filtra cualquier día, mes o año fiscal en tiempo real con auditoría de facturación
              ilimitada.
            </p>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtros rápidos de fecha">
            {[
              { id: 'today', label: 'Hoy', icon: 'fa-clock' },
              { id: '15days', label: '15 Días', icon: 'fa-calendar-week' },
              { id: 'month', label: 'Mes Actual', icon: 'fa-calendar' },
              { id: 'year', label: 'Todo el Año', icon: 'fa-trophy' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={activePreset === p.id}
                onClick={() => handlePresetClick(p.id)}
                className={`sc-tab-btn ${activePreset === p.id ? 'active' : ''}`}
              >
                <i className={`fa-solid ${p.icon}`} aria-hidden="true" /> {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
          <div
            className="p-3 sm:px-4 rounded-[14px] border"
            style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <label
              htmlFor="stats-month"
              className="text-[11px] font-bold uppercase tracking-wider block mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              <i className="fa-solid fa-calendar-alt mr-1.5 text-[#0066ff]" aria-hidden="true" />
              Seleccionar Mes & Año
            </label>
            <input
              id="stats-month"
              type="month"
              value={selectedMonth}
              onChange={(e) => handleMonthChange(e.target.value)}
              className="sc-input h-[40px] text-sm font-bold py-1.5!"
            />
          </div>

          <div
            className="p-3 sm:px-4 rounded-[14px] border"
            style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <label
              htmlFor="stats-date"
              className="text-[11px] font-bold uppercase tracking-wider block mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              <i
                className="fa-solid fa-calendar-day mr-1.5"
                style={{ color: 'var(--cobalt-adaptive)' }}
                aria-hidden="true"
              />
              Consulta Día Específico
            </label>
            <input
              id="stats-date"
              type="date"
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="sc-input h-[40px] text-sm font-bold py-1.5!"
            />
          </div>

          <div
            className="p-3 sm:px-4 rounded-[14px] border"
            style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <label
              htmlFor="stats-year"
              className="text-[11px] font-bold uppercase tracking-wider block mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              <i className="fa-solid fa-crown mr-1.5 text-[#0066ff]" aria-hidden="true" />
              Año Fiscal
            </label>
            <div className="relative">
              <select
                id="stats-year"
                value={selectedYear}
                onChange={(e) => handleYearChange(e.target.value)}
                className="sc-select appearance-none h-[42px] text-sm font-bold py-1.5!"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={String(yr)}>
                    Año {yr}
                  </option>
                ))}
              </select>
              <i
                aria-hidden="true"
                className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--text-muted)' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4 EXECUTIVE TIME RANGE METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-[18px]">
        <div className="sc-card p-5 border-t-[3px] border-t-[#0066ff] flex flex-col justify-between">
          <div className="flex justify-between items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0066ff]/10 text-[#0066ff] border border-[#0066ff]/20 max-w-[calc(100%-44px)] truncate">
              <i className="fa-solid fa-clock shrink-0" aria-hidden="true" />
              <span className="truncate">
                Hoy ({analytics.selectedDayName} · {selectedDate})
              </span>
            </span>
            <div
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[15px] shrink-0 bg-[#0066ff]/12 text-[#0066ff]"
              aria-hidden="true"
            >
              <i className="fa-solid fa-calendar-day" />
            </div>
          </div>
          <p
            className="text-[11px] font-bold uppercase tracking-wider mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Ventas del Día de Hoy
          </p>
          <h3 className="text-[26px] font-extrabold mb-1 leading-tight">
            {formatCOP(analytics.totalDay)}
          </h3>
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            {analytics.bottlesDay} perfume(s) despachados el {selectedDate}
          </div>
        </div>

        <div
          className="sc-card p-5 border-t-[3px] flex flex-col justify-between"
          style={{ borderTopColor: isDark ? '#ffffff' : '#0a0a0a' }}
        >
          <div className="flex justify-between items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0a0a0a] text-white">
              <i className="fa-solid fa-calendar-week" aria-hidden="true" /> Quincena (15 Días)
            </span>
            <div
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[15px] shrink-0 bg-[#0a0a0a] text-white"
              aria-hidden="true"
            >
              <i className="fa-solid fa-calendar-days" />
            </div>
          </div>
          <p
            className="text-[11px] font-bold uppercase tracking-wider mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Ventas Últimos 15 Días
          </p>
          <h3 className="text-[26px] font-extrabold mb-1 leading-tight">
            {formatCOP(analytics.total15Days)}
          </h3>
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Utilidad Neta: {formatCOP(analytics.profit15Days)}
          </div>
        </div>

        <div className="sc-card p-5 border-t-[3px] border-t-[#0033a0] flex flex-col justify-between">
          <div className="flex justify-between items-center gap-2 mb-3">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border"
              style={{
                background: isDark ? 'rgba(59,130,246,0.18)' : 'rgba(0,51,160,0.1)',
                color: isDark ? '#93c5fd' : '#0033a0',
                borderColor: isDark ? 'rgba(59,130,246,0.35)' : 'rgba(0,51,160,0.2)',
              }}
            >
              <i className="fa-solid fa-calendar" aria-hidden="true" /> {analytics.monthNameStr}{' '}
              {analytics.selYr}
            </span>
            <div
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[15px] shrink-0"
              style={{
                background: isDark ? 'rgba(59,130,246,0.2)' : 'rgba(0,51,160,0.12)',
                color: 'var(--cobalt-adaptive)',
              }}
              aria-hidden="true"
            >
              <i className="fa-solid fa-chart-column" />
            </div>
          </div>
          <p
            className="text-[11px] font-bold uppercase tracking-wider mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Ventas {analytics.monthNameStr} {analytics.selYr}
          </p>
          <h3 className="text-[26px] font-extrabold mb-1 leading-tight">
            {formatCOP(analytics.totalMonth)}
          </h3>
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Utilidad Neta: {formatCOP(analytics.profitMonth)}
          </div>
        </div>

        <div className="sc-card p-5 border-t-[3px] border-t-[#0066ff] flex flex-col justify-between">
          <div className="flex justify-between items-center gap-2 mb-3">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border"
              style={{
                background: isDark ? 'rgba(255,255,255,0.12)' : '#e5e7eb',
                color: isDark ? '#ffffff' : '#0a0a0a',
                borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#d1d5db',
              }}
            >
              <i className="fa-solid fa-trophy" aria-hidden="true" /> Acumulado Anual
            </span>
            <div
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[15px] shrink-0"
              style={{
                background: isDark ? 'rgba(255,255,255,0.12)' : '#e5e7eb',
                color: isDark ? '#ffffff' : '#0a0a0a',
              }}
              aria-hidden="true"
            >
              <i className="fa-solid fa-crown" />
            </div>
          </div>
          <p
            className="text-[11px] font-bold uppercase tracking-wider mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Ventas Totales ({selectedYear})
          </p>
          <h3 className="text-[26px] font-extrabold mb-1 leading-tight">
            {formatCOP(analytics.totalYear)}
          </h3>
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            {analytics.countYear} venta(s) en {selectedYear}
          </div>
        </div>
      </div>

      {/* CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="sc-card p-5 sm:p-6">
          <div className="flex justify-between items-start sm:items-center mb-4 flex-wrap gap-2">
            <div>
              <h3 className="m-0 text-[17px] font-extrabold flex items-center gap-2">
                <i className="fa-solid fa-chart-bar text-[#0066ff]" aria-hidden="true" /> Ventas por
                Días de la Semana
              </h3>
              <p className="text-xs mt-0.5 mb-0" style={{ color: 'var(--text-muted)' }}>
                Comparativa de volumen: Lunes a Domingo.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0a0a0a] text-white max-w-full">
              <i className="fa-solid fa-fire shrink-0" aria-hidden="true" />
              <span className="truncate">
                Día Pico ({analytics.monthNameStr}): {analytics.peakDayLabel} (
                {formatCOP(analytics.peakVal)})
              </span>
            </span>
          </div>
          <div className="h-[240px] sm:h-[260px] relative">
            <canvas
              ref={dayChartCanvasRef}
              aria-label="Gráfico de barras de ventas por días de la semana"
            />
          </div>
        </div>

        <div className="sc-card p-5 sm:p-6">
          <div className="flex justify-between items-start sm:items-center mb-4 flex-wrap gap-2">
            <div>
              <h3 className="m-0 text-[17px] font-extrabold flex items-center gap-2">
                <i
                  className="fa-solid fa-chart-line"
                  style={{ color: 'var(--cobalt-adaptive)' }}
                  aria-hidden="true"
                />{' '}
                Comportamiento Anual (Ene - Dic)
              </h3>
              <p className="text-xs mt-0.5 mb-0" style={{ color: 'var(--text-muted)' }}>
                Proyección acumulada mes a mes.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0066ff]/10 text-[#0066ff] border border-[#0066ff]/20 max-w-full">
              <i className="fa-solid fa-star shrink-0" aria-hidden="true" />
              <span className="truncate">
                Mejor Mes {selectedYear}: {analytics.bestMonthLabel}
              </span>
            </span>
          </div>
          <div className="h-[240px] sm:h-[260px] relative">
            <canvas
              ref={yearChartCanvasRef}
              aria-label="Gráfico de línea de comportamiento anual de ventas"
            />
          </div>
        </div>
      </div>

      {/* BUSINESS INTELLIGENCE CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <div className="sc-card p-5 sm:p-6">
          <h4 className="m-0 mb-1 text-[17px] font-extrabold flex items-center gap-2">
            <i className="fa-solid fa-venus-mars text-[#0066ff]" aria-hidden="true" /> Líneas
            Olfativas Comercializadas
          </h4>
          <p className="text-xs mb-5" style={{ color: 'var(--text-muted)' }}>
            Distribución porcentual por género de fragancia
          </p>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-[13px] font-bold mb-1.5">
                <span>
                  <i className="fa-solid fa-venus text-[#0066ff] mr-1.5" aria-hidden="true" /> Línea
                  Dama
                </span>
                <span className="text-[#0066ff]">
                  {formatCOP(analytics.damaSum)} ({analytics.damaPct}%)
                </span>
              </div>
              <div
                className="h-2 rounded-full overflow-hidden"
                style={{ background: 'var(--bg-kpi-gray)' }}
              >
                <div
                  className="h-full bg-[#0066ff] rounded-full transition-all duration-500"
                  style={{ width: `${analytics.damaPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[13px] font-bold mb-1.5">
                <span>
                  <i
                    className="fa-solid fa-mars mr-1.5"
                    style={{ color: 'var(--cobalt-adaptive)' }}
                    aria-hidden="true"
                  />{' '}
                  Línea Caballero
                </span>
                <span style={{ color: 'var(--cobalt-adaptive)' }}>
                  {formatCOP(analytics.cabSum)} ({analytics.cabPct}%)
                </span>
              </div>
              <div
                className="h-2 rounded-full overflow-hidden"
                style={{ background: 'var(--bg-kpi-gray)' }}
              >
                <div
                  className="h-full bg-[#0033a0] rounded-full transition-all duration-500"
                  style={{ width: `${analytics.cabPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[13px] font-bold mb-1.5">
                <span>
                  <i className="fa-solid fa-genderless mr-1.5" aria-hidden="true" /> Línea Unisex
                </span>
                <span>
                  {formatCOP(analytics.uniSum)} ({analytics.uniPct}%)
                </span>
              </div>
              <div
                className="h-2 rounded-full overflow-hidden"
                style={{ background: 'var(--bg-kpi-gray)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${analytics.uniPct}%`,
                    background: isDark ? '#ffffff' : '#0a0a0a',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div
          className="rounded-[18px] p-5 sm:p-6 border border-[#0066ff] text-white flex flex-col justify-between shadow-sm"
          style={{
            background: 'linear-gradient(135deg, #0066ff 0%, #0033a0 100%)',
          }}
        >
          <div className="flex justify-between items-start gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-white/18 text-white mb-2.5">
                <i className="fa-solid fa-crown" aria-hidden="true" /> Fragancia Estrella
              </span>
              <h3 className="text-2xl font-extrabold my-1 text-white! truncate">
                {analytics.topRevenue > 0 ? analytics.topName : 'Sin registros'}
              </h3>
              <p className="text-[13px] m-0 text-white/90">
                {analytics.topRevenue > 0
                  ? `${analytics.topCount} botella(s) despachada(s) en ${analytics.monthNameStr}`
                  : `Sin ventas registradas en ${analytics.monthNameStr}`}
              </p>
            </div>
            <div
              className="w-[50px] h-[50px] rounded-[14px] bg-white/18 flex items-center justify-center text-white text-[22px] shrink-0"
              aria-hidden="true"
            >
              <i className="fa-solid fa-spray-can-sparkles" />
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/20 flex justify-between items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-white/90">
              Recaudado por esta fórmula:
            </span>
            <span className="text-[22px] font-extrabold text-white">
              {analytics.topRevenue > 0 ? formatCOP(analytics.topRevenue) : '$0 COP'}
            </span>
          </div>
        </div>

        <div className="sc-card p-5 sm:p-6 md:col-span-2 xl:col-span-1">
          <h4 className="m-0 mb-1 text-[17px] font-extrabold flex items-center gap-2">
            <i className="fa-solid fa-percent text-[#0066ff]" aria-hidden="true" /> Rentabilidad Neta
            del Laboratorio
          </h4>
          <p className="text-xs mb-5" style={{ color: 'var(--text-muted)' }}>
            Eficiencia comercial vs costo de materias primas
          </p>

          <div className="flex items-center gap-3 mb-3">
            <div className="flex-1 text-center p-3 bg-[#0066ff] text-white rounded-[14px]">
              <span className="text-[10px] uppercase text-white/90 font-extrabold tracking-wider block mb-0.5">
                Margen Bruto
              </span>
              <span className="text-2xl font-extrabold text-white">{analytics.marginPct}%</span>
            </div>
            <div
              className="flex-1 text-center p-3 rounded-[14px]"
              style={{ background: 'var(--bg-kpi-gray)' }}
            >
              <span
                className="text-[10px] uppercase font-extrabold tracking-wider block mb-0.5"
                style={{ color: 'var(--text-muted)' }}
              >
                Costo Insumos
              </span>
              <span className="text-lg font-extrabold" style={{ color: 'var(--text-main)' }}>
                {formatCOP(analytics.totalCostMonth)}
              </span>
            </div>
          </div>

          <div
            className="flex justify-between items-center px-3.5 py-2.5 rounded-xl border text-xs mb-3"
            style={{ background: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Gastos mes: </span>
              <b style={{ color: 'var(--alert-adaptive)' }}>
                -{formatCOP(analytics.expensesMonth)}
              </b>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Neta real: </span>
              <b style={{ color: 'var(--success-adaptive)' }}>
                {formatCOP(analytics.netAfterExpensesMonth)}
              </b>
            </div>
          </div>

          <div
            className="text-[11px] text-center font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            <i className="fa-solid fa-circle-check text-[#0066ff] mr-1" aria-hidden="true" />
            Calculado automáticamente descontando esencias, alcohol y frascos.
          </div>
        </div>
      </div>

      {/* Low Stock Alert Card */}
      <div className="sc-card p-5 sm:p-6">
        <h3 className="mb-1 text-lg font-extrabold flex items-center gap-2.5">
          <i
            className="fa-solid fa-boxes-packing"
            style={{ color: 'var(--alert-adaptive)' }}
            aria-hidden="true"
          />{' '}
          Reabastecimiento Urgente en Bodega
        </h3>
        <p className="text-[13px] mb-4" style={{ color: 'var(--text-muted)' }}>
          Compuestos y envases que alcanzaron o superaron el límite de seguridad crítico.
        </p>

        {lowStockItems.length === 0 ? (
          <div className="py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            <i
              className="fa-solid fa-circle-check text-2xl block mb-2"
              style={{ color: 'var(--success-adaptive)' }}
              aria-hidden="true"
            />
            Todo el inventario en niveles óptimos.
          </div>
        ) : (
          <ul className="list-none p-0 m-0 divide-y" style={{ borderColor: 'var(--border-glass)' }}>
            {lowStockItems.map((item) => {
              const isCritical = isMaterialCriticalStock(item);
              return (
                <li
                  key={item.fbId}
                  className="py-3 flex justify-between items-center gap-3 border-b last:border-b-0"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  <span className="flex items-center gap-2.5 font-medium text-sm min-w-0">
                    <span
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-xs shrink-0"
                      style={{
                        background: isCritical ? 'rgba(220,38,38,0.12)' : 'rgba(0,102,255,0.12)',
                        color: isCritical ? 'var(--alert-adaptive)' : '#0066ff',
                      }}
                      aria-hidden="true"
                    >
                      <i
                        className={`fa-solid ${
                          isCritical ? 'fa-triangle-exclamation' : 'fa-box-open'
                        }`}
                      />
                    </span>
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border ${
                      isCritical
                        ? 'bg-[#fee2e2] text-[#991b1b] border-[#fecaca]'
                        : 'bg-[#0066ff]/10 text-[#0066ff] border-[#0066ff]/25'
                    }`}
                  >
                    {Math.round(item.stock || 0)} {item.unit}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Recent POS Preparations Table (Desktop) + Cards (Mobile) */}
      <div className="sc-card p-5 sm:p-6">
        <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
          <h3 className="m-0 flex items-center gap-2.5 text-lg font-extrabold">
            <i className="fa-solid fa-mortar-pestle text-[#0066ff]" aria-hidden="true" /> Últimas
            Preparaciones en Mostrador / POS
          </h3>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0a0a0a] text-white">
            <i className="fa-solid fa-rotate-right" aria-hidden="true" /> Actualización en vivo
          </span>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 min-w-[540px]">
            <thead>
              <tr
                className="text-left text-[11px] font-bold uppercase tracking-wider"
                style={{
                  background: isDark ? 'rgba(255,255,255,0.04)' : '#f8f9fa',
                  color: isDark ? '#a1a7b3' : '#4b5563',
                }}
              >
                <th
                  className="py-3 px-4 rounded-l-[10px] border-b"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  Hora
                </th>
                <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Fragancia / Fórmula
                </th>
                <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Concentración
                </th>
                <th className="py-3 px-4 border-b" style={{ borderColor: 'var(--border-glass)' }}>
                  Vendedor
                </th>
                <th
                  className="py-3 px-4 text-right rounded-r-[10px] border-b"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  Monto Cobrado
                </th>
              </tr>
            </thead>
            <tbody>
              {recentSales.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="text-center py-6 text-sm"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    No hay actividad hoy. ¡Empiece a producir!
                  </td>
                </tr>
              ) : (
                recentSales.map((s) => {
                  const mainProd =
                    s.ticketInfo && s.ticketInfo[0]
                      ? s.ticketInfo[0]
                      : { desc: 'Perfume', conc: 'N/A' };
                  return (
                    <tr
                      key={s.fbId}
                      className="hover:bg-[var(--hover-bg)] transition-colors text-sm"
                    >
                      <td
                        className="py-3.5 px-4 border-b text-xs"
                        style={{ color: 'var(--text-muted)', borderColor: 'var(--border-glass)' }}
                      >
                        {formatTimeOnly(s.timestamp)}
                      </td>
                      <td
                        className="py-3.5 px-4 border-b font-semibold"
                        style={{ borderColor: 'var(--border-glass)' }}
                      >
                        {mainProd.desc}{' '}
                        {s.ticketInfo && s.ticketInfo.length > 1 && (
                          <small style={{ color: 'var(--text-muted)' }}>
                            (+{s.ticketInfo.length - 1})
                          </small>
                        )}
                      </td>
                      <td
                        className="py-3.5 px-4 border-b text-xs"
                        style={{ borderColor: 'var(--border-glass)' }}
                      >
                        {mainProd.conc || 'N/A'}
                      </td>
                      <td
                        className="py-3.5 px-4 border-b text-xs"
                        style={{ color: 'var(--text-muted)', borderColor: 'var(--border-glass)' }}
                      >
                        {s.seller ? s.seller.split('@')[0] : 'POS'}
                      </td>
                      <td
                        className="py-3.5 px-4 border-b text-right font-bold"
                        style={{ borderColor: 'var(--border-glass)' }}
                      >
                        {formatCOP(s.total)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Recent Sales List */}
        <div className="md:hidden space-y-2.5">
          {recentSales.length === 0 ? (
            <div className="text-center py-6 text-sm" style={{ color: 'var(--text-muted)' }}>
              No hay actividad hoy. ¡Empiece a producir!
            </div>
          ) : (
            recentSales.map((s) => {
              const mainProd =
                s.ticketInfo && s.ticketInfo[0]
                  ? s.ticketInfo[0]
                  : { desc: 'Perfume', conc: 'N/A' };
              return (
                <div
                  key={s.fbId}
                  className="p-3.5 rounded-xl border flex justify-between items-start gap-3"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--border-glass)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">
                      {mainProd.desc}{' '}
                      {s.ticketInfo && s.ticketInfo.length > 1 && (
                        <small style={{ color: 'var(--text-muted)' }}>
                          (+{s.ticketInfo.length - 1})
                        </small>
                      )}
                    </div>
                    <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                      {formatTimeOnly(s.timestamp)} · {s.seller ? s.seller.split('@')[0] : 'POS'}
                    </div>
                  </div>
                  <div className="font-extrabold text-sm shrink-0 text-[#0066ff]">
                    {formatCOP(s.total)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
