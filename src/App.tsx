import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  PlusCircle,
  TrendingDown,
  CalendarDays,
  UtensilsCrossed,
  Download,
  Activity,
  Compass,
  FileSpreadsheet,
  Sun,
  Moon,
  Sparkles,
  Sliders,
  Brain,
  Target,
  GripVertical,
  Printer,
  Clock,
  Calendar,
  CalendarRange,
  Zap,
  ChevronDown,
  Filter
} from 'lucide-react';

import { Transaction, BillingItem, PaymentMethod } from './types';
import { generateBillingItems, formatCurrency, exportToCSV, getFutureMonth } from './utils/finance';
import { MetricCard } from './components/MetricCard';
import { TransactionModal } from './components/TransactionModal';
import { InsightsPanel } from './components/InsightsPanel';
import { FinanceCharts } from './components/FinanceCharts';
import { TransactionsList } from './components/TransactionsList';
import { GoalGauge } from './components/GoalGauge';
import { CategoryBudgets } from './components/CategoryBudgets';
import { SmartSavingsTip } from './components/SmartSavingsTip';

// Helper to get current month string e.g. "2026-06"
const getActualCurrentMonthString = (): string => {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

const DEFAULT_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    name: 'Aluguel do Apê Soteropolitano',
    category: 'Moradia',
    paymentMethod: 'PIX',
    totalValue: 1200.00,
    installmentsCount: 1,
    date: '2026-06-05'
  },
  {
    id: 'tx-2',
    name: 'Supermercado Farol da Barra',
    category: 'Alimentação',
    paymentMethod: 'DEBIT',
    totalValue: 345.80,
    installmentsCount: 1,
    date: '2026-06-10'
  },
  {
    id: 'tx-3',
    name: 'Uber p/ Pelourinho',
    category: 'Transporte',
    paymentMethod: 'PIX',
    totalValue: 38.50,
    installmentsCount: 1,
    date: '2026-06-12'
  },
  {
    id: 'tx-4',
    name: 'Comida de Baiana - Acarajé',
    category: 'Alimentação',
    paymentMethod: 'PIX',
    totalValue: 45.00,
    installmentsCount: 1,
    date: '2026-06-14'
  },
  {
    id: 'tx-5',
    name: 'Netflix & Spotify Family',
    category: 'Assinaturas',
    paymentMethod: 'CREDIT_CASH',
    totalValue: 79.90,
    installmentsCount: 1,
    date: '2026-06-01'
  },
  {
    id: 'tx-6',
    name: 'Smartphone Pro Parcelado',
    category: 'Lazer',
    paymentMethod: 'CREDIT_PARCEL',
    totalValue: 1200.00,
    installmentsCount: 4,
    date: '2026-06-15'
  }
];

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('bahiano_transactions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved transactions, loading defaults', e);
      }
    }
    return DEFAULT_TRANSACTIONS;
  });

  const [billingItems, setBillingItems] = useState<BillingItem[]>([]);
  
  const [filterType, setFilterType] = useState<'month' | 'year' | 'day'>(() => {
    const saved = localStorage.getItem('bahiano_filter_type');
    return (saved as 'month' | 'year' | 'day') || 'month';
  });

  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const saved = localStorage.getItem('bahiano_selected_month');
    return saved || getActualCurrentMonthString();
  });

  const [selectedYear, setSelectedYear] = useState<string>(() => {
    const saved = localStorage.getItem('bahiano_selected_year');
    return saved || String(new Date().getFullYear());
  });

  const [selectedDay, setSelectedDay] = useState<string>(() => {
    const saved = localStorage.getItem('bahiano_selected_day');
    if (saved) return saved;
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });

  const [selectedHourRange, setSelectedHourRange] = useState<string>(() => {
    const saved = localStorage.getItem('bahiano_selected_hour_range');
    return saved || 'all';
  });

  const [customStartHour, setCustomStartHour] = useState<number>(() => {
    const saved = localStorage.getItem('bahiano_custom_start_hour');
    return saved ? parseInt(saved, 10) : 9;
  });

  const [customEndHour, setCustomEndHour] = useState<number>(() => {
    const saved = localStorage.getItem('bahiano_custom_end_hour');
    return saved ? parseInt(saved, 10) : 18;
  });

  const [activeTab, setActiveTab] = useState<'dashboard' | 'planning' | 'goals' | 'insights'>('dashboard');
  const [showDateFilters, setShowDateFilters] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('bahiano_dark_mode');
    return saved === 'true';
  });
  const [monthlyGoal, setMonthlyGoal] = useState<number>(() => {
    const saved = localStorage.getItem('bahiano_monthly_goal');
    return saved ? parseFloat(saved) : 3000;
  });
  const [categoryBudgets, setCategoryBudgets] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('bahiano_category_budgets');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse category budgets', e);
      }
    }
    return {
      'Alimentação': 800,
      'Lazer': 500,
      'Transporte': 300,
      'Assinaturas': 150,
      'Moradia': 1500,
      'Saúde': 400,
      'Educação': 600,
      'Outros': 300,
    };
  });

  const [metricCardOrder, setMetricCardOrder] = useState<string[]>(() => {
    const saved = localStorage.getItem('bahiano_metric_order');
    return saved ? JSON.parse(saved) : ['spent', 'average', 'topCategory'];
  });

  const [dashboardBlockOrder, setDashboardBlockOrder] = useState<string[]>(() => {
    const saved = localStorage.getItem('bahiano_block_order');
    return saved ? JSON.parse(saved) : ['charts', 'transactions'];
  });

  const [draggedMetricId, setDraggedMetricId] = useState<string | null>(null);
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);

  const handleMetricDragStart = (e: React.DragEvent, id: string) => {
    setDraggedMetricId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleMetricDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedMetricId || draggedMetricId === targetId) return;

    const fromIndex = metricCardOrder.indexOf(draggedMetricId);
    const toIndex = metricCardOrder.indexOf(targetId);

    if (fromIndex !== -1 && toIndex !== -1) {
      const newOrder = [...metricCardOrder];
      newOrder.splice(fromIndex, 1);
      newOrder.splice(toIndex, 0, draggedMetricId);
      
      setMetricCardOrder(newOrder);
      localStorage.setItem('bahiano_metric_order', JSON.stringify(newOrder));
    }
  };

  const handleMetricDragEnd = () => {
    setDraggedMetricId(null);
  };

  const handleBlockDragStart = (e: React.DragEvent, id: string) => {
    setDraggedBlockId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleBlockDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedBlockId || draggedBlockId === targetId) return;

    const fromIndex = dashboardBlockOrder.indexOf(draggedBlockId);
    const toIndex = dashboardBlockOrder.indexOf(targetId);

    if (fromIndex !== -1 && toIndex !== -1) {
      const newOrder = [...dashboardBlockOrder];
      newOrder.splice(fromIndex, 1);
      newOrder.splice(toIndex, 0, draggedBlockId);

      setDashboardBlockOrder(newOrder);
      localStorage.setItem('bahiano_block_order', JSON.stringify(newOrder));
    }
  };

  const handleBlockDragEnd = () => {
    setDraggedBlockId(null);
  };

  useEffect(() => {
    localStorage.setItem('bahiano_monthly_goal', String(monthlyGoal));
  }, [monthlyGoal]);

  useEffect(() => {
    localStorage.setItem('bahiano_category_budgets', JSON.stringify(categoryBudgets));
  }, [categoryBudgets]);

  useEffect(() => {
    localStorage.setItem('bahiano_filter_type', filterType);
  }, [filterType]);

  useEffect(() => {
    localStorage.setItem('bahiano_selected_month', selectedMonth);
  }, [selectedMonth]);

  useEffect(() => {
    localStorage.setItem('bahiano_selected_year', selectedYear);
  }, [selectedYear]);

  useEffect(() => {
    localStorage.setItem('bahiano_selected_day', selectedDay);
  }, [selectedDay]);

  useEffect(() => {
    localStorage.setItem('bahiano_selected_hour_range', selectedHourRange);
  }, [selectedHourRange]);

  useEffect(() => {
    localStorage.setItem('bahiano_custom_start_hour', String(customStartHour));
  }, [customStartHour]);

  useEffect(() => {
    localStorage.setItem('bahiano_custom_end_hour', String(customEndHour));
  }, [customEndHour]);

  // Toggle .dark class on document element for selector-based dark mode
  useEffect(() => {
    localStorage.setItem('bahiano_dark_mode', String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Sync transactions with localStorage and generate all expanded billing installments
  useEffect(() => {
    localStorage.setItem('bahiano_transactions', JSON.stringify(transactions));

    const expandedItems = transactions.flatMap(tx => generateBillingItems(tx));
    // Sort items chronologically by date
    expandedItems.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    setBillingItems(expandedItems);
  }, [transactions]);

  // Handle saving a new transaction
  const handleSaveTransaction = (newTxData: {
    name: string;
    category: string;
    paymentMethod: PaymentMethod;
    totalValue: number;
    installmentsCount: number;
    date: string;
    time: string;
  }) => {
    const newTx: Transaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      ...newTxData
    };
    setTransactions(prev => [newTx, ...prev]);

    // Automatically set view parameters to match the new transaction's date
    const itemMonth = newTxData.date.substring(0, 7);
    const itemYear = newTxData.date.substring(0, 4);
    setSelectedMonth(itemMonth);
    setSelectedYear(itemYear);
    setSelectedDay(newTxData.date);
  };

  // Handle deleting a transaction (cascades and deletes all installments)
  const handleDeleteTransaction = (originalId: string) => {
    setTransactions(prev => prev.filter(tx => tx.id !== originalId));
  };

  // 1. Calculate Dynamically Supported Month Selector Options
  const getAvailableMonths = (): string[] => {
    const monthsSet = new Set<string>();
    
    // Add current month plus nearby months to ensure safe filter state
    const currentActual = getActualCurrentMonthString();
    for (let i = -2; i <= 6; i++) {
      monthsSet.add(getFutureMonth(currentActual, i));
    }
    
    // Add any months from existing billing items so they never disappear
    billingItems.forEach(item => {
      monthsSet.add(item.billingMonth);
    });

    return Array.from(monthsSet).sort();
  };

  const availableMonths = getAvailableMonths();

  const getAvailableYears = (): string[] => {
    const yearsSet = new Set<string>();
    const currentYear = new Date().getFullYear();
    yearsSet.add(String(currentYear));
    yearsSet.add(String(currentYear - 1));
    yearsSet.add(String(currentYear + 1));
    
    billingItems.forEach(item => {
      const yr = item.billingMonth.substring(0, 4);
      if (yr) yearsSet.add(yr);
    });

    return Array.from(yearsSet).sort();
  };

  const availableYears = getAvailableYears();

  // 2. Metrics for Selected Period (Unified Period and Time Filter)
  const currentMonthItems = useMemo(() => {
    return billingItems.filter(item => {
      // 1. Calendar Granularity Filter
      let matchesCalendar = false;
      if (filterType === 'month') {
        matchesCalendar = item.billingMonth === selectedMonth;
      } else if (filterType === 'year') {
        matchesCalendar = item.billingMonth.startsWith(selectedYear) || item.date.startsWith(selectedYear);
      } else if (filterType === 'day') {
        matchesCalendar = item.date === selectedDay;
      }

      if (!matchesCalendar) return false;

      // 2. Time of day filter
      const itemTime = item.time || '12:00';
      const hour = parseInt(itemTime.split(':')[0], 10);

      if (selectedHourRange === 'all') {
        return true;
      } else if (selectedHourRange === 'morning') {
        return hour >= 6 && hour < 12;
      } else if (selectedHourRange === 'afternoon') {
        return hour >= 12 && hour < 18;
      } else if (selectedHourRange === 'evening') {
        return hour >= 18 && hour < 24;
      } else if (selectedHourRange === 'night') {
        return hour >= 0 && hour < 6;
      } else if (selectedHourRange === 'custom') {
        return hour >= customStartHour && hour <= customEndHour;
      }

      return true;
    });
  }, [billingItems, filterType, selectedMonth, selectedYear, selectedDay, selectedHourRange, customStartHour, customEndHour]);

  const totalSpent = currentMonthItems.reduce((acc, item) => acc + item.installmentValue, 0);

  // Gasto médio diário calculation based on active filter context
  const getDailyAverage = (): number => {
    if (totalSpent === 0) return 0;
    
    if (filterType === 'day') {
      return totalSpent;
    }
    if (filterType === 'year') {
      return totalSpent / 365;
    }
    
    // 'month'
    const parts = selectedMonth.split('-');
    const year = parseInt(parts[0], 10) || new Date().getFullYear();
    const month = parseInt(parts[1], 10) || (new Date().getMonth() + 1);
    const daysInMonth = new Date(year, month, 0).getDate();
    return totalSpent / daysInMonth;
  };

  // Top spending category
  const getTopCategory = (): { name: string; value: number } => {
    const catMap: Record<string, number> = {};
    currentMonthItems.forEach(item => {
      catMap[item.category] = (catMap[item.category] || 0) + item.installmentValue;
    });

    let topCat = 'Nenhuma';
    let topVal = 0;
    Object.entries(catMap).forEach(([cat, val]) => {
      if (val > topVal) {
        topVal = val;
        topCat = cat;
      }
    });

    return { name: topCat, value: topVal };
  };

  const dailyAverage = getDailyAverage();
  const topCategory = getTopCategory();

  // Previous Month Comparison for "Gastos Totais" Metric Card
  const previousMonthStr = useMemo(() => {
    const parts = selectedMonth.split('-');
    if (parts.length < 2) return selectedMonth;
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    let prevYear = year;
    let prevMonth = month - 1;
    if (prevMonth === 0) {
      prevMonth = 12;
      prevYear -= 1;
    }
    return `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
  }, [selectedMonth]);

  // Previous Day for "Gastos Totais" Metric Card in Daily view
  const previousDayStr = useMemo(() => {
    const parts = selectedDay.split('-');
    if (parts.length < 3) return selectedDay;
    const date = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    date.setDate(date.getDate() - 1);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [selectedDay]);

  // Previous Year for "Gastos Totais" Metric Card in Yearly view
  const previousYearStr = useMemo(() => {
    const yr = parseInt(selectedYear, 10);
    return isNaN(yr) ? selectedYear : String(yr - 1);
  }, [selectedYear]);

  // Unified Dynamic Comparison Data respecting Year/Month/Day filters
  const comparisonData = useMemo(() => {
    const today = new Date();
    const todayDay = today.getDate();
    
    // Auxiliary helper to get day of month from a date string (YYYY-MM-DD)
    const getDayFromDate = (dateStr: string): number => {
      const parts = dateStr.split('-');
      return parts.length >= 3 ? parseInt(parts[2], 10) : 15;
    };

    // Filters transactions for hourly matching if needed
    const filterHourly = (items: typeof billingItems) => {
      return items.filter(item => {
        const itemTime = item.time || '12:00';
        const hour = parseInt(itemTime.split(':')[0], 10);
        if (selectedHourRange === 'all') return true;
        if (selectedHourRange === 'morning') return hour >= 6 && hour < 12;
        if (selectedHourRange === 'afternoon') return hour >= 12 && hour < 18;
        if (selectedHourRange === 'evening') return hour >= 18 && hour < 24;
        if (selectedHourRange === 'night') return hour >= 0 && hour < 6;
        if (selectedHourRange === 'custom') return hour >= customStartHour && hour <= customEndHour;
        return true;
      });
    };

    let currentPeriodSpent = 0;
    let prevPeriodSpent = 0;
    let labelCurrent = 'Este Período';
    let labelPrev = 'Período Anterior';

    if (filterType === 'day') {
      labelCurrent = 'Hoje';
      labelPrev = 'Ontem';
      
      const curItems = filterHourly(billingItems.filter(item => item.date === selectedDay));
      currentPeriodSpent = curItems.reduce((acc, item) => acc + item.installmentValue, 0);

      const prevItems = filterHourly(billingItems.filter(item => item.date === previousDayStr));
      prevPeriodSpent = prevItems.reduce((acc, item) => acc + item.installmentValue, 0);
      
    } else if (filterType === 'year') {
      labelCurrent = `Ano ${selectedYear}`;
      labelPrev = `Ano ${previousYearStr}`;

      const curItems = filterHourly(billingItems.filter(item => item.billingMonth.startsWith(selectedYear) || item.date.startsWith(selectedYear)));
      currentPeriodSpent = curItems.reduce((acc, item) => acc + item.installmentValue, 0);

      const prevItems = filterHourly(billingItems.filter(item => item.billingMonth.startsWith(previousYearStr) || item.date.startsWith(previousYearStr)));
      prevPeriodSpent = prevItems.reduce((acc, item) => acc + item.installmentValue, 0);

    } else { // 'month'
      const currentRealMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
      const isCurrentMonth = selectedMonth === currentRealMonth;
      labelCurrent = 'Mês Atual';
      labelPrev = 'Mês Anterior';

      const curItemsAll = filterHourly(billingItems.filter(item => item.billingMonth === selectedMonth));
      curItemsAll.forEach(item => {
        const d = getDayFromDate(item.date);
        if (!isCurrentMonth || d <= todayDay) {
          currentPeriodSpent += item.installmentValue;
        }
      });

      const prevItemsAll = filterHourly(billingItems.filter(item => item.billingMonth === previousMonthStr));
      prevItemsAll.forEach(item => {
        const d = getDayFromDate(item.date);
        if (!isCurrentMonth || d <= todayDay) {
          prevPeriodSpent += item.installmentValue;
        }
      });
    }

    let percentageChange = 0;
    if (prevPeriodSpent > 0) {
      percentageChange = ((currentPeriodSpent - prevPeriodSpent) / prevPeriodSpent) * 100;
    } else if (currentPeriodSpent > 0) {
      percentageChange = 100;
    }

    const chartData = [
      {
        name: labelPrev,
        value: Math.round(prevPeriodSpent * 100) / 100,
        fill: '#94a3b8',
      },
      {
        name: labelCurrent,
        value: Math.round(currentPeriodSpent * 100) / 100,
        fill: percentageChange <= 0 ? '#10b981' : '#f43f5e',
      }
    ];

    return {
      currentPeriodSpent,
      prevPeriodSpent,
      percentageChange,
      chartData,
      todayDay
    };
  }, [
    filterType,
    selectedDay,
    selectedYear,
    selectedMonth,
    previousDayStr,
    previousYearStr,
    previousMonthStr,
    billingItems,
    selectedHourRange,
    customStartHour,
    customEndHour
  ]);

  // Dynamic helper for subtext inside "Gastos Totais" Card
  const getSpentSubtext = (): string => {
    let hourSuffix = '';
    if (selectedHourRange !== 'all') {
      if (selectedHourRange === 'morning') hourSuffix = ' (Manhã)';
      else if (selectedHourRange === 'afternoon') hourSuffix = ' (Tarde)';
      else if (selectedHourRange === 'evening') hourSuffix = ' (Noite)';
      else if (selectedHourRange === 'night') hourSuffix = ' (Madrugada)';
      else if (selectedHourRange === 'custom') hourSuffix = ` (${String(customStartHour).padStart(2, '0')}h-${String(customEndHour).padStart(2, '0')}h)`;
    }

    if (filterType === 'day') {
      const parts = selectedDay.split('-');
      const formattedDate = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : selectedDay;
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const isToday = selectedDay === todayStr;
      return isToday ? `Gastos de Hoje${hourSuffix}` : `Total do dia ${formattedDate}${hourSuffix}`;
    }
    
    if (filterType === 'year') {
      return `Total gasto no ano de ${selectedYear}${hourSuffix}`;
    }
    
    // Monthly
    const today = new Date();
    const currentRealMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const isCurrentMonth = selectedMonth === currentRealMonth;
    if (isCurrentMonth) {
      return `Acumulado até dia ${today.getDate()}${hourSuffix}`;
    }
    return `Total em ${formatMonthDisplay(selectedMonth)}${hourSuffix}`;
  };

  // Dynamic helper for subtext inside "Média Diária" Card
  const getAverageSubtext = (): string => {
    if (filterType === 'day') {
      return 'Referente a 1 único dia filtrado';
    }
    if (filterType === 'year') {
      return 'Média diária dividida por 365 dias';
    }
    return 'Média calculada sobre os dias do mês';
  };

  // Month formatter helper for soteropolitano layout (e.g., "Junho de 2026")
  const formatMonthDisplay = (monthStr: string): string => {
    const parts = monthStr.split('-');
    if (parts.length < 2) return monthStr;
    const year = parts[0];
    const monthIndex = parseInt(parts[1], 10) - 1;
    const monthsNames = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return `${monthsNames[monthIndex]} de ${year}`;
  };

  const getActivePeriodLabel = (): string => {
    let calendarLabel = '';
    if (filterType === 'month') {
      calendarLabel = formatMonthDisplay(selectedMonth);
    } else if (filterType === 'year') {
      calendarLabel = `Ano de ${selectedYear}`;
    } else if (filterType === 'day') {
      const dateParts = selectedDay.split('-');
      if (dateParts.length === 3) {
        calendarLabel = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
      } else {
        calendarLabel = selectedDay;
      }
    }

    let hourLabel = '';
    if (selectedHourRange === 'all') {
      hourLabel = 'Qualquer Horário';
    } else if (selectedHourRange === 'morning') {
      hourLabel = 'Manhã (06h às 12h)';
    } else if (selectedHourRange === 'afternoon') {
      hourLabel = 'Tarde (12h às 18h)';
    } else if (selectedHourRange === 'evening') {
      hourLabel = 'Noite (18h às 24h)';
    } else if (selectedHourRange === 'night') {
      hourLabel = 'Madrugada (00h às 06h)';
    } else if (selectedHourRange === 'custom') {
      hourLabel = `Horário Customizado (${String(customStartHour).padStart(2, '0')}h às ${String(customEndHour).padStart(2, '0')}h)`;
    }

    return `${calendarLabel} • ${hourLabel}`;
  };

  return (
    <>
      <div className="flex min-h-screen w-full bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 overflow-x-hidden transition-colors duration-300 print:hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 hidden md:flex flex-col shrink-0 transition-colors duration-300">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800">
          <h1 className="text-xl font-bold text-indigo-600 dark:text-indigo-400 tracking-tight font-display">
            Fluxo do Bahiano
          </h1>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 uppercase font-semibold tracking-wider font-display">
            Inteligência Financeira
          </p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`w-full text-left px-4 py-2.5 rounded-xl flex items-center gap-3 font-bold text-xs font-display transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/55 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Compass size={16} className={activeTab === 'dashboard' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'} />
            Dashboard
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('planning')}
            className={`w-full text-left px-4 py-2.5 rounded-xl flex items-center gap-3 font-bold text-xs font-display transition-all cursor-pointer ${
              activeTab === 'planning'
                ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/55 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Sparkles size={16} className={activeTab === 'planning' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'} />
            Projeções Futuras
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('goals')}
            className={`w-full text-left px-4 py-2.5 rounded-xl flex items-center gap-3 font-bold text-xs font-display transition-all cursor-pointer ${
              activeTab === 'goals'
                ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/55 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Target size={16} className={activeTab === 'goals' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'} />
            Limites & Metas
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('insights')}
            className={`w-full text-left px-4 py-2.5 rounded-xl flex items-center gap-3 font-bold text-xs font-display transition-all cursor-pointer ${
              activeTab === 'insights'
                ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/55 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Brain size={16} className={activeTab === 'insights' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'} />
            Análise & Insights
          </button>

          <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/60 space-y-1">
            <p className="text-[9px] font-extrabold text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest font-mono">
              Ações Rápidas
            </p>
            
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="w-full text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/55 px-4 py-2 rounded-xl flex items-center gap-3 font-semibold text-xs font-display transition-all cursor-pointer"
            >
              <PlusCircle size={16} className="text-emerald-500" />
              Novo Lançamento
            </button>

            <button
              type="button"
              onClick={() => exportToCSV(billingItems, selectedMonth, categoryBudgets)}
              className="w-full text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/55 px-4 py-2 rounded-xl flex items-center gap-3 font-semibold text-xs font-display transition-all cursor-pointer"
            >
              <FileSpreadsheet size={16} className="text-indigo-500" />
              Exportar Planilha
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/55 px-4 py-2 rounded-xl flex items-center gap-3 font-semibold text-xs font-display transition-all cursor-pointer"
            >
              <Printer size={16} className="text-rose-500" />
              Imprimir Relatório
            </button>

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="w-full text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/55 px-4 py-2 rounded-xl flex items-center gap-3 font-semibold text-xs font-display transition-all cursor-pointer"
            >
              {darkMode ? (
                <>
                  <Sun size={16} className="text-amber-500" />
                  <span>Modo Claro</span>
                </>
              ) : (
                <>
                  <Moon size={16} className="text-indigo-500" />
                  <span>Modo Escuro</span>
                </>
              )}
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800">
          <div className="bg-slate-950 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl p-4 text-white space-y-1">
            <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-extrabold tracking-wider font-mono">
              Gasto no Mês
            </p>
            <p className="text-xl font-black font-display text-amber-400">
              {formatCurrency(totalSpent)}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col p-6 md:p-8 overflow-y-auto w-full">
        {/* Header */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight font-display">
                Fluxo do Bahiano
              </h2>
              <span className="text-[10px] font-extrabold uppercase bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 rounded-full tracking-wider font-mono">
                Smart Dashboard
              </span>
            </div>
            <p className="text-slate-400 dark:text-slate-500 text-xs font-sans">
              Navegue suave! Dashboard inteligente com IA e projeções automáticas.
            </p>
          </div>

          <div className="grid grid-cols-12 gap-2 w-full sm:flex sm:items-center sm:gap-3 sm:w-auto">
            {/* Quick Toggle Button for theme */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? "Ativar Versão Clara" : "Ativar Versão Noturna"}
              className="col-span-2 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 shadow-xs transition-all cursor-pointer flex items-center justify-center shrink-0 min-h-[44px]"
            >
              {darkMode ? <Sun size={16} className="text-amber-500" /> : <Moon size={16} className="text-indigo-500" />}
            </button>

            {/* Date Filter Dropdown Popover */}
            <div className="col-span-5 relative">
              <button
                type="button"
                id="btn-date-filter"
                onClick={() => setShowDateFilters(!showDateFilters)}
                className={`w-full justify-center border px-3 py-3 rounded-xl text-xs font-bold shadow-xs flex items-center gap-2 transition-all cursor-pointer min-h-[44px] ${
                  showDateFilters
                    ? 'bg-indigo-600 border-indigo-600 text-white hover:bg-indigo-700'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                }`}
              >
                <Calendar size={14} className={showDateFilters ? 'text-white' : 'text-indigo-500'} />
                <span>Filtrar</span>
                <ChevronDown size={13} className={`transition-transform duration-200 ${showDateFilters ? 'rotate-180' : ''}`} />
              </button>

              {showDateFilters && (
                <>
                  {/* Backdrop for closing popover when clicking outside */}
                  <div 
                    className="fixed inset-0 z-40 cursor-default" 
                    onClick={() => setShowDateFilters(false)} 
                  />
                  
                  {/* Floating Date Filter Card */}
                  <div className="absolute right-0 sm:right-0 mt-2 w-[calc(100vw-2rem)] xs:w-80 sm:w-[420px] max-w-sm sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-5 z-50 flex flex-col gap-4 text-slate-800 dark:text-slate-100">
                    
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                      <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 font-display flex items-center gap-1.5">
                        <Filter size={13} className="text-indigo-500" />
                        Filtros de Período
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium font-mono">
                        Ajuste as datas e horários
                      </span>
                    </div>

                    {/* 1. Filter Type Toggles */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Tipo de Período:</span>
                      <div className="bg-slate-100 dark:bg-slate-950 p-1 rounded-xl flex gap-1">
                        <button
                          type="button"
                          onClick={() => setFilterType('month')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex-1 flex items-center justify-center gap-1 ${
                            filterType === 'month'
                              ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          <Calendar size={13} />
                          <span>Mensal</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFilterType('year')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex-1 flex items-center justify-center gap-1 ${
                            filterType === 'year'
                              ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          <CalendarRange size={13} />
                          <span>Anual</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFilterType('day')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex-1 flex items-center justify-center gap-1 ${
                            filterType === 'day'
                              ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          <Zap size={13} />
                          <span>Diário</span>
                        </button>
                      </div>
                    </div>

                    {/* 2. Calendar Selection Area */}
                    <div className="flex flex-col gap-1.5 bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800/40">
                      {filterType === 'month' && (
                        <div className="flex flex-col gap-1.5">
                          <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Escolha o Mês:</label>
                          <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 rounded-xl px-3 py-2 outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20"
                          >
                            {availableMonths.map(m => (
                              <option key={m} value={m}>{formatMonthDisplay(m)}</option>
                            ))}
                          </select>
                        </div>
                      )}

                      {filterType === 'year' && (
                        <div className="flex flex-col gap-1.5">
                          <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Escolha o Ano:</label>
                          <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 rounded-xl px-3 py-2 outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20"
                          >
                            {availableYears.map(yr => (
                              <option key={yr} value={yr}>Ano de {yr}</option>
                            ))}
                          </select>
                        </div>
                      )}

                      {filterType === 'day' && (
                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Escolha o Dia:</label>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="date"
                              value={selectedDay}
                              onChange={(e) => setSelectedDay(e.target.value)}
                              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const today = new Date();
                                  const y = today.getFullYear();
                                  const m = String(today.getMonth() + 1).padStart(2, '0');
                                  const d = String(today.getDate()).padStart(2, '0');
                                  setSelectedDay(`${y}-${m}-${d}`);
                                }}
                                className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold transition-all cursor-pointer"
                              >
                                Hoje
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const yesterday = new Date();
                                  yesterday.setDate(yesterday.getDate() - 1);
                                  const y = yesterday.getFullYear();
                                  const m = String(yesterday.getMonth() + 1).padStart(2, '0');
                                  const d = String(yesterday.getDate()).padStart(2, '0');
                                  setSelectedDay(`${y}-${m}-${d}`);
                                }}
                                className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold transition-all cursor-pointer"
                              >
                                Ontem
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 3. Hourly Filter Selector */}
                    <div className="flex flex-col gap-1.5 bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800/40">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Clock size={13} className="text-indigo-500" />
                        Filtro por Horário:
                      </span>
                      
                      <div className="flex flex-col gap-2">
                        <select
                          value={selectedHourRange}
                          onChange={(e) => setSelectedHourRange(e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 rounded-xl px-3 py-2 outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20"
                        >
                          <option value="all">Todo o Dia (24h)</option>
                          <option value="morning">Manhã (06h - 12h)</option>
                          <option value="afternoon">Tarde (12h - 18h)</option>
                          <option value="evening">Noite (18h - 00h)</option>
                          <option value="night">Madrugada (00h - 06h)</option>
                          <option value="custom">Ajuste Fino (Customizado)</option>
                        </select>

                        {selectedHourRange === 'custom' && (
                          <div className="flex items-center gap-2 justify-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 rounded-xl">
                            <span className="text-xs font-semibold text-slate-400">Das</span>
                            <input
                              type="number"
                              min="0"
                              max="23"
                              value={customStartHour}
                              onChange={(e) => setCustomStartHour(Math.max(0, Math.min(23, parseInt(e.target.value) || 0)))}
                              className="w-12 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-center text-slate-800 dark:text-slate-200 rounded-xl py-1.5 outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                            <span className="text-xs font-semibold text-slate-400">às</span>
                            <input
                              type="number"
                              min="0"
                              max="23"
                              value={customEndHour}
                              onChange={(e) => setCustomEndHour(Math.max(0, Math.min(23, parseInt(e.target.value) || 0)))}
                              className="w-12 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-center text-slate-800 dark:text-slate-200 rounded-xl py-1.5 outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                            <span className="text-xs font-bold text-slate-400">h</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Status / Apply */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                        {currentMonthItems.length} lançamentos encontrados
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowDateFilters(false)}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                      >
                        Aplicar Filtros
                      </button>
                    </div>

                  </div>
                </>
              )}
            </div>

            {/* Print button - 5 cols on mobile */}
            <button
              onClick={() => window.print()}
              className="col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 px-3 py-3 rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer min-h-[44px]"
            >
              <Printer size={14} className="text-slate-500 dark:text-slate-400" />
              <span>Imprimir</span>
            </button>

            {/* Novo Lançamento - 12 cols on mobile */}
            <button
              onClick={() => setIsModalOpen(true)}
              className="col-span-12 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3.5 rounded-xl text-xs font-bold shadow-lg shadow-indigo-100 dark:shadow-none flex items-center justify-center gap-2 transition-all cursor-pointer min-h-[44px]"
            >
              <PlusCircle size={15} />
              <span>Novo Lançamento</span>
            </button>
          </div>
        </header>

        {/* Compact Active Filter Badge Bar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl px-5 py-3.5 mb-6 shadow-xs flex items-center justify-between flex-wrap gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400 tracking-wider">Filtro Ativo:</span>
            <span className="font-extrabold uppercase bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-2.5 py-1 rounded-lg border border-indigo-100/30 dark:border-indigo-900/20 shadow-2xs">
              {getActivePeriodLabel()}
            </span>
          </div>
          <div className="text-slate-400 dark:text-slate-500 text-xs">
            Exibindo <span className="font-bold text-indigo-600 dark:text-indigo-400">{currentMonthItems.length}</span> de <span className="font-semibold text-slate-600 dark:text-slate-300">{billingItems.length}</span> parcelas/lançamentos
          </div>
        </div>

        {/* Mobile Horizontal Navigation Tabs */}
        <div className="flex md:hidden bg-slate-100 dark:bg-slate-900/60 p-1 rounded-2xl border border-slate-200/40 dark:border-slate-800/40 mb-6 overflow-x-auto gap-1 scrollbar-none shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-display transition-all cursor-pointer flex-1 text-center whitespace-nowrap flex items-center justify-center gap-1.5 ${
              activeTab === 'dashboard'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Compass size={14} />
            <span>Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('planning')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-display transition-all cursor-pointer flex-1 text-center whitespace-nowrap flex items-center justify-center gap-1.5 ${
              activeTab === 'planning'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Sparkles size={14} />
            <span>Projeções</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('goals')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-display transition-all cursor-pointer flex-1 text-center whitespace-nowrap flex items-center justify-center gap-1.5 ${
              activeTab === 'goals'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Target size={14} />
            <span>Metas</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('insights')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-display transition-all cursor-pointer flex-1 text-center whitespace-nowrap flex items-center justify-center gap-1.5 ${
              activeTab === 'insights'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Brain size={14} />
            <span>Insights</span>
          </button>
        </div>

        {/* Tab Switcher Body */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* Quick Helper Badge */}
            <div className="flex items-center gap-2 bg-indigo-50/60 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 px-4 py-2.5 rounded-2xl text-[11px] font-semibold max-w-max border border-indigo-100/40 dark:border-indigo-900/30">
              <span className="text-base">🎛️</span>
              <span>Dica: Arraste e solte as métricas ou as seções de gráficos e lançamentos para reorganizar seu painel!</span>
            </div>

            {/* Core Metrics Grid */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {metricCardOrder.map((cardId) => {
                if (cardId === 'spent') {
                  return (
                    <MetricCard
                      key="spent"
                      title="Gastos Totais"
                      value={formatCurrency(totalSpent)}
                      subtext={getSpentSubtext()}
                      icon={TrendingDown}
                      iconColor="text-rose-600"
                      iconBg="bg-rose-50 dark:bg-rose-950/20"
                      chartData={comparisonData.chartData}
                      percentageChange={comparisonData.percentageChange}
                      isDraggable={true}
                      onDragStart={(e) => handleMetricDragStart(e, 'spent')}
                      onDragOver={(e) => handleMetricDragOver(e, 'spent')}
                      onDragEnd={handleMetricDragEnd}
                      isDragging={draggedMetricId === 'spent'}
                    />
                  );
                }
                if (cardId === 'average') {
                  return (
                    <MetricCard
                      key="average"
                      title="Média Diária"
                      value={formatCurrency(dailyAverage)}
                      subtext={getAverageSubtext()}
                      icon={Activity}
                      iconColor="text-sky-600"
                      iconBg="bg-sky-50 dark:bg-sky-950/20"
                      isDraggable={true}
                      onDragStart={(e) => handleMetricDragStart(e, 'average')}
                      onDragOver={(e) => handleMetricDragOver(e, 'average')}
                      onDragEnd={handleMetricDragEnd}
                      isDragging={draggedMetricId === 'average'}
                    />
                  );
                }
                if (cardId === 'topCategory') {
                  return (
                    <MetricCard
                      key="topCategory"
                      title="Maior Categoria"
                      value={topCategory.name}
                      subtext={topCategory.value > 0 ? `Consumindo ${formatCurrency(topCategory.value)}` : 'Nenhum lançamento no período'}
                      icon={UtensilsCrossed}
                      iconColor="text-amber-600"
                      iconBg="bg-amber-50 dark:bg-amber-950/20"
                      isDraggable={true}
                      onDragStart={(e) => handleMetricDragStart(e, 'topCategory')}
                      onDragOver={(e) => handleMetricDragOver(e, 'topCategory')}
                      onDragEnd={handleMetricDragEnd}
                      isDragging={draggedMetricId === 'topCategory'}
                    />
                  );
                }
                return null;
              })}
            </section>

            <div className="grid grid-cols-1 gap-8">
              {dashboardBlockOrder.map((blockId) => {
                if (blockId === 'charts') {
                  return (
                    <motion.div
                      layout
                      key="charts"
                      draggable={true}
                      onDragStart={(e) => handleBlockDragStart(e, 'charts')}
                      onDragOver={(e) => handleBlockDragOver(e, 'charts')}
                      onDragEnd={handleBlockDragEnd}
                      className={`relative group bg-slate-50/40 dark:bg-slate-950/10 p-2.5 rounded-3xl transition-all duration-200 border border-transparent ${
                        draggedBlockId === 'charts' ? 'opacity-40 border-indigo-400 ring-2 ring-indigo-500/10' : ''
                      }`}
                    >
                      {/* Floating Grab Handle Info */}
                      <div className="absolute top-4 right-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1.5 bg-white dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400 px-2.5 py-1.5 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm cursor-grab active:cursor-grabbing">
                        <GripVertical size={12} className="text-slate-400" />
                        <span>Mudar Posição</span>
                      </div>
                      <FinanceCharts
                        currentMonthItems={currentMonthItems}
                        allBillingItems={billingItems}
                        selectedMonth={selectedMonth}
                        forcedTab="monthly"
                      />
                    </motion.div>
                  );
                }
                if (blockId === 'transactions') {
                  return (
                    <motion.div
                      layout
                      key="transactions"
                      draggable={true}
                      onDragStart={(e) => handleBlockDragStart(e, 'transactions')}
                      onDragOver={(e) => handleBlockDragOver(e, 'transactions')}
                      onDragEnd={handleBlockDragEnd}
                      className={`relative group bg-slate-50/40 dark:bg-slate-950/10 p-2.5 rounded-3xl transition-all duration-200 border border-transparent ${
                        draggedBlockId === 'transactions' ? 'opacity-40 border-indigo-400 ring-2 ring-indigo-500/10' : ''
                      }`}
                    >
                      {/* Floating Grab Handle Info */}
                      <div className="absolute top-4 right-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1.5 bg-white dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400 px-2.5 py-1.5 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm cursor-grab active:cursor-grabbing">
                        <GripVertical size={12} className="text-slate-400" />
                        <span>Mudar Posição</span>
                      </div>
                      <TransactionsList
                        billingItems={billingItems}
                        selectedMonth={selectedMonth}
                        onDeleteTransaction={handleDeleteTransaction}
                      />
                    </motion.div>
                  );
                }
                return null;
              })}
            </div>
          </div>
        )}

        {activeTab === 'planning' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6 rounded-3xl text-white shadow-md">
              <h3 className="text-lg font-bold font-display flex items-center gap-2">
                <span>🔮 Planejamento & Projeções Financeiras</span>
              </h3>
              <p className="text-xs text-indigo-100 mt-1 max-w-2xl">
                Planeje o caixa da sua empresa ou orçamento pessoal para os próximos 12 meses. O simulador projeta automaticamente o saldo acumulado levando em conta compras parceladas reais agendadas no sistema e suas estimativas.
              </p>
            </div>

            <FinanceCharts
              currentMonthItems={currentMonthItems}
              allBillingItems={billingItems}
              selectedMonth={selectedMonth}
              forcedTab="planning"
            />
          </div>
        )}

        {activeTab === 'goals' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6">
              <h3 className="text-base font-bold text-slate-800 dark:text-white font-display">
                🎯 Gestão de Limites & Metas de Gastos
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                Defina o teto máximo que você quer gastar no mês e acompanhe o progresso geral e por categoria para evitar sustos com a fatura.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-xs">
                <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4 font-mono">Meta Geral de Gastos</h4>
                <GoalGauge
                  totalSpent={totalSpent}
                  monthlyGoal={monthlyGoal}
                  onUpdateGoal={setMonthlyGoal}
                  selectedMonthName={getActivePeriodLabel()}
                />
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-xs">
                <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4 font-mono">Orçamentos por Categoria</h4>
                <CategoryBudgets
                  billingItems={currentMonthItems}
                  categoryBudgets={categoryBudgets}
                  onUpdateCategoryBudgets={setCategoryBudgets}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'insights' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl p-6">
              <h3 className="text-base font-bold text-slate-800 dark:text-white font-display">
                💡 Conselhos & Insights do Bahiano
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                Receba análises inteligentes geradas com base nos seus dados financeiros para otimizar suas contas e poupar dinheirinho com segurança.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-6">
                <InsightsPanel
                  billingItems={currentMonthItems}
                  currentMonth={selectedMonth}
                />

                <SmartSavingsTip
                  transactions={transactions}
                  categoryBudgets={categoryBudgets}
                />
              </div>

              <div className="lg:col-span-4 space-y-6">
                {/* Quick Education Card */}
                <div className="bg-indigo-900 dark:bg-slate-900 text-white p-6 rounded-3xl border dark:border-slate-800 shadow-xl shadow-indigo-100/50 dark:shadow-none space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🏝️</span>
                    <h5 className="font-bold text-sm text-indigo-100 dark:text-indigo-400 font-display">
                      Moqueca de Conselhos
                    </h5>
                  </div>
                  <p className="text-xs leading-relaxed text-indigo-200 dark:text-slate-300">
                    Lançou compra parcelada, meu rei? O sistema calcula automaticamente os vencimentos das próximas faturas e projeta pra você respirar suave e sem susto.
                  </p>
                  <div className="pt-2 border-t border-indigo-800 dark:border-slate-800 flex items-center justify-between text-[10px] text-indigo-300 dark:text-slate-500 font-bold">
                    <span>FLUXO DO BAHIANO</span>
                    <span>DESCOMPLICADO</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Slide-In Creation Modal */}
      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTransaction}
      />
    </div>

    {/* Dedicated Printable PDF Layout (Visible only when printing) */}
    <div className="hidden print:block bg-white text-black p-10 font-sans text-xs leading-relaxed max-w-4xl mx-auto space-y-6">
      {/* Header Block */}
      <div className="border-b-2 border-black pb-4 flex justify-between items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight uppercase">Fluxo do Bahiano</h1>
          <p className="text-[10px] uppercase font-mono tracking-wider text-slate-600">Relatório de Competência Financeira Mensal</p>
        </div>
        <div className="text-right">
          <p className="font-bold text-sm">{getActivePeriodLabel()}</p>
          <p className="text-[9px] text-slate-500">Gerado em: {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}</p>
        </div>
      </div>

      {/* Overview Metrics Grid */}
      <div className="grid grid-cols-4 gap-4 border border-black p-4 rounded-xl">
        <div className="space-y-1">
          <span className="text-[9px] uppercase font-bold tracking-wider text-slate-500">Gastos Totais</span>
          <p className="text-base font-black">{formatCurrency(totalSpent)}</p>
        </div>
        <div className="space-y-1 border-l border-slate-300 pl-4">
          <span className="text-[9px] uppercase font-bold tracking-wider text-slate-500">Média Diária</span>
          <p className="text-base font-black">{formatCurrency(dailyAverage)}</p>
        </div>
        <div className="space-y-1 border-l border-slate-300 pl-4">
          <span className="text-[9px] uppercase font-bold tracking-wider text-slate-500">Maior Gasto</span>
          <p className="text-base font-black">{topCategory.name}</p>
        </div>
        <div className="space-y-1 border-l border-slate-300 pl-4">
          <span className="text-[9px] uppercase font-bold tracking-wider text-slate-500">Lançamentos</span>
          <p className="text-base font-black">{currentMonthItems.length} itens</p>
        </div>
      </div>

      {/* Category Budget Breakdown Table */}
      <div className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-1">🎯 Resumo por Categoria & Controle de Limites</h2>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-black text-[10px] uppercase font-mono text-slate-600 font-bold">
              <th className="py-2">Categoria</th>
              <th className="py-2 text-right">Gasto Realizado</th>
              <th className="py-2 text-right">Orçamento Definido</th>
              <th className="py-2 text-right">Utilização (%)</th>
              <th className="py-2 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {Object.keys(categoryBudgets).map((cat) => {
              const limit = categoryBudgets[cat] || 0;
              const spent = currentMonthItems
                .filter((item) => item.category === cat)
                .reduce((sum, item) => sum + item.installmentValue, 0);
              const percent = limit > 0 ? (spent / limit) * 100 : 0;
              
              if (spent === 0 && limit === 0) return null;

              return (
                <tr key={cat} className="border-b border-slate-200 text-xs">
                  <td className="py-1.5 font-semibold">{cat}</td>
                  <td className="py-1.5 text-right">{formatCurrency(spent)}</td>
                  <td className="py-1.5 text-right">{limit > 0 ? formatCurrency(limit) : 'Sem Limite'}</td>
                  <td className="py-1.5 text-right">{limit > 0 ? `${percent.toFixed(1)}%` : '-'}</td>
                  <td className="py-1.5 text-right font-mono font-bold">
                    {limit > 0 ? (spent > limit ? '🚨 EXCEDIDO' : '✅ DENTRO') : 'S/ METAS'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Detailed Transactions Table */}
      <div className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-1">📋 Histórico de Lançamentos do Período</h2>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-black text-[10px] uppercase font-mono text-slate-600 font-bold">
              <th className="py-2">Data</th>
              <th className="py-2">Lançamento / Descrição</th>
              <th className="py-2">Categoria</th>
              <th className="py-2">Meio de Pagamento</th>
              <th className="py-2 text-right">Valor Competência</th>
              <th className="py-2 text-right">Parcelas</th>
            </tr>
          </thead>
          <tbody>
            {currentMonthItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-4 text-center text-slate-400">Nenhum lançamento registrado para esta competência.</td>
              </tr>
            ) : (
              currentMonthItems.map((item) => (
                <tr key={item.id} className="border-b border-slate-200 text-xs">
                  <td className="py-1.5 font-mono">{new Date(item.date).toLocaleDateString('pt-BR')}</td>
                  <td className="py-1.5">{item.name}</td>
                  <td className="py-1.5">{item.category}</td>
                  <td className="py-1.5 text-[11px]">
                    {item.paymentMethod === 'PIX' ? 'PIX' :
                     item.paymentMethod === 'DEBIT' ? 'Cartão Débito' :
                     item.paymentMethod === 'CREDIT_CASH' ? 'Crédito à Vista' : 'Crédito Parcelado'}
                  </td>
                  <td className="py-1.5 text-right font-semibold">{formatCurrency(item.installmentValue)}</td>
                  <td className="py-1.5 text-right font-mono text-[11px]">
                    {item.installmentsCount > 1 ? `${item.installmentIndex}/${item.installmentsCount}` : 'À Vista'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer/Signatures */}
      <div className="pt-8 flex justify-between items-end text-[10px] text-slate-500 font-sans">
        <div>
          <p className="font-bold">FLUXO DO BAHIANO INTELIGÊNCIA FINANCEIRA</p>
          <p>Moqueca de conselhos e cálculos suaves. Arquive com responsabilidade.</p>
        </div>
        <div className="w-64 text-center border-t border-black pt-4">
          <p className="font-mono text-[9px] uppercase tracking-wider text-slate-700">Assinatura / Visto do Gestor</p>
        </div>
      </div>
    </div>
  </>
  );
}
