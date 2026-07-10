import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, Loader2, DollarSign, Calendar, CreditCard } from 'lucide-react';
import { PaymentMethod } from '../types';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    name: string;
    category: string;
    paymentMethod: PaymentMethod;
    totalValue: number;
    installmentsCount: number;
    date: string;
    time: string;
  }) => void;
}

const CATEGORIES = [
  'Alimentação',
  'Lazer',
  'Transporte',
  'Assinaturas',
  'Moradia',
  'Saúde',
  'Educação',
  'Outros',
];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PIX');
  const [totalValue, setTotalValue] = useState<number | ''>('');
  const [installmentsCount, setInstallmentsCount] = useState<number>(3);
  const [date, setDate] = useState(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [time, setTime] = useState(() => {
    const today = new Date();
    const hrs = String(today.getHours()).padStart(2, '0');
    const mins = String(today.getMinutes()).padStart(2, '0');
    return `${hrs}:${mins}`;
  });

  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestedByAI, setSuggestedByAI] = useState(false);

  // Auto-suggest category based on name when focus is lost and category is empty
  const handleNameBlur = async () => {
    if (!name.trim() || category) return;
    triggerAiSuggestion();
  };

  const triggerAiSuggestion = async () => {
    if (!name.trim()) return;
    setIsSuggesting(true);
    try {
      const res = await fetch('/api/suggest-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.category) {
          setCategory(data.category);
          setSuggestedByAI(true);
        }
      }
    } catch (err) {
      console.error('Failed to auto-suggest category:', err);
    } finally {
      setIsSuggesting(false);
    }
  };

  // Reset state on open/close
  useEffect(() => {
    if (isOpen) {
      setName('');
      setCategory('');
      setPaymentMethod('PIX');
      setTotalValue('');
      setInstallmentsCount(3);
      setSuggestedByAI(false);
      const today = new Date();
      const y = today.getFullYear();
      const m = String(today.getMonth() + 1).padStart(2, '0');
      const d = String(today.getDate()).padStart(2, '0');
      setDate(`${y}-${m}-${d}`);
      const hrs = String(today.getHours()).padStart(2, '0');
      const mins = String(today.getMinutes()).padStart(2, '0');
      setTime(`${hrs}:${mins}`);
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || totalValue === '' || totalValue <= 0) {
      return;
    }

    onSave({
      name: name.trim(),
      category: category || 'Outros',
      paymentMethod,
      totalValue: Number(totalValue),
      installmentsCount: paymentMethod === 'CREDIT_PARCEL' ? installmentsCount : 1,
      date,
      time,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 50 }}
            transition={{ type: 'spring', duration: 0.4 }}
            className="relative bg-white dark:bg-slate-900 w-full max-w-lg rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col max-h-[92vh] sm:max-h-[96vh] border border-slate-100 dark:border-slate-800 z-10 mt-auto sm:mt-0"
          >
            {/* Header */}
            <div className="bg-indigo-50 dark:bg-slate-800/50 px-6 py-5 border-b border-indigo-100/60 dark:border-slate-800/60 flex items-center justify-between shrink-0">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950/60 px-2.5 py-1 rounded-full font-display">
                  Novo Lançamento
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1 font-display">
                  Cadastrar Gasto Inteligente
                </h3>
              </div>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1 scrollbar-none">
              {/* 1. Name of the expense */}
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 font-display flex items-center gap-1.5">
                  <DollarSign size={16} className="text-slate-400" />
                  Nome do Gasto <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Supermercado Assis, Uber Viagem, Netflix"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (suggestedByAI) setSuggestedByAI(false);
                  }}
                  onBlur={handleNameBlur}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/20 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none transition-all duration-200"
                />
              </div>

              {/* 2. Category selection with IA suggest option */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 font-display">
                    Categoria <span className="text-xs text-slate-400 dark:text-slate-500 font-normal">(Opcional)</span>
                  </label>
                  {name.trim() && (
                    <button
                      type="button"
                      onClick={triggerAiSuggestion}
                      disabled={isSuggesting}
                      className="text-xs flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40 px-2.5 py-1 rounded-lg transition-colors border border-indigo-200/50 dark:border-indigo-850/50 cursor-pointer"
                    >
                      {isSuggesting ? (
                        <>
                          <Loader2 size={12} className="animate-spin" />
                          Analisando...
                        </>
                      ) : (
                        <>
                          <Sparkles size={12} />
                          {suggestedByAI ? 'Sugerida!' : 'Sugerir com IA'}
                        </>
                      )}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategory(cat);
                        setSuggestedByAI(false);
                      }}
                      className={`py-2 px-1 rounded-xl text-[11px] font-semibold border text-center transition-all duration-200 cursor-pointer ${
                        category === cat
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/20'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                {suggestedByAI && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1 mt-1">
                    <Sparkles size={12} />
                    Classificado automaticamente como &quot;{category}&quot; pelo assistente do Bahiano!
                  </p>
                )}
              </div>

              {/* 3. Payment Method */}
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 font-display flex items-center gap-1.5">
                  <CreditCard size={16} className="text-slate-400" />
                  Forma de Pagamento <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['PIX', 'DEBIT', 'CREDIT_CASH', 'CREDIT_PARCEL'] as PaymentMethod[]).map((method) => {
                    let label = '';
                    if (method === 'PIX') label = 'PIX';
                    if (method === 'DEBIT') label = 'Débito';
                    if (method === 'CREDIT_CASH') label = 'Crédito à Vista';
                    if (method === 'CREDIT_PARCEL') label = 'Parcelado';

                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`py-3 px-2 rounded-xl text-xs font-semibold border text-center transition-all duration-200 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                          paymentMethod === method
                            ? 'bg-slate-900 dark:bg-slate-800 text-white border-slate-900 dark:border-slate-700 shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                        }`}
                      >
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Conditional options for parcelled card */}
              <AnimatePresence>
                {paymentMethod === 'CREDIT_PARCEL' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden space-y-4 pt-1"
                  >
                    <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/60 rounded-xl p-4 grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase font-display">
                          Nº de Parcelas
                        </label>
                        <select
                          value={installmentsCount}
                          onChange={(e) => setInstallmentsCount(Number(e.target.value))}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-lg p-2 text-sm text-slate-700 dark:text-slate-200 outline-none transition-all cursor-pointer"
                        >
                          {[2, 3, 4, 5, 6, 10, 12, 18, 24, 36, 48].map((num) => (
                            <option key={num} value={num}>
                              {num}x sem juros
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase font-display">
                          Valor da Parcela (Aprox.)
                        </label>
                        <div className="text-slate-800 dark:text-slate-200 text-sm font-bold flex items-center h-10 px-2 bg-slate-100/50 dark:bg-slate-900/50 rounded-lg border border-slate-100 dark:border-slate-800/80">
                          {totalValue !== '' && totalValue > 0
                            ? `R$ ${(totalValue / installmentsCount).toFixed(2)} / mês`
                            : 'R$ 0,00'}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 4. Total Value, Date & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 font-display">
                    {paymentMethod === 'CREDIT_PARCEL' ? 'Valor Total da Venda' : 'Valor do Lançamento'} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 font-medium text-sm">
                      R$
                    </span>
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      placeholder="0,00"
                      value={totalValue}
                      onChange={(e) => setTotalValue(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/20 rounded-xl pl-10 pr-4 py-3 text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none transition-all duration-200"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 font-display flex items-center gap-1.5">
                    <Calendar size={16} className="text-slate-400" />
                    Data e Horário <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-2/3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/20 rounded-xl px-3 py-3 text-sm text-slate-800 dark:text-slate-100 outline-none transition-all duration-200"
                    />
                    <input
                      type="time"
                      required
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-1/3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/20 rounded-xl px-3 py-3 text-sm text-slate-800 dark:text-slate-100 outline-none transition-all duration-200"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/80 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-1/3 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl py-3 text-sm font-semibold transition-colors font-display cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!name.trim() || totalValue === '' || totalValue <= 0}
                  className="w-2/3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white font-bold rounded-xl py-3 text-sm transition-all shadow-md shadow-indigo-100/50 flex items-center justify-center gap-2 font-display cursor-pointer"
                >
                  Confirmar, meu rei!
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
