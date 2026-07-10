import { Transaction, BillingItem, PaymentMethod } from '../types';

// Pure arithmetic helper to safely get future months without timezone or end-of-month overflow bugs
export function getFutureMonth(baseDateStr: string, monthsToAdd: number): string {
  const parts = baseDateStr.split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10); // 1-based (1 to 12)
  
  let targetMonth = month + monthsToAdd;
  let targetYear = year;
  
  while (targetMonth > 12) {
    targetMonth -= 12;
    targetYear += 1;
  }
  
  return `${targetYear}-${String(targetMonth).padStart(2, '0')}`;
}

export function generateBillingItems(transaction: Transaction): BillingItem[] {
  const items: BillingItem[] = [];
  const { id, name, category, paymentMethod, totalValue, installmentsCount, date, time } = transaction;

  if (paymentMethod !== 'CREDIT_PARCEL' || installmentsCount <= 1) {
    const billingMonth = date.substring(0, 7); // "YYYY-MM"
    items.push({
      id: `${id}-1`,
      originalId: id,
      date,
      time,
      name,
      category,
      paymentMethod,
      totalValue,
      installmentValue: totalValue,
      installmentIndex: 1,
      installmentsCount: 1,
      billingMonth,
    });
  } else {
    // Calculate equal installments, with remainder correction on the last installment
    const baseValue = Math.floor((totalValue / installmentsCount) * 100) / 100;
    const remainder = Math.round((totalValue - (baseValue * installmentsCount)) * 100) / 100;

    for (let i = 0; i < installmentsCount; i++) {
      const isLast = i === installmentsCount - 1;
      const val = isLast ? Math.round((baseValue + remainder) * 100) / 100 : baseValue;
      const billingMonth = getFutureMonth(date, i);

      items.push({
        id: `${id}-${i + 1}`,
        originalId: id,
        date,
        time,
        name,
        category,
        paymentMethod,
        totalValue,
        installmentValue: val,
        installmentIndex: i + 1,
        installmentsCount,
        billingMonth,
      });
    }
  }

  return items;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function translatePaymentMethod(method: PaymentMethod): string {
  switch (method) {
    case 'PIX':
      return 'PIX';
    case 'DEBIT':
      return 'Cartão de Débito';
    case 'CREDIT_CASH':
      return 'Crédito à Vista';
    case 'CREDIT_PARCEL':
      return 'Crédito Parcelado';
    default:
      return method;
  }
}

// Prepare and trigger a download of the smart CSV export file for Google Sheets
export function exportToCSV(
  billingItems: BillingItem[],
  currentMonth: string,
  categoryBudgets?: Record<string, number>
) {
  const budgets = categoryBudgets || {
    'Alimentação': 800,
    'Lazer': 500,
    'Transporte': 300,
    'Assinaturas': 150,
    'Moradia': 1500,
    'Saúde': 400,
    'Educação': 600,
    'Outros': 300,
  };

  const categoryList = Object.keys(budgets);

  // Month formatter helper inside CSV
  const formatMonthName = (m: string) => {
    if (!m) return 'Todos os Meses';
    const parts = m.split('-');
    if (parts.length !== 2) return m;
    const monthNames = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return `${monthNames[parseInt(parts[1], 10) - 1]} de ${parts[0]}`;
  };

  const csvLines: string[] = [];

  // Metadata block (Rows 1-3)
  csvLines.push('"📊 FLUXO DO BAHIANO - RELATÓRIO FINANCEIRO INTELIGENTE"');
  csvLines.push(`"Mês de Competência:";"${formatMonthName(currentMonth)}"`);
  csvLines.push(`"Gerado em:";"${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR')}"`);
  csvLines.push('""'); // Row 4 (Empty)

  // Summary header (Row 5)
  csvLines.push('"📊 RESUMO FINANCEIRO (FÓRMULAS AUTOMÁTICAS NO GOOGLE SHEETS)"');
  
  // Summary formulas (Rows 6-9)
  // Our database table will start exactly at Row 24. We'll search up to Row 1000.
  csvLines.push('"Total Geral Gasto (Mês):";"=SUM(F24:F1000)"');
  csvLines.push('"Média por Lançamento:";"=AVERAGE(F24:F1000)"');
  csvLines.push('"Quantidade de Lançamentos:";"=COUNTA(B24:B1000)"');
  csvLines.push('"Tendência de Gastos (Sparkline):";"=SPARKLINE(F24:F1000)"');
  csvLines.push('""'); // Row 10 (Empty)

  // Category Budget tracking header (Row 11)
  csvLines.push('"🎯 LIMITES E ORÇAMENTOS POR CATEGORIA (FÓRMULAS)"');
  csvLines.push('"Categoria";"Total Gasto";"Meta / Limite";"Progresso Visual (Fórmula de Barra)"');

  // Add category rows with dynamic formulas mapping to the database (Rows 13-20)
  categoryList.forEach((cat, index) => {
    const rowNum = 13 + index; // Rows 13, 14, 15, 16, 17, 18, 19, 20
    const limitVal = budgets[cat] || 0;
    csvLines.push([
      `"${cat}"`,
      `"=SUMIF(C$24:C$1000; ""${cat}""; F$24:F$1000)"`,
      `"${limitVal.toFixed(2)}"`,
      `"=IF(C${rowNum}>0; REPT(""■""; ROUND(MIN(1; B${rowNum}/MAX(1; C${rowNum})) * 10)) & REPT(""□""; 10 - ROUND(MIN(1; B${rowNum}/MAX(1; C${rowNum})) * 10)); ""Sem Limite"")"`
    ].join(';'));
  });

  csvLines.push('""'); // Row 21 (Empty)
  
  // Database Header (Row 22-23)
  csvLines.push('"📋 LISTA COMPLETA DE LANÇAMENTOS DO MÊS (BASE DE DADOS)"');
  csvLines.push([
    'Data do Lancamento',
    'Nome do Gasto',
    'Categoria',
    'Forma de Pagamento',
    'Valor Total (Gasto)',
    'Valor da Parcela (Competencia)',
    'Parcela Atual',
    'Total de Parcelas',
    'Mes de Competencia'
  ].join(';'));

  // Database rows (Row 24 onwards)
  billingItems.forEach(item => {
    csvLines.push([
      item.date,
      `"${item.name.replace(/"/g, '""')}"`,
      item.category,
      translatePaymentMethod(item.paymentMethod),
      item.totalValue.toFixed(2),
      item.installmentValue.toFixed(2),
      item.installmentIndex,
      item.installmentsCount,
      item.billingMonth
    ].join(';'));
  });

  const csvContent = '\uFEFF' + csvLines.join('\n'); // UTF-8 BOM for Excel compatibility

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Fluxo_do_Bahiano_${currentMonth || 'Geral'}_Sheets.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
