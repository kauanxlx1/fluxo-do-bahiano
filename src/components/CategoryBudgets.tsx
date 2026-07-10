import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PiggyBank, 
  Settings2, 
  Check, 
  X, 
  UtensilsCrossed, 
  Smile, 
  Car, 
  Tv, 
  Home, 
  Heart, 
  GraduationCap, 
  HelpCircle,
  AlertTriangle,
  TrendingUp
} from 'lucide-react';
import { BillingItem } from '../types';
import { formatCurrency } from '../utils/finance';

interface CategoryBudgetsProps {
  billingItems: BillingItem[];
  categoryBudgets: Record<string, number>;
  onUpdateCategoryBudgets: (budgets: Record<string, number>) => void;
}

const CATEGORY_ICONS: Record<string, React.ComponentType<any>> = {
  'Alimentação': UtensilsCrossed,
  'Lazer': Smile,
  'Transporte': Car,
  'Assinaturas': Tv,
  'Moradia': Home,
  'Saúde': Heart,
  'Educação': GraduationCap,
  'Outros': HelpCircle,
};

const CATEGORY_COLORS: Record<string, { bg: string; text: string; fill: string; border: string }> = {
  'Alimentação': { bg: 'bg-emerald-50 dark:bg-emerald-950/20', text: 'text-emerald-700 dark:text-emerald-400', fill: 'bg-emerald-500', border: 'border-emerald-100 dark:border-emerald-900/30' },
  'Lazer': { bg: 'bg-amber-50 dark:bg-amber-950/20', text: 'text-amber-700 dark:text-amber-400', fill: 'bg-amber-500', border: 'border-amber-100 dark:border-amber-900/30' },
  'Transporte': { bg: 'bg-sky-50 dark:bg-sky-950/20', text: 'text-sky-700 dark:text-sky-400', fill: 'bg-sky-500', border: 'border-sky-100 dark:border-sky-900/30' },
  'Assinaturas': { bg: 'bg-indigo-50 dark:bg-indigo-950/20', text: 'text-indigo-700 dark:text-indigo-400', fill: 'bg-indigo-500', border: 'border-indigo-100 dark:border-indigo-900/30' },
  'Moradia': { bg: 'bg-rose-50 dark:bg-rose-950/20', text: 'text-rose-700 dark:text-rose-400', fill: 'bg-rose-500', border: 'border-rose-100 dark:border-rose-900/30' },
  'Saúde': { bg: 'bg-pink-50 dark:bg-pink-950/20', text: 'text-pink-700 dark:text-pink-400', fill: 'bg-pink-500', border: 'border-pink-100 dark:border-pink-900/30' },
  'Educação': { bg: 'bg-teal-50 dark:bg-teal-950/20', text: 'text-teal-700 dark:text-teal-400', fill: 'bg-teal-500', border: 'border-teal-100 dark:border-teal-900/30' },
  'Outros': { bg: 'bg-slate-50 dark:bg-slate-800/40', text: 'text-slate-700 dark:text-slate-300', fill: 'bg-slate-500', border: 'border-slate-200 dark:border-slate-700' },
};

export const CategoryBudgets: React.FC<CategoryBudgetsProps> = ({
  billingItems,
  categoryBudgets,
  onUpdateCategoryBudgets,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempBudgets, setTempBudgets] = useState<Record<string, string>>({});

  // Compute total spending per category in current selection
  const spendingByCategory = React.useMemo(() => {
    const summary: Record<string, number> = {};
    
    // Initialize standard categories with 0
    Object.keys(CATEGORY_ICONS).forEach(cat => {
      summary[cat] = 0;
    });

    billingItems.forEach(item => {
      // Aggregate into appropriate category
      const cat = item.category;
      if (summary[cat] !== undefined) {
        summary[cat] += item.installmentValue;
      } else {
        summary['Outros'] = (summary['Outros'] || 0) + item.installmentValue;
      }
    });

    return summary;
  }, [billingItems]);

  const handleStartEditing = () => {
    const currentTemp: Record<string, string> = {};
    Object.keys(CATEGORY_ICONS).forEach(cat => {
      currentTemp[cat] = (categoryBudgets[cat] || 0).toString();
    });
    setTempBudgets(currentTemp);
    setIsEditing(true);
  };

  const handleSave = () => {
    const updated: Record<string, number> = {};
    let hasError = false;

    Object.keys(CATEGORY_ICONS).forEach(cat => {
      const val = parseFloat(tempBudgets[cat] || '0');
      if (isNaN(val) || val < 0) {
        hasError = true;
      } else {
        updated[cat] = val;
      }
    });

    if (hasError) {
      alert('Por favor, insira valores numéricos válidos e maiores ou iguais a zero.');
      return;
    }

    onUpdateCategoryBudgets(updated);
    setIsEditing(false);
  };

  const handleResetDefaults = () => {
    if (confirm('Deseja redefinir todos os limites de orçamento para os valores padrões?')) {
      const defaults = {
        'Alimentação': 800,
        'Lazer': 500,
        'Transporte': 300,
        'Assinaturas': 150,
        'Moradia': 1500,
        'Saúde': 400,
        'Educação': 600,
        'Outros': 300,
      };
      onUpdateCategoryBudgets(defaults);
      const temp: Record<string, string> = {};
      Object.entries(defaults).forEach(([k, v]) => {
        temp[k] = v.toString();
      });
      setTempBudgets(temp);
    }
  };

  // Find categories where spending has reached or exceeded 90% of the set budget
  const criticalCategories = React.useMemo(() => {
    return Object.keys(CATEGORY_ICONS).filter(cat => {
      const spent = spendingByCategory[cat] || 0;
      const limit = categoryBudgets[cat] || 0;
      return limit > 0 && (spent / limit) >= 0.9;
    });
  }, [spendingByCategory, categoryBudgets]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5 transition-colors duration-300">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">📊</span>
          <div className="space-y-0.5">
            <h4 className="text-base font-bold text-slate-800 dark:text-white tracking-tight font-display">
              Orçamento por Categoria
            </h4>
            <p className="text-xs text-slate-400 dark:text-slate-500 font-sans">
              Monitore os limites e controle os excessos
            </p>
          </div>
        </div>

        {!isEditing ? (
          <button
            onClick={handleStartEditing}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-semibold font-display flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-100 dark:border-slate-800"
          >
            <Settings2 size={13} />
            <span>Limites</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleSave}
              className="p-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
              title="Salvar alterações"
            >
              <Check size={14} />
            </button>
            <button
              onClick={() => setIsEditing(false)}
              className="p-1.5 bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
              title="Cancelar"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Critical Budget Alert Banner */}
      {criticalCategories.length > 0 && !isEditing && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 rounded-2xl flex items-start gap-2.5 animate-pulse shadow-[0_0_12px_rgba(239,68,68,0.06)]"
        >
          <div className="p-1 bg-rose-500 text-white rounded-lg shrink-0 mt-0.5">
            <AlertTriangle size={14} className="stroke-[2.5]" />
          </div>
          <div className="space-y-0.5">
            <h5 className="text-xs font-black text-rose-800 dark:text-rose-400 font-display uppercase tracking-wider">
              Limite Crítico Ultrapassado!
            </h5>
            <p className="text-[11px] text-rose-600 dark:text-rose-400 font-sans leading-relaxed">
              Você atingiu ou superou 90% do orçamento em: <span className="font-extrabold">{criticalCategories.join(', ')}</span>.
            </p>
          </div>
        </motion.div>
      )}

      {/* Editor view / Progress bars list */}
      <AnimatePresence mode="wait">
        {isEditing ? (
          <motion.div
            key="editor-panel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-3 bg-slate-50/50 dark:bg-slate-950/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800"
          >
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-mono">
                Categoria
              </span>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-mono">
                Limite (R$)
              </span>
            </div>

            <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
              {Object.keys(CATEGORY_ICONS).map(cat => {
                const Icon = CATEGORY_ICONS[cat];
                const colors = CATEGORY_COLORS[cat];
                return (
                  <div key={cat} className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg ${colors.bg} ${colors.text}`}>
                        <Icon size={14} />
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 font-display">
                        {cat}
                      </span>
                    </div>

                    <div className="relative max-w-[120px] w-full">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                        R$
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="50"
                        value={tempBudgets[cat] || ''}
                        onChange={(e) => setTempBudgets({ ...tempBudgets, [cat]: e.target.value })}
                        className="w-full text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-lg pl-7 pr-2.5 py-1 text-xs font-bold font-mono text-slate-800 dark:text-slate-100 outline-none transition-all"
                        placeholder="Ex: 500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="text-[10px] text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400 underline font-semibold cursor-pointer"
              >
                Padrões de Fábrica
              </button>
              <button
                onClick={handleSave}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
              >
                Salvar Orçamentos
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="comparison-bars"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {Object.keys(CATEGORY_ICONS).map(cat => {
              const Icon = CATEGORY_ICONS[cat];
              const colors = CATEGORY_COLORS[cat];
              const spent = spendingByCategory[cat] || 0;
              const limit = categoryBudgets[cat] || 0;
              
              // Calculate proportion
              const percentage = limit > 0 ? (spent / limit) * 100 : 0;
              const isOverLimit = limit > 0 && spent > limit;
              const isNearLimit = limit > 0 && percentage >= 90;

              // Progress bar fill color logic
              let progressColorClass = colors.fill;
              if (limit > 0) {
                if (percentage >= 100) {
                  progressColorClass = 'bg-rose-500 dark:bg-rose-600 animate-pulse';
                } else if (percentage >= 75) {
                  progressColorClass = 'bg-amber-500 dark:bg-amber-600';
                }
              }

              return (
                <div 
                  key={cat} 
                  className={`space-y-1.5 group p-2 rounded-2xl transition-all duration-300 ${
                    isNearLimit 
                      ? 'bg-rose-50/20 dark:bg-rose-950/5 border border-rose-100/60 dark:border-rose-900/20 ring-1 ring-rose-500/20 shadow-[0_0_12px_rgba(239,68,68,0.06)] animate-[pulse_3.5s_infinite]' 
                      : 'border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    {/* Category Title & Icon */}
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg ${colors.bg} ${colors.text} border ${colors.border} transition-transform group-hover:scale-105 duration-200 relative ${isNearLimit ? 'ring-1.5 ring-rose-500 ring-offset-1 dark:ring-offset-slate-900' : ''}`}>
                        <Icon size={12} />
                        {isNearLimit && (
                          <span className="absolute -top-1 -right-1 bg-rose-600 text-white rounded-full p-0.5 shadow-sm flex items-center justify-center">
                            <AlertTriangle size={7} className="stroke-[3.5]" />
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-700 dark:text-slate-300 font-display">
                          {cat}
                        </span>
                        {isNearLimit && (
                          <span className="text-[9px] text-rose-600 dark:text-rose-400 font-extrabold bg-rose-50 dark:bg-rose-950/40 px-1.5 py-0.5 rounded-md border border-rose-100 dark:border-rose-900/30 animate-pulse font-display tracking-tight uppercase">
                            {percentage >= 100 ? 'Excedido' : 'Crítico'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Numeric Values */}
                    <div className="flex items-center gap-1.5 font-mono text-[11px]">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {formatCurrency(spent)}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">/</span>
                      {limit > 0 ? (
                        <span className="text-slate-400 dark:text-slate-500 font-medium">
                          {formatCurrency(limit)}
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-600 text-[9px] font-semibold italic">
                          Sem limite
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Horizontal Bar Chart (Gauge-like progress indicator) */}
                  {limit > 0 ? (
                    <div className="space-y-1">
                      <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden relative">
                        <motion.div
                          className={`h-full rounded-full ${progressColorClass}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, percentage)}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                        />
                      </div>
                      
                      {/* Detailed text warnings & percentages */}
                      <div className="flex justify-between items-center px-0.5">
                        <span className={`text-[9px] font-bold font-mono ${isNearLimit ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400 dark:text-slate-500'}`}>
                          {percentage.toFixed(0)}% utilizado
                        </span>
                        
                        {isOverLimit && (
                          <span className="flex items-center gap-1 text-[9px] font-black text-rose-600 dark:text-rose-400 animate-pulse font-display uppercase tracking-wider">
                            <AlertTriangle size={9} />
                            Excedeu {formatCurrency(spent - limit)}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Dotted trace for categories without any budget setup */
                    <div className="w-full border-t border-dashed border-slate-200 dark:border-slate-800/80 h-1.5" />
                  )}
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
