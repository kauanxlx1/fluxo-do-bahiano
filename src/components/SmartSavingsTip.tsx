import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  TrendingDown, 
  Coins, 
  ArrowRight, 
  Percent, 
  HelpCircle,
  UtensilsCrossed, 
  Smile, 
  Car, 
  Tv, 
  Home, 
  Heart, 
  GraduationCap
} from 'lucide-react';
import { Transaction } from '../types';
import { formatCurrency } from '../utils/finance';

interface SmartSavingsTipProps {
  transactions: Transaction[];
  categoryBudgets: Record<string, number>;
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

export const SmartSavingsTip: React.FC<SmartSavingsTipProps> = ({
  transactions,
  categoryBudgets,
}) => {
  const [reductionPercent, setReductionPercent] = useState<number>(20); // default 20% reduction

  // Analyze transaction history to extract the top category by spending and patterns
  const analysis = useMemo(() => {
    if (transactions.length === 0) {
      return null;
    }

    const spendingMap: Record<string, number> = {};
    const countMap: Record<string, number> = {};
    let grandTotal = 0;

    transactions.forEach(tx => {
      spendingMap[tx.category] = (spendingMap[tx.category] || 0) + tx.totalValue;
      countMap[tx.category] = (countMap[tx.category] || 0) + 1;
      grandTotal += tx.totalValue;
    });

    // Find top category
    let topCategory = 'Outros';
    let maxSpending = 0;

    Object.entries(spendingMap).forEach(([cat, val]) => {
      if (val > maxSpending) {
        maxSpending = val;
        topCategory = cat;
      }
    });

    const categoryTotal = spendingMap[topCategory] || 0;
    const categoryCount = countMap[topCategory] || 0;
    const averageTx = categoryCount > 0 ? categoryTotal / categoryCount : 0;
    const percentOfTotal = grandTotal > 0 ? (categoryTotal / grandTotal) * 100 : 0;

    // Custom personalized Bahiano tips for top categories
    let customAdvice = '';
    switch (topCategory) {
      case 'Alimentação':
        customAdvice = 'Aquele delivery ou lanchinho fora de hora esvazia o bolso de mansinho. Se cozinhar uma moqueca ou preparar um prato caseiro nas quartas e sextas, a saúde agradece e o bolso sobra dinheiro pra curtir o final de semana tranquilo!';
        break;
      case 'Lazer':
        customAdvice = 'Divertir-se e comer um acarajé com os amigos é sagrado! Mas que tal substituir um barzinho caro por um piquenique na praia ou um lual sob o luar? A resenha é do mesmo nível de qualidade e o saldo de gastos não azeda.';
        break;
      case 'Transporte':
        customAdvice = 'Seja corrida de aplicativo ou combustível caro, o freio pode estar em rotas planejadas ou caronas solidárias. Experimente fazer caminhos curtos a pé quando o sol estiver brando, faz bem pro fôlego e economiza uma grana!';
        break;
      case 'Assinaturas':
        customAdvice = 'De grão em grão a galinha enche o papo, e de assinatura em assinatura o cartão frita! Aqueles streamings e aplicativos esquecidos que você não acessa há meses podem rodar. Faça uma limpa geral e respire leve.';
        break;
      case 'Moradia':
        customAdvice = 'Manter o lar doce lar sem sustos exige prevenção! Torneiras pingando ou aparelhos em stand-by puxam a luz e a água de fininho. Uma vistoria simples de 15 minutos economiza tarifas indesejadas no final do mês.';
        break;
      case 'Saúde':
        customAdvice = 'Cuidar da saúde é o nosso maior patrimônio. Pesquise farmácias populares que dão desconto no cadastro do CPF ou solicite descontos de planos de saúde. Pequenas pesquisas garantem remédios mais baratos e de qualidade igual.';
        break;
      case 'Educação':
        customAdvice = 'Aprender e evoluir é maravilhoso, meu rei! Mas confira se sua faculdade ou curso tem planos de bolsas, cupom de estudante ou livros em sebos. Dá pra manter o conhecimento em alta gastando bem menos.';
        break;
      default:
        customAdvice = 'As pequenas compras de R$ 10 ou R$ 15 que parecem inofensivas se juntam e formam uma grande tempestade! Comece a vigiar esses pequenos deslizes diários pra manter a sua carteira protegida e o fluxo no positivo.';
        break;
    }

    return {
      topCategory,
      categoryTotal,
      categoryCount,
      averageTx,
      percentOfTotal,
      grandTotal,
      customAdvice,
    };
  }, [transactions]);

  if (!analysis || analysis.categoryTotal === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col items-center justify-center text-center py-8 space-y-2">
        <span className="text-2xl">💡</span>
        <h4 className="text-sm font-bold text-slate-800 dark:text-white font-display">
          Sem dados suficientes
        </h4>
        <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
          Adicione alguns lançamentos para que o Bahiano possa analisar o seu histórico e sugerir economias.
        </p>
      </div>
    );
  }

  const {
    topCategory,
    categoryTotal,
    categoryCount,
    averageTx,
    percentOfTotal,
    customAdvice,
  } = analysis;

  const currentIcon = CATEGORY_ICONS[topCategory] || HelpCircle;
  const currentColors = CATEGORY_COLORS[topCategory] || CATEGORY_COLORS['Outros'];

  // Calculate dynamic savings
  const potentialSavings = (categoryTotal * reductionPercent) / 100;
  const targetSpendValue = categoryTotal - potentialSavings;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5 transition-colors duration-300">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="p-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100/60 dark:border-amber-900/20">
          <Sparkles size={16} className="animate-pulse" />
        </div>
        <div className="space-y-0.5">
          <h4 className="text-base font-bold text-slate-800 dark:text-white tracking-tight font-display">
            Dica de Economia do Bahiano
          </h4>
          <p className="text-xs text-slate-400 dark:text-slate-500 font-sans">
            Análise automática de padrões e hábitos históricos
          </p>
        </div>
      </div>

      {/* Analysis Callout Card */}
      <div className="p-4 bg-slate-50 dark:bg-slate-950/30 rounded-2xl border border-slate-100/60 dark:border-slate-800/80 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded font-mono">
              Maior Peso Histórico
            </span>
            <h5 className="text-sm font-black text-slate-800 dark:text-white tracking-tight font-display">
              Seu ralo financeiro é: <span className={currentColors.text}>{topCategory}</span>
            </h5>
          </div>
          <div className={`p-2 rounded-xl shrink-0 ${currentColors.bg} ${currentColors.text} border ${currentColors.border}`}>
            {React.createElement(currentIcon, { size: 18 })}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/60">
          <div className="text-center space-y-0.5">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-display">
              Total Gasto
            </span>
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 font-mono">
              {formatCurrency(categoryTotal)}
            </span>
          </div>
          <div className="text-center space-y-0.5 border-l border-slate-100 dark:border-slate-800/60">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-display">
              Média Lançam.
            </span>
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 font-mono">
              {formatCurrency(averageTx)}
            </span>
          </div>
          <div className="text-center space-y-0.5 border-l border-slate-100 dark:border-slate-800/60">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-display">
              Peso Geral
            </span>
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 font-mono">
              {percentOfTotal.toFixed(0)}%
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Savings Target Selector */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-300 font-display">
            Meta de Redução Sugerida
          </span>
          <span className="font-extrabold font-mono text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-lg">
            {reductionPercent}% menos
          </span>
        </div>

        {/* Selection presets */}
        <div className="grid grid-cols-3 gap-2">
          {[10, 20, 30].map(pct => {
            const isSelected = reductionPercent === pct;
            const labels: Record<number, string> = {
              10: 'Tranquilo (10%)',
              20: 'Equilibrado (20%)',
              30: 'Pé no Freio (30%)'
            };
            return (
              <button
                key={pct}
                type="button"
                onClick={() => setReductionPercent(pct)}
                className={`py-1.5 px-2 rounded-xl text-[11px] font-bold font-display tracking-tight transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100'
                }`}
              >
                {labels[pct]}
              </button>
            );
          })}
        </div>

        {/* Potential Savings Calculation Visualizer */}
        <div className="p-3.5 bg-indigo-50/50 dark:bg-indigo-950/15 border border-indigo-100/50 dark:border-indigo-900/30 rounded-2xl flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider font-display flex items-center gap-1">
              <Coins size={12} />
              Economia Estimada
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] line-through text-slate-400 font-mono">
                {formatCurrency(categoryTotal)}
              </span>
              <ArrowRight size={10} className="text-slate-400" />
              <span className="text-sm font-black text-slate-800 dark:text-white font-mono">
                {formatCurrency(targetSpendValue)}
              </span>
            </div>
          </div>
          <div className="text-right space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block">
              Você Poupa
            </span>
            <span className="text-base font-black text-indigo-600 dark:text-indigo-400 font-mono">
              + {formatCurrency(potentialSavings)}
            </span>
          </div>
        </div>

        {/* Dynamic Horizontal comparison scale */}
        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono">
            <span>Novo Teto Esperado</span>
            <span>Poupança</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden flex">
            {/* Target expected spending path */}
            <motion.div 
              className="bg-indigo-500 h-full"
              initial={{ width: '100%' }}
              animate={{ width: `${100 - reductionPercent}%` }}
              transition={{ duration: 0.5 }}
            />
            {/* Saved path portion */}
            <motion.div 
              className="bg-emerald-500 h-full animate-pulse"
              initial={{ width: '0%' }}
              animate={{ width: `${reductionPercent}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          <div className="flex justify-between items-center text-[9px] text-slate-400">
            <span>{formatCurrency(targetSpendValue)} ({100 - reductionPercent}%)</span>
            <span className="text-emerald-500 font-extrabold flex items-center gap-0.5">
              <TrendingDown size={10} />
              {formatCurrency(potentialSavings)} ({reductionPercent}%) salvos!
            </span>
          </div>
        </div>
      </div>

      {/* Bahiano's Custom Persona Advice Comment */}
      <div className="p-3.5 bg-amber-50/40 dark:bg-amber-950/10 border border-dashed border-amber-200/60 dark:border-amber-900/30 rounded-2xl text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 italic">
        <span className="not-italic font-bold text-slate-800 dark:text-slate-200 mr-1 font-display">
          🏝️ O conselho do Bahiano:
        </span>
        "{customAdvice}"
      </div>
    </div>
  );
};
