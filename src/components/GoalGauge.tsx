import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Target, Edit2, Check, X, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../utils/finance';

interface GoalGaugeProps {
  totalSpent: number;
  monthlyGoal: number;
  onUpdateGoal: (newGoal: number) => void;
  selectedMonthName: string;
}

export function GoalGauge({ totalSpent, monthlyGoal, onUpdateGoal, selectedMonthName }: GoalGaugeProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState(monthlyGoal.toString());
  const [error, setError] = useState('');

  const percentage = monthlyGoal > 0 ? (totalSpent / monthlyGoal) * 100 : 0;
  const isOverLimit = totalSpent > monthlyGoal;

  // Gauge dimensions
  const radius = 50;
  const strokeWidth = 8;
  const circumference = Math.PI * radius; // Semi-circle circumference
  const strokeDashoffset = Math.max(0, circumference - (Math.min(100, percentage) / 100) * circumference);

  // Bahiano custom advice based on percentage
  const getBahianoAdvice = () => {
    if (totalSpent === 0) {
      return "Nenhum gasto ainda, meu rei! Tá mais sossegado que folha na brisa.";
    }
    if (percentage < 40) {
      return "Tá sobrando moqueca, meu rei! Gastos sob controle, continue nessa calmaria.";
    }
    if (percentage < 75) {
      return "Navegando em águas tranquilas, mas não se distraia com a paisagem, viu?";
    }
    if (percentage < 90) {
      return "Fique esperto! A maré do cartão tá subindo rápido. Pise leve no acelerador.";
    }
    if (percentage <= 100) {
      return "No limite da tolerância! Uma água de coco a mais e a conta azeda!";
    }
    return "Vixe! Estourou a barraca! Agora é segurar o choro e apertar os cintos.";
  };

  // Color helper based on percentage
  const getThemeColors = () => {
    if (percentage < 75) {
      return {
        text: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-950/20',
        border: 'border-emerald-100 dark:border-emerald-900/30',
        stroke: '#10b981', // emerald-500
        trail: 'rgba(16, 185, 129, 0.1)',
      };
    }
    if (percentage <= 100) {
      return {
        text: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-950/20',
        border: 'border-amber-100 dark:border-amber-900/30',
        stroke: '#f59e0b', // amber-500
        trail: 'rgba(245, 158, 11, 0.1)',
      };
    }
    return {
      text: 'text-rose-600 dark:text-rose-400',
      bg: 'bg-rose-50 dark:bg-rose-950/20',
      border: 'border-rose-100 dark:border-rose-900/30',
      stroke: '#f43f5e', // rose-500
      trail: 'rgba(244, 63, 94, 0.1)',
    };
  };

  const colors = getThemeColors();

  const handleSave = () => {
    const value = parseFloat(inputValue);
    if (isNaN(value) || value <= 0) {
      setError('Insira um valor maior que zero!');
      return;
    }
    setError('');
    onUpdateGoal(value);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setInputValue(monthlyGoal.toString());
      setError('');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5 transition-colors duration-300">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">🎯</span>
          <div className="space-y-0.5">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight font-display">
              Meta Mensal de Gastos
            </h4>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-sans">
              Limite ideal de despesas para {selectedMonthName}
            </p>
          </div>
        </div>

        {!isEditing && (
          <button
            onClick={() => {
              setInputValue(monthlyGoal.toString());
              setIsEditing(true);
            }}
            className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 rounded-lg transition-colors cursor-pointer"
            title="Editar meta"
          >
            <Edit2 size={13} />
          </button>
        )}
      </div>

      {/* Goal Configuration Form Inline */}
      {isEditing ? (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2 bg-slate-50 dark:bg-slate-950/50 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800/80"
        >
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                R$
              </span>
              <input
                type="number"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 rounded-xl pl-9 pr-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 outline-none transition-all"
                placeholder="Meta (ex: 3000)"
                autoFocus
              />
            </div>
            <button
              onClick={handleSave}
              className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors cursor-pointer flex items-center justify-center shrink-0"
              title="Salvar"
            >
              <Check size={14} />
            </button>
            <button
              onClick={() => {
                setIsEditing(false);
                setInputValue(monthlyGoal.toString());
                setError('');
              }}
              className="p-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-xl transition-colors cursor-pointer flex items-center justify-center shrink-0"
              title="Cancelar"
            >
              <X size={14} />
            </button>
          </div>
          {error && <p className="text-[10px] text-rose-500 font-semibold">{error}</p>}
          <p className="text-[10px] text-slate-400">
            Aperte <kbd className="bg-slate-100 dark:bg-slate-800 px-1 rounded">Enter</kbd> para salvar ou <kbd className="bg-slate-100 dark:bg-slate-800 px-1 rounded">Esc</kbd> para sair.
          </p>
        </motion.div>
      ) : (
        <div className="flex flex-col items-center justify-center space-y-4 pt-1">
          {/* SVG Gauge Visual */}
          <div className="relative w-40 h-24 flex items-center justify-center">
            <svg viewBox="0 0 120 70" className="w-full h-full">
              {/* Outer track background */}
              <path
                d="M 10 60 A 50 50 0 0 1 110 60"
                fill="none"
                className="stroke-slate-100 dark:stroke-slate-800"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
              />
              {/* Colored trail background */}
              <path
                d="M 10 60 A 50 50 0 0 1 110 60"
                fill="none"
                stroke={colors.trail}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
              />
              {/* Dynamic filled arc path */}
              <motion.path
                d="M 10 60 A 50 50 0 0 1 110 60"
                fill="none"
                stroke={colors.stroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </svg>

            {/* Inner text values */}
            <div className="absolute inset-0 flex flex-col items-center justify-end pb-1 space-y-0.5">
              <span className={`text-2xl font-black font-display tracking-tight leading-none ${colors.text}`}>
                {percentage.toFixed(0)}%
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Utilizado
              </span>
            </div>
          </div>

          {/* Quick Metrics Comparison */}
          <div className="w-full grid grid-cols-2 gap-4 text-center border-t border-slate-50 dark:border-slate-800/60 pt-4">
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display block">
                Total Gasto
              </span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100 font-mono">
                {formatCurrency(totalSpent)}
              </span>
            </div>
            <div className="space-y-0.5 border-l border-slate-50 dark:border-slate-800/60">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display block">
                Meta Limite
              </span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100 font-mono">
                {formatCurrency(monthlyGoal)}
              </span>
            </div>
          </div>

          {/* Warning / Status Badge */}
          <div className={`w-full p-3 rounded-2xl border ${colors.bg} ${colors.border} flex items-start gap-2.5`}>
            {isOverLimit ? (
              <AlertCircle size={15} className="text-rose-500 shrink-0 mt-0.5" />
            ) : (
              <Target size={15} className={`${colors.text} shrink-0 mt-0.5`} />
            )}
            <div className="space-y-1">
              <p className={`text-xs font-semibold leading-snug ${colors.text}`}>
                {isOverLimit ? (
                  <>Passou do limite em <span className="font-bold font-mono">{formatCurrency(totalSpent - monthlyGoal)}</span>!</>
                ) : (
                  <>Ainda restam <span className="font-bold font-mono">{formatCurrency(monthlyGoal - totalSpent)}</span> livres!</>
                )}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed italic">
                "{getBahianoAdvice()}"
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
