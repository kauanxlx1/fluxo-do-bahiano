import React, { useState, useEffect, useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Coins,
  Sparkles,
  ArrowUpRight,
  Sliders,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';
import { BillingItem } from '../types';
import { formatCurrency, translatePaymentMethod } from '../utils/finance';

interface FinanceChartsProps {
  currentMonthItems: BillingItem[];
  allBillingItems: BillingItem[];
  selectedMonth: string;
  forcedTab?: 'monthly' | 'planning';
}

const CATEGORY_COLORS: Record<string, string> = {
  Alimentação: '#10b981', // Emerald
  Lazer: '#f59e0b',       // Amber
  Transporte: '#0ea5e9',  // Sky Blue
  Assinaturas: '#6366f1', // Indigo
  Moradia: '#f43f5e',     // Rose
  Saúde: '#ec4899',       // Pink
  Educação: '#14b8a6',    // Teal
  Outros: '#64748b',      // Slate Gray
};

const PAYMENT_COLORS: Record<string, string> = {
  PIX: '#10b981',           // Emerald
  DEBIT: '#3b82f6',         // Blue
  CREDIT_CASH: '#6366f1',   // Indigo
  CREDIT_PARCEL: '#a855f7', // Purple
};

export const FinanceCharts: React.FC<FinanceChartsProps> = ({
  currentMonthItems,
  allBillingItems,
  selectedMonth,
  forcedTab,
}) => {
  const billingItems = currentMonthItems;

  // Active view tab state
  const [activeTab, setActiveTab] = useState<'monthly' | 'planning'>(forcedTab || 'monthly');

  useEffect(() => {
    if (forcedTab) {
      setActiveTab(forcedTab);
    }
  }, [forcedTab]);

  // Year from current selectedMonth
  const selectedYear = useMemo(() => {
    return selectedMonth.split('-')[0] || '2026';
  }, [selectedMonth]);

  // Estimates for income and extra expenses per month
  const [estimates, setEstimates] = useState<Record<string, { income: number; extraExpense: number }>>(() => {
    const saved = localStorage.getItem('bahiano_future_estimates');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse estimates', e);
      }
    }
    return {};
  });

  // Initial cash balance at start of planning
  const [initialBalance, setInitialBalance] = useState<number>(() => {
    const saved = localStorage.getItem('bahiano_initial_cash_balance');
    return saved ? parseFloat(saved) : 5000;
  });

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('bahiano_future_estimates', JSON.stringify(estimates));
  }, [estimates]);

  useEffect(() => {
    localStorage.setItem('bahiano_initial_cash_balance', String(initialBalance));
  }, [initialBalance]);

  const MONTH_NAMES = useMemo(() => [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ], []);

  // Update a single estimate field
  const handleUpdateMonthEstimate = (monthKey: string, field: 'income' | 'extraExpense', value: number) => {
    setEstimates((prev) => {
      const current = prev[monthKey] || { income: 3000, extraExpense: 0 };
      return {
        ...prev,
        [monthKey]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  // Quick action: Apply same income to all months
  const handleApplyIncomeToAll = (value: number) => {
    const updated = { ...estimates };
    for (let m = 1; m <= 12; m++) {
      const monthKey = `${selectedYear}-${String(m).padStart(2, '0')}`;
      if (!updated[monthKey]) {
        updated[monthKey] = { income: value, extraExpense: 0 };
      } else {
        updated[monthKey] = { ...updated[monthKey], income: value };
      }
    }
    setEstimates(updated);
  };

  // Quick action: Apply same extra expense to all months
  const handleApplyExtraExpenseToAll = (value: number) => {
    const updated = { ...estimates };
    for (let m = 1; m <= 12; m++) {
      const monthKey = `${selectedYear}-${String(m).padStart(2, '0')}`;
      if (!updated[monthKey]) {
        updated[monthKey] = { income: 3000, extraExpense: value };
      } else {
        updated[monthKey] = { ...updated[monthKey], extraExpense: value };
      }
    }
    setEstimates(updated);
  };

  // Calculate annual planning projections
  const planningData = useMemo(() => {
    const result = [];
    let cumulative = initialBalance;

    for (let m = 1; m <= 12; m++) {
      const monthKey = `${selectedYear}-${String(m).padStart(2, '0')}`;
      
      const actualExpense = allBillingItems
        .filter((item) => item.billingMonth === monthKey)
        .reduce((sum, item) => sum + item.installmentValue, 0);

      const estimate = estimates[monthKey] || { income: 3000, extraExpense: 0 };
      const income = estimate.income !== undefined ? estimate.income : 3000;
      const extraExpense = estimate.extraExpense !== undefined ? estimate.extraExpense : 0;

      const totalExpense = actualExpense + extraExpense;
      const monthlyNet = income - totalExpense;
      cumulative += monthlyNet;

      result.push({
        day: m, // Used as numerical index for line positioning
        monthNum: m,
        monthKey,
        monthName: MONTH_NAMES[m - 1],
        shortName: MONTH_NAMES[m - 1].substring(0, 3),
        actualExpense: Math.round(actualExpense * 100) / 100,
        extraExpense: Math.round(extraExpense * 100) / 100,
        totalExpense: Math.round(totalExpense * 100) / 100,
        income: Math.round(income * 100) / 100,
        monthlyNet: Math.round(monthlyNet * 100) / 100,
        'Saldo de Caixa': Math.round(cumulative * 100) / 100,
        'Receita Estimada': Math.round(income * 100) / 100,
        'Despesa Estimada': Math.round(totalExpense * 100) / 100,
      });
    }

    return result;
  }, [selectedYear, allBillingItems, estimates, initialBalance, MONTH_NAMES]);

  // 1. Process Category Data
  const categoryMap: Record<string, number> = {};
  billingItems.forEach((item) => {
    categoryMap[item.category] = (categoryMap[item.category] || 0) + item.installmentValue;
  });

  const categoryData = Object.entries(categoryMap)
    .map(([category, value]) => ({
      name: category,
      value: Math.round(value * 100) / 100,
      color: CATEGORY_COLORS[category] || '#64748b',
    }))
    .sort((a, b) => b.value - a.value);

  // 2. Process Payment Method Data
  const paymentMap: Record<string, number> = {
    PIX: 0,
    DEBIT: 0,
    CREDIT_CASH: 0,
    CREDIT_PARCEL: 0,
  };
  billingItems.forEach((item) => {
    if (paymentMap[item.paymentMethod] !== undefined) {
      paymentMap[item.paymentMethod] += item.installmentValue;
    }
  });

  const paymentData = Object.entries(paymentMap).map(([method, value]) => ({
    name: translatePaymentMethod(method as any),
    value: Math.round(value * 100) / 100,
    fill: PAYMENT_COLORS[method] || '#cbd5e1',
  }));

  const totalSpent = billingItems.reduce((sum, item) => sum + item.installmentValue, 0);

  // Custom tooltips for elegant UI
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const percentage = totalSpent > 0 ? ((data.value / totalSpent) * 100).toFixed(1) : '0.0';
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-lg border border-slate-800 text-xs font-sans space-y-1">
          <p className="font-bold font-display">{payload[0].name}</p>
          <p className="text-indigo-400 font-bold font-mono">
            {formatCurrency(data.value)}
          </p>
          <p className="text-slate-400 text-[10px]">
            {percentage}% do total do mês
          </p>
        </div>
      );
    }
    return null;
  };

  // 3. Process Trend Comparison Data
  const getPreviousMonthString = (monthStr: string): string => {
    const [year, month] = monthStr.split('-').map(Number);
    let prevYear = year;
    let prevMonth = month - 1;
    if (prevMonth === 0) {
      prevMonth = 12;
      prevYear -= 1;
    }
    return `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
  };

  const prevMonthStr = getPreviousMonthString(selectedMonth);
  const prevMonthItems = allBillingItems.filter(item => item.billingMonth === prevMonthStr);
  const prevMonthTotal = prevMonthItems.reduce((acc, item) => acc + item.installmentValue, 0);

  const getDayFromDate = (dateStr: string): number => {
    const parts = dateStr.split('-');
    return parts.length >= 3 ? parseInt(parts[2], 10) : 15;
  };

  const today = new Date();
  const currentRealMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const todayDay = today.getDate();
  const isCurrentMonth = selectedMonth === currentRealMonth;

  const parts = selectedMonth.split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const daysInSelectedMonth = new Date(year, month, 0).getDate();

  const prevParts = prevMonthStr.split('-');
  const prevYear = parseInt(prevParts[0], 10);
  const prevMonth = parseInt(prevParts[1], 10);
  const daysInPrevMonth = new Date(prevYear, prevMonth, 0).getDate();

  const maxDays = Math.max(daysInSelectedMonth, daysInPrevMonth, 30);

  const trendData = [];
  let currentCumulative = 0;
  let prevCumulative = 0;

  const currentDailySpent: Record<number, number> = {};
  const prevDailySpent: Record<number, number> = {};

  billingItems.forEach(item => {
    const d = getDayFromDate(item.date);
    currentDailySpent[d] = (currentDailySpent[d] || 0) + item.installmentValue;
  });

  prevMonthItems.forEach(item => {
    const d = getDayFromDate(item.date);
    prevDailySpent[d] = (prevDailySpent[d] || 0) + item.installmentValue;
  });

  for (let d = 1; d <= maxDays; d++) {
    currentCumulative += (currentDailySpent[d] || 0);
    prevCumulative += (prevDailySpent[d] || 0);

    const showCurrentValue = !isCurrentMonth || d <= todayDay;

    trendData.push({
      day: d,
      'Mês Atual': showCurrentValue ? Math.round(currentCumulative * 100) / 100 : null,
      'Mês Anterior': d <= daysInPrevMonth ? Math.round(prevCumulative * 100) / 100 : null,
    });
  }

  const savingsAmount = prevMonthTotal - totalSpent;
  const isSaving = savingsAmount >= 0;
  const savingsPercent = prevMonthTotal > 0 ? (savingsAmount / prevMonthTotal) * 100 : 0;

  const getMonthName = (monthStr: string): string => {
    const p = monthStr.split('-');
    if (p.length < 2) return monthStr;
    const m = parseInt(p[1], 10);
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return months[m - 1] || monthStr;
  };

  const currentMonthName = getMonthName(selectedMonth);
  const prevMonthName = getMonthName(prevMonthStr);

  const TrendTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const day = payload[0].payload.day;
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-lg border border-slate-800 text-xs font-sans space-y-2">
          <p className="font-bold font-display">Dia {day} do Mês</p>
          <div className="space-y-1">
            {payload.map((entry: any, index: number) => {
              if (entry.value === null || entry.value === undefined) return null;
              return (
                <div key={index} className="flex items-center gap-2 justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span className="text-slate-300 text-[10px]">{entry.name}:</span>
                  </div>
                  <span className="font-bold font-mono text-white">
                    {formatCurrency(entry.value)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    return null;
  };

  const PlanningTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const isNegative = data.monthlyNet < 0;
      return (
        <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-xl border border-slate-800 text-xs font-sans space-y-2.5 min-w-[210px]">
          <p className="font-bold text-sm font-display text-slate-100">{data.monthName} de {selectedYear}</p>
          
          <div className="space-y-1.5 border-b border-slate-800 pb-2">
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-400">Receita Estimada:</span>
              <span className="font-bold font-mono text-emerald-400">{formatCurrency(data.income)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-400">Despesa Projetada:</span>
              <span className="font-bold font-mono text-rose-400">{formatCurrency(data.totalExpense)}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-[10px] text-slate-500 pl-2">
              <span>↳ Agendada/Real:</span>
              <span className="font-mono">{formatCurrency(data.actualExpense)}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-[10px] text-slate-500 pl-2">
              <span>↳ Extra/Estimada:</span>
              <span className="font-mono">{formatCurrency(data.extraExpense)}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-400">Resultado do Mês:</span>
              <span className={`font-bold font-mono ${isNegative ? 'text-rose-400' : 'text-emerald-400'}`}>
                {isNegative ? '' : '+'}{formatCurrency(data.monthlyNet)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-slate-800/60">
              <span className="text-slate-300 font-semibold">Saldo Final Projetado:</span>
              <span className="font-extrabold font-mono text-indigo-400 text-sm">{formatCurrency(data['Saldo de Caixa'])}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Mode / View Switcher Header */}
      {!forcedTab && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors duration-300">
          <div className="space-y-1">
            <h4 className="text-base font-bold text-slate-800 dark:text-white tracking-tight font-display flex items-center gap-2">
              <span>📊 Painel de Análises & Projeções</span>
            </h4>
            <p className="text-xs text-slate-400 dark:text-slate-500 font-sans">
              Acompanhe o detalhamento do mês corrente ou trace estimativas e projeções para o ano
            </p>
          </div>
          
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200/40 dark:border-slate-700/30 w-full sm:w-auto self-stretch sm:self-auto justify-center">
            <button
              type="button"
              onClick={() => setActiveTab('monthly')}
              className={`px-4 py-2 rounded-xl text-xs font-bold font-display transition-all cursor-pointer flex-1 sm:flex-none text-center ${
                activeTab === 'monthly'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Análise Mensal
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('planning')}
              className={`px-4 py-2 rounded-xl text-xs font-bold font-display transition-all cursor-pointer flex-1 sm:flex-none text-center flex items-center justify-center gap-1.5 ${
                activeTab === 'planning'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span>🔮 Planejamento de Futuro</span>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'monthly' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-1">
              <h4 className="text-base font-bold text-slate-800 dark:text-white tracking-tight font-display">
                Distribuição por Categoria
              </h4>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-sans">
                Divisão proporcional de onde seu rico dinheirinho está caindo
              </p>
            </div>

            <div className="h-[240px] flex items-center justify-center mt-4">
              {categoryData.length === 0 ? (
                <div className="text-slate-400 dark:text-slate-500 text-xs font-semibold text-center font-display space-y-1">
                  <span className="text-2xl">🍽️</span>
                  <p>Nenhum lançamento registrado</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Categories Legend */}
            {categoryData.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                {categoryData.slice(0, 8).map((cat, idx) => (
                  <div key={idx} className="flex flex-col items-center p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 truncate max-w-[80px]">
                        {cat.name}
                      </span>
                    </div>
                    <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                      {formatCurrency(cat.value)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment Method Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-1">
              <h4 className="text-base font-bold text-slate-800 dark:text-white tracking-tight font-display">
                Formas de Pagamento Comparadas
              </h4>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-sans">
                Fique de olho se o cartão de crédito está ultrapassando os limites do aceitável!
              </p>
            </div>

            <div className="h-[240px] flex items-center justify-center mt-4">
              {totalSpent === 0 ? (
                <div className="text-slate-400 dark:text-slate-500 text-xs font-semibold text-center font-display space-y-1">
                  <span className="text-2xl">💳</span>
                  <p>Registre gastos para calcular as proporções</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={paymentData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#64748b', fontSize: 9 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148, 163, 184, 0.1)' }} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {paymentData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Legend */}
            {totalSpent > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 border-t border-slate-50 dark:border-slate-800 pt-3">
                {paymentData.map((item, idx) => (
                  <div key={idx} className="flex flex-col items-center">
                    <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate max-w-[110px]">
                      {item.name}
                    </span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 font-mono mt-0.5">
                      {formatCurrency(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Trend Comparison Chart */}
          <div className="col-span-1 lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between transition-colors duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 border border-indigo-100/60 dark:border-indigo-900/20">
                    <Calendar size={16} />
                  </span>
                  <h4 className="text-base font-bold text-slate-800 dark:text-white tracking-tight font-display">
                    Tendência de Economia ({currentMonthName} vs. {prevMonthName})
                  </h4>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-sans">
                  Compare a evolução diária dos seus gastos acumulados com o ritmo do mês anterior
                </p>
              </div>

              {/* Quick metric callout */}
              {prevMonthTotal > 0 && (
                <div className={`px-4 py-2 rounded-2xl flex items-center gap-2 border ${
                  isSaving 
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-400' 
                    : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-100 dark:border-rose-900/30 text-rose-700 dark:text-rose-400'
                }`}>
                  {isSaving ? <TrendingDown size={16} /> : <TrendingUp size={16} />}
                  <div className="text-xs font-bold font-display">
                    <span className="block text-[9px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold">
                      Ritmo de Economia
                    </span>
                    {isSaving ? (
                      <span>Economizando {savingsPercent.toFixed(0)}% (+{formatCurrency(savingsAmount)})</span>
                    ) : (
                      <span>Gasto {Math.abs(savingsPercent).toFixed(0)}% acima (-{formatCurrency(Math.abs(savingsAmount))})</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="h-[280px] flex items-center justify-center mt-6">
              {totalSpent === 0 && prevMonthTotal === 0 ? (
                <div className="text-slate-400 dark:text-slate-500 text-xs font-semibold text-center font-display space-y-1">
                  <span className="text-2xl">📊</span>
                  <p>Registre gastos para gerar o gráfico comparativo de tendência</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={trendData}
                    margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800/60" />
                    <XAxis
                      dataKey="day"
                      tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#64748b', fontSize: 9 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(val) => `R$ ${val}`}
                    />
                    <Tooltip content={<TrendTooltip />} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11, fontWeight: 600, paddingTop: 10 }} />
                    <Line
                      type="monotone"
                      name="Mês Selecionado"
                      dataKey="Mês Atual"
                      stroke="#6366f1"
                      strokeWidth={3}
                      dot={{ r: 2, strokeWidth: 1 }}
                      activeDot={{ r: 6 }}
                      connectNulls
                    />
                    <Line
                      type="monotone"
                      name="Mês Anterior"
                      dataKey="Mês Anterior"
                      stroke="#94a3b8"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 1 }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Future Planning Mode */
        <div className="space-y-6">
          {/* Controls Card */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm transition-all duration-300">
            <div className="space-y-1">
              <h4 className="text-base font-bold text-slate-800 dark:text-white tracking-tight font-display flex items-center gap-2">
                <Sparkles size={18} className="text-indigo-500 shrink-0" />
                <span>Planejamento de Caixa Futuro ({selectedYear})</span>
              </h4>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-sans leading-relaxed">
                Insira valores estimados de receitas e despesas extras para ver a simulação do impacto no seu saldo final de caixa mês a mês ao longo do ano.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-150/60 dark:border-slate-850">
              <div className="flex items-center gap-2">
                <Coins size={16} className="text-indigo-500" />
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Saldo Inicial:</span>
                <div className="relative w-32">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 font-mono">R$</span>
                  <input
                    type="number"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-150 rounded-xl pl-8 pr-2.5 py-1.5 text-xs font-bold font-mono outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Quick Apply Actions */}
          <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Sliders size={16} className="text-indigo-500" />
              <h5 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider font-display">
                Ações Rápidas de Planejamento (Ano Todo)
              </h5>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border dark:border-slate-850 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Definir Renda Mensal Padrão</p>
                  <p className="text-[10px] text-slate-400">Aplica essa receita para todos os 12 meses do ano</p>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <div className="relative w-28">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 font-mono">R$</span>
                    <input
                      type="number"
                      placeholder="3000"
                      id="bulk-income-input"
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-150 rounded-xl pl-7 pr-2 py-1 text-xs font-bold font-mono outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('bulk-income-input') as HTMLInputElement;
                      if (el && el.value) {
                        handleApplyIncomeToAll(parseFloat(el.value));
                      }
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    Aplicar
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border dark:border-slate-850 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Definir Gasto Extra Mensal</p>
                  <p className="text-[10px] text-slate-400">Aplica esse gasto extra estimado para todos os 12 meses</p>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <div className="relative w-28">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 font-mono">R$</span>
                    <input
                      type="number"
                      placeholder="500"
                      id="bulk-expense-input"
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-150 rounded-xl pl-7 pr-2 py-1 text-xs font-bold font-mono outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('bulk-expense-input') as HTMLInputElement;
                      if (el && el.value) {
                        handleApplyExtraExpenseToAll(parseFloat(el.value));
                      }
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    Aplicar
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Planning Projection Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between transition-colors duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 border border-indigo-100/60 dark:border-indigo-900/20">
                    <Calendar size={16} />
                  </span>
                  <h4 className="text-base font-bold text-slate-800 dark:text-white tracking-tight font-display">
                    Evolução do Saldo de Caixa Projetado
                  </h4>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-sans">
                  Acompanhe em tempo real como o saldo de caixa acumulado flutua conforme as receitas e despesas editadas
                </p>
              </div>

              {/* Final Balance Callout */}
              <div className="px-4 py-2 bg-slate-50 dark:bg-slate-850 rounded-2xl border dark:border-slate-800 text-right">
                <p className="text-[9px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold font-sans">
                  Saldo Final de Caixa Projetado (Dez)
                </p>
                <p className={`text-base font-extrabold font-mono ${planningData[11]?.['Saldo de Caixa'] >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {formatCurrency(planningData[11]?.['Saldo de Caixa'] ?? 0)}
                </p>
              </div>
            </div>

            <div className="h-[280px] flex items-center justify-center mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={planningData}
                  margin={{ top: 15, right: 15, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800/60" />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 9 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val) => `R$ ${val}`}
                  />
                  <Tooltip content={<PlanningTooltip />} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 11, fontWeight: 600, paddingTop: 10 }} />
                  <Line
                    type="monotone"
                    name="Saldo de Caixa Acumulado"
                    dataKey="Saldo de Caixa"
                    stroke="#6366f1"
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 1.5, fill: '#ffffff' }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    name="Receita Estimada"
                    dataKey="Receita Estimada"
                    stroke="#10b981"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={{ r: 1 }}
                  />
                  <Line
                    type="monotone"
                    name="Despesa Estimada"
                    dataKey="Despesa Estimada"
                    stroke="#f43f5e"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={{ r: 1 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Month-by-month grid input */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Sliders size={16} className="text-indigo-500 shrink-0" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-white tracking-tight font-display">
                Simulador Mês a Mês ({selectedYear})
              </h4>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {planningData.map((data) => {
                const monthKey = data.monthKey;
                const isNegative = data.monthlyNet < 0;
                return (
                  <div
                    key={monthKey}
                    className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between transition-all duration-300 hover:border-slate-200 dark:hover:border-slate-700"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <span className="font-bold font-display text-sm text-slate-800 dark:text-white">
                        {data.monthName}
                      </span>
                      <span className="text-[9px] uppercase tracking-wider font-extrabold font-mono bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-full">
                        {selectedYear}-{String(data.monthNum).padStart(2, '0')}
                      </span>
                    </div>

                    {/* Editor Fields */}
                    <div className="space-y-2 text-xs">
                      {/* Income Input */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-sans text-[11px]">Renda/Receita:</span>
                        <div className="relative w-28">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 font-mono">R$</span>
                          <input
                            type="number"
                            value={estimates[monthKey]?.income ?? 3000}
                            onChange={(e) => handleUpdateMonthEstimate(monthKey, 'income', Math.max(0, parseFloat(e.target.value) || 0))}
                            className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-150 dark:border-slate-800 text-slate-800 dark:text-slate-150 rounded-xl pl-7 pr-2 py-1 text-xs font-bold font-mono outline-none text-right focus:ring-2 focus:ring-indigo-500/10"
                          />
                        </div>
                      </div>

                      {/* Scheduled/Actual Expense */}
                      <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 py-0.5 border-b border-dashed border-slate-100 dark:border-slate-800">
                        <span>Faturas Agendadas:</span>
                        <span className="font-mono font-semibold text-slate-600 dark:text-slate-400">
                          {formatCurrency(data.actualExpense)}
                        </span>
                      </div>

                      {/* Extra Expense Input */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-sans text-[11px]">Gastos Extras:</span>
                        <div className="relative w-28">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 font-mono">R$</span>
                          <input
                            type="number"
                            value={estimates[monthKey]?.extraExpense ?? 0}
                            onChange={(e) => handleUpdateMonthEstimate(monthKey, 'extraExpense', Math.max(0, parseFloat(e.target.value) || 0))}
                            className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-150 dark:border-slate-800 text-slate-800 dark:text-slate-150 rounded-xl pl-7 pr-2 py-1 text-xs font-bold font-mono outline-none text-right focus:ring-2 focus:ring-indigo-500/10"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Calculated Metrics */}
                    <div className="pt-2 border-t border-slate-50 dark:border-slate-800/60 mt-1 flex items-center justify-between text-[11px]">
                      <div>
                        <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Resultado</span>
                        <span className={`font-bold font-mono ${isNegative ? 'text-rose-500' : 'text-emerald-500'}`}>
                          {isNegative ? '' : '+'}{formatCurrency(data.monthlyNet)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Saldo Final</span>
                        <span className="font-bold font-mono text-indigo-500 dark:text-indigo-400">
                          {formatCurrency(data['Saldo de Caixa'])}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
