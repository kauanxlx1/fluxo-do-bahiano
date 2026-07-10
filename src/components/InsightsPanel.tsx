import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, AlertTriangle, CheckCircle, Info, RefreshCw, HelpCircle } from 'lucide-react';
import { BillingItem, GeminiInsight } from '../types';

interface InsightsPanelProps {
  billingItems: BillingItem[];
  currentMonth: string;
}

export const InsightsPanel: React.FC<InsightsPanelProps> = ({
  billingItems,
  currentMonth,
}) => {
  const [insights, setInsights] = useState<GeminiInsight[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);

  const fetchInsights = async () => {
    setIsLoading(true);
    setError(false);
    try {
      const res = await fetch('/api/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ billingItems, currentMonth }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.insights && Array.isArray(data.insights)) {
          setInsights(data.insights);
          setIsLoading(false);
          return;
        }
      }
      throw new Error('Failed to fetch standard JSON response');
    } catch (err) {
      console.error('Error fetching insights:', err);
      setError(true);
      // Fallback local calculations in case server fails
      generateLocalInsights();
    } finally {
      setIsLoading(false);
    }
  };

  const generateLocalInsights = () => {
    const totalSpent = billingItems.reduce((acc, item) => acc + item.installmentValue, 0);
    const localInsights: GeminiInsight[] = [];

    if (totalSpent === 0) {
      localInsights.push({
        type: 'info',
        title: 'Bora começar, meu rei?',
        message: 'Ainda não identifiquei nenhum gasto listado para esse mês. Lança as contas no painel para vermos o fluxo!',
        suggestedAction: 'Clique no botão "Novo Lançamento" acima.'
      });
    } else {
      // Look at credit parcel ratio
      const creditParcelValue = billingItems
        .filter(item => item.paymentMethod === 'CREDIT_PARCEL')
        .reduce((acc, item) => acc + item.installmentValue, 0);

      const creditRatio = creditParcelValue / totalSpent;
      if (creditRatio > 0.4) {
        localInsights.push({
          type: 'danger',
          title: 'Crédito parcelado tá pesado!',
          message: `Oxente! As parcelas representam ${(creditRatio * 100).toFixed(0)}% do seu orçamento desse mês. Parcela acumulada vira um peso nas costas pro seu futuro financeiro!`,
          suggestedAction: 'Dê uma maneirada nas compras parceladas de cartão e use mais PIX.'
        });
      }

      // Check top categories
      const catTotals: Record<string, number> = {};
      billingItems.forEach(item => {
        catTotals[item.category] = (catTotals[item.category] || 0) + item.installmentValue;
      });

      let topCat = '';
      let topVal = 0;
      Object.entries(catTotals).forEach(([cat, val]) => {
        if (val > topVal) {
          topVal = val;
          topCat = cat;
        }
      });

      if (topCat && (topVal / totalSpent) > 0.45) {
        localInsights.push({
          type: 'warning',
          title: `Alerta vermelho de gasto em ${topCat}!`,
          message: `A categoria "${topCat}" tá concentrando mais de 45% do seu orçamento. Você já gastou R$ ${topVal.toFixed(2)} aqui nesse mês. Desse jeito o bolso fica apertado!`,
          suggestedAction: 'Tente limitar as saídas e compras supérfluas nos próximos dias.'
        });
      }

      if (localInsights.length === 0) {
        localInsights.push({
          type: 'success',
          title: 'Tudo suave na nave, parceiro!',
          message: 'Seu fluxo financeiro tá tranquilo e favorável neste mês. Continue registrando tudo certinho para manter essa paz de espírito!',
          suggestedAction: 'Que tal direcionar uma moedinha para sua poupança de investimentos?'
        });
      }
    }

    setInsights(localInsights);
  };

  // Trigger whenever items change or month shifts
  useEffect(() => {
    fetchInsights();
  }, [billingItems, currentMonth]);

  const getInsightStyle = (type: GeminiInsight['type']) => {
    switch (type) {
      case 'danger':
        return {
          bg: 'bg-rose-50/75 dark:bg-rose-950/15 border-rose-100 dark:border-rose-900/30',
          text: 'text-rose-900 dark:text-rose-300',
          title: 'text-rose-950 dark:text-rose-200',
          iconColor: 'text-rose-500 dark:text-rose-400',
          badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
          icon: AlertTriangle,
        };
      case 'warning':
        return {
          bg: 'bg-amber-50/75 dark:bg-amber-950/15 border-amber-100 dark:border-amber-900/30',
          text: 'text-amber-900 dark:text-amber-300',
          title: 'text-amber-950 dark:text-amber-200',
          iconColor: 'text-amber-600 dark:text-amber-400',
          badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
          icon: AlertTriangle,
        };
      case 'success':
        return {
          bg: 'bg-emerald-50/75 dark:bg-emerald-950/15 border-emerald-100 dark:border-emerald-900/30',
          text: 'text-emerald-900 dark:text-emerald-300',
          title: 'text-emerald-950 dark:text-emerald-200',
          iconColor: 'text-emerald-500 dark:text-emerald-400',
          badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
          icon: CheckCircle,
        };
      case 'info':
      default:
        return {
          bg: 'bg-slate-50/80 dark:bg-slate-850/50 border-slate-100 dark:border-slate-800',
          text: 'text-slate-700 dark:text-slate-300',
          title: 'text-slate-900 dark:text-slate-100',
          iconColor: 'text-slate-500 dark:text-slate-400',
          badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
          icon: Info,
        };
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">🏝️</span>
          <h4 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight font-display">
            Mentoria &amp; Insights do Bahiano
          </h4>
        </div>
        <button
          onClick={fetchInsights}
          disabled={isLoading}
          className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 rounded-lg transition-colors border border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer"
          title="Recalcular conselhos"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </div>

      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="py-12 flex flex-col items-center justify-center gap-3 text-slate-400 dark:text-slate-500"
          >
            <LoaderIcon className="w-8 h-8 animate-spin text-indigo-600 dark:text-indigo-400" />
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 font-display animate-pulse">
              Bahiano tá puxando as contas na calculadora...
            </p>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            {insights.map((insight, idx) => {
              const styles = getInsightStyle(insight.type);
              const Icon = styles.icon;

              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className={`border rounded-xl p-4 flex gap-3.5 items-start ${styles.bg} transition-all duration-200 hover:-translate-y-0.5`}
                >
                  <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800 shadow-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center justify-center shrink-0 border border-slate-100 dark:border-slate-700">
                    <Icon size={16} className={styles.iconColor} />
                  </div>
                  <div className="space-y-1 flex-1">
                    <h5 className={`font-bold text-sm tracking-tight font-display ${styles.title}`}>
                      {insight.title}
                    </h5>
                    <p className={`text-xs leading-relaxed font-sans ${styles.text}`}>
                      {insight.message}
                    </p>
                    {insight.suggestedAction && (
                      <div className="pt-2 flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-extrabold uppercase bg-white/90 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded font-mono">
                          Recomendação
                        </span>
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          {insight.suggestedAction}
                        </span>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const LoaderIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);
