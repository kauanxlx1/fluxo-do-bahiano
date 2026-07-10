import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Filter, Trash2, Tag, Calendar, CreditCard, ChevronRight, AlertCircle } from 'lucide-react';
import { BillingItem, PaymentMethod } from '../types';
import { formatCurrency, translatePaymentMethod } from '../utils/finance';

interface TransactionsListProps {
  billingItems: BillingItem[];
  selectedMonth: string;
  onDeleteTransaction: (originalId: string) => void;
}

const CATEGORIES = [
  'Todas',
  'Alimentação',
  'Lazer',
  'Transporte',
  'Assinaturas',
  'Moradia',
  'Saúde',
  'Educação',
  'Outros',
];

const METHODS = [
  { value: 'ALL', label: 'Todas as formas' },
  { value: 'PIX', label: 'PIX' },
  { value: 'DEBIT', label: 'Débito' },
  { value: 'CREDIT_CASH', label: 'Crédito à Vista' },
  { value: 'CREDIT_PARCEL', label: 'Crédito Parcelado' },
];

export const TransactionsList: React.FC<TransactionsListProps> = ({
  billingItems,
  selectedMonth,
  onDeleteTransaction,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [selectedMethod, setSelectedMethod] = useState<string>('ALL');

  // Filter items specifically falling in this month
  const currentMonthItems = billingItems.filter(item => item.billingMonth === selectedMonth);

  const filteredItems = currentMonthItems.filter((item) => {
    const matchesSearch = 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'Todas' || item.category === selectedCategory;
    const matchesMethod = selectedMethod === 'ALL' || item.paymentMethod === selectedMethod;
    return matchesSearch && matchesCategory && matchesMethod;
  });

  const getMethodBadgeClass = (method: PaymentMethod) => {
    switch (method) {
      case 'PIX':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/30';
      case 'DEBIT':
        return 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-900/30';
      case 'CREDIT_CASH':
        return 'bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-950/30 dark:text-indigo-400 dark:border-indigo-900/30';
      case 'CREDIT_PARCEL':
        return 'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-950/30 dark:text-purple-400 dark:border-purple-900/30';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
    }
  };

  const getCategoryBadgeClass = (cat: string) => {
    switch (cat) {
      case 'Alimentação':
        return 'bg-emerald-50/60 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400';
      case 'Lazer':
        return 'bg-amber-50/60 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400';
      case 'Transporte':
        return 'bg-sky-50/60 text-sky-600 dark:bg-sky-950/20 dark:text-sky-400';
      case 'Assinaturas':
        return 'bg-indigo-50/60 text-indigo-600 dark:bg-indigo-950/20 dark:text-indigo-400';
      case 'Moradia':
        return 'bg-rose-50/60 text-rose-600 dark:bg-rose-950/20 dark:text-rose-400';
      case 'Saúde':
        return 'bg-pink-50/60 text-pink-600 dark:bg-pink-950/20 dark:text-pink-400';
      case 'Educação':
        return 'bg-teal-50/60 text-teal-600 dark:bg-teal-950/20 dark:text-teal-400';
      default:
        return 'bg-slate-100/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400';
    }
  };

  const formatDateString = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length < 3) return dateStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
      {/* Header and Filter Bar */}
      <div className="p-6 border-b border-slate-100/80 dark:border-slate-800/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h4 className="text-base font-bold text-slate-800 dark:text-white tracking-tight font-display">
              Lançamentos de Competência
            </h4>
            <p className="text-xs text-slate-400 dark:text-slate-500 font-sans">
              Visualização de todos os gastos caindo na fatura ou caixa do mês selecionado
            </p>
          </div>

          {/* Search */}
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={16} />
            <input
              type="text"
              placeholder="Pesquisar por nome ou categoria..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-700 dark:text-slate-300 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <div className="flex items-center gap-1.5 shrink-0 text-slate-400 dark:text-slate-500">
            <Filter size={14} />
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 font-display">Filtrar por:</span>
          </div>

          {/* Category Filter */}
          <div className="grid grid-cols-2 gap-2 w-full sm:flex sm:flex-wrap sm:gap-1.5 sm:w-auto sm:flex-1">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-500 cursor-pointer"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="dark:bg-slate-950">
                  Categoria: {cat}
                </option>
              ))}
            </select>

            <select
              value={selectedMethod}
              onChange={(e) => setSelectedMethod(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-500 cursor-pointer"
            >
              {METHODS.map((m) => (
                <option key={m.value} value={m.value} className="dark:bg-slate-950">
                  Forma: {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* List content - Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-950/55 border-b border-slate-100 dark:border-slate-800/85 text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider">
              <th className="px-6 py-3.5 font-display">Gasto</th>
              <th className="px-6 py-3.5 font-display">Categoria / Forma</th>
              <th className="px-6 py-3.5 font-display">Data Compra</th>
              <th className="px-6 py-3.5 font-display text-right">Detalhamento</th>
              <th className="px-6 py-3.5 font-display text-right">Valor da Parcela</th>
              <th className="px-6 py-3.5 text-center font-display" style={{ width: '80px' }}>Excluir</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item) => (
                <motion.tr
                   key={item.id}
                   layout="position"
                   initial={{ opacity: 0, x: -16, y: 4 }}
                   animate={{ opacity: 1, x: 0, y: 0 }}
                   exit={{ opacity: 0, x: 16, scale: 0.96 }}
                   transition={{ 
                     type: 'spring',
                     stiffness: 300,
                     damping: 27,
                     opacity: { duration: 0.22 }
                   }}
                   className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
                >
                  {/* Name */}
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-800 dark:text-slate-100 font-display">
                      {item.name}
                    </div>
                  </td>

                  {/* Category and Method */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${getCategoryBadgeClass(item.category)}`}>
                        {item.category}
                      </span>
                      <span className={`text-[10px] font-bold border px-2 py-0.5 rounded-md ${getMethodBadgeClass(item.paymentMethod)}`}>
                        {translatePaymentMethod(item.paymentMethod)}
                      </span>
                    </div>
                  </td>

                  {/* Date */}
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <Calendar size={12} className="text-slate-400 dark:text-slate-500" />
                      <span>{formatDateString(item.date)}</span>
                    </div>
                  </td>

                  {/* Detalhamento */}
                  <td className="px-6 py-4 text-right text-slate-400">
                    {item.paymentMethod === 'CREDIT_PARCEL' ? (
                      <span className="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 px-2 py-1 rounded-md text-[10px] font-bold inline-block border border-indigo-100 dark:border-indigo-900/40">
                        Fatura {item.installmentIndex}/{item.installmentsCount} &bull; Total {formatCurrency(item.totalValue)}
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                        Pagamento único
                      </span>
                    )}
                  </td>

                  {/* Installment Value */}
                  <td className="px-6 py-4 text-right font-bold text-slate-800 dark:text-slate-100 font-mono text-sm whitespace-nowrap">
                    {formatCurrency(item.installmentValue)}
                  </td>

                  {/* Actions */}
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => {
                        const confirmMsg = item.installmentsCount > 1
                          ? `Deseja realmente excluir este lançamento parcelado? Isso removerá todas as ${item.installmentsCount} parcelas projetadas nos meses seguintes correspondentes.`
                          : 'Deseja excluir este lançamento de gasto?';
                        if (confirm(confirmMsg)) {
                          onDeleteTransaction(item.originalId);
                        }
                      }}
                      className="p-1.5 text-slate-300 dark:text-slate-600 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer"
                      title="Excluir lançamento"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>

            {filteredItems.length === 0 && (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400 dark:text-slate-500 font-medium">
                  <div className="max-w-xs mx-auto flex flex-col items-center gap-2">
                    <AlertCircle size={28} className="text-slate-300 dark:text-slate-600" />
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-display">
                      Nenhum lançamento encontrado para os filtros ou busca selecionada, meu rei!
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* List content - Mobile Cards */}
      <div className="block md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
        <AnimatePresence mode="popLayout">
          {filteredItems.map((item) => (
            <motion.div
              key={item.id}
              layout="position"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              className="p-4 flex flex-col gap-3 hover:bg-slate-50/40 dark:hover:bg-slate-800/10"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-bold text-slate-800 dark:text-slate-100 text-sm font-display leading-tight">
                    {item.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                    <Calendar size={11} className="shrink-0" />
                    <span>{formatDateString(item.date)}</span>
                  </div>
                </div>

                <div className="text-right flex flex-col items-end gap-1 shrink-0">
                  <span className="text-sm font-black text-slate-950 dark:text-white font-mono">
                    {formatCurrency(item.installmentValue)}
                  </span>
                  {item.paymentMethod === 'CREDIT_PARCEL' ? (
                    <span className="text-[9px] font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded border border-indigo-100/30 dark:border-indigo-900/30">
                      Parc. {item.installmentIndex}/{item.installmentsCount}
                    </span>
                  ) : (
                    <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500">
                      Único
                    </span>
                  )}
                </div>
              </div>

              {/* Badges and action buttons */}
              <div className="flex items-center justify-between gap-2 border-t border-slate-50 dark:border-slate-800/20 pt-2.5">
                <div className="flex flex-wrap gap-1.5">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${getCategoryBadgeClass(item.category)}`}>
                    {item.category}
                  </span>
                  <span className={`text-[10px] font-bold border px-2 py-0.5 rounded-md ${getMethodBadgeClass(item.paymentMethod)}`}>
                    {translatePaymentMethod(item.paymentMethod)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const confirmMsg = item.installmentsCount > 1
                      ? `Deseja realmente excluir este lançamento parcelado? Isso removerá todas as ${item.installmentsCount} parcelas projetadas nos meses seguintes correspondentes.`
                      : 'Deseja excluir este lançamento de gasto?';
                    if (confirm(confirmMsg)) {
                      onDeleteTransaction(item.originalId);
                    }
                  }}
                  className="p-2 text-slate-400 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                  title="Excluir lançamento"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredItems.length === 0 && (
          <div className="py-12 text-center text-slate-400 dark:text-slate-500 font-medium">
            <div className="max-w-xs mx-auto flex flex-col items-center gap-2">
              <AlertCircle size={28} className="text-slate-300 dark:text-slate-600" />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-display px-4">
                Nenhum lançamento encontrado para os filtros ou busca selecionada, meu rei!
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Footer statistics for selected month filtered set */}
      {filteredItems.length > 0 && (
        <div className="bg-slate-50/50 dark:bg-slate-950/45 px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-3 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 font-display">
            Mostrando {filteredItems.length} registros nesta visualização
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 font-display">Soma Total Filtrada:</span>
            <span className="text-base font-extrabold text-slate-900 dark:text-white font-mono">
              {formatCurrency(filteredItems.reduce((acc, item) => acc + item.installmentValue, 0))}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
