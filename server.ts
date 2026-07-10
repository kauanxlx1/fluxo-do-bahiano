import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialization of GoogleGenAI
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== 'MY_GEMINI_API_KEY' && key.trim() !== '') {
      try {
        aiClient = new GoogleGenAI({ apiKey: key });
      } catch (e) {
        console.error('Failed to initialize GoogleGenAI:', e);
      }
    } else {
      console.warn('GEMINI_API_KEY is not defined or is a placeholder. Standard fallbacks will be used.');
    }
  }
  return aiClient;
}

// 1. Suggest Category Endpoint
app.post('/api/suggest-category', async (req, res) => {
  const { name } = req.body;
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ error: 'Name is required' });
  }

  const ai = getGeminiClient();
  if (ai) {
    try {
      const prompt = `Você é um assistente financeiro inteligente do sistema "Fluxo do Bahiano". Analise o seguinte nome de gasto e classifique-o em exatamente UMA das seguintes categorias padrão:
- Alimentação
- Lazer
- Transporte
- Assinaturas
- Moradia
- Saúde
- Educação
- Outros

Nome do gasto: "${name}"

Retorne estritamente apenas o nome exato da categoria selecionada (apenas uma palavra, sem pontuação, sem explicações).`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      const category = response.text?.trim() || 'Outros';
      const allowed = ['Alimentação', 'Lazer', 'Transporte', 'Assinaturas', 'Moradia', 'Saúde', 'Educação', 'Outros'];
      const matched = allowed.find(c => c.toLowerCase() === category.toLowerCase());
      if (matched) {
        return res.json({ category: matched });
      }
    } catch (err) {
      console.error('Error calling Gemini for suggest-category:', err);
    }
  }

  // Local static fallback analysis
  const lower = name.toLowerCase();
  let category = 'Outros';
  if (/\b(supermercado|mercado|comida|padaria|restaurante|ifood|jantar|almoço|almoco|pizza|burger|pão|pao|açougue|acougue|feira|hortifruti|carne|bebida|mercado)\b/.test(lower)) {
    category = 'Alimentação';
  } else if (/\b(cinema|teatro|show|balada|festa|bar|cerveja|viagem|hotel|praia|jogos|steam|lazer|ingressos|shopee|shein|aliexpress|compras|shopping)\b/.test(lower)) {
    category = 'Lazer';
  } else if (/\b(uber|99|taxi|táxi|combustivel|gasolina|diesel|alcool|estacionamento|passagem|metro|metrô|onibus|ônibus|pedágio|pedagio|bici|carro|moto|mecanico|oficina)\b/.test(lower)) {
    category = 'Transporte';
  } else if (/\b(netflix|spotify|prime|disney|hbo|crunchyroll|academia|clube|youtube|youtube premium|globo play|deezer|copel|sanepar)\b/.test(lower)) {
    category = 'Assinaturas';
  } else if (/\b(aluguel|condominio|condomínio|luz|energia|agua|água|gas|gás|internet|iptu|reforma|móvel|moveis|eletrodomestico|enxoval)\b/.test(lower)) {
    category = 'Moradia';
  } else if (/\b(farmacia|farmácia|remedio|remédio|medico|médico|dentista|consulta|plano|hospital|exame|psicologo|psicólogo|terapia)\b/.test(lower)) {
    category = 'Saúde';
  } else if (/\b(curso|escola|faculdade|livro|mensalidade|idioma|udemy|coursera|material|caderno|papelaria)\b/.test(lower)) {
    category = 'Educação';
  }

  return res.json({ category });
});

// 2. Financial Insights Endpoint
app.post('/api/insights', async (req, res) => {
  const { billingItems, currentMonth } = req.body;
  if (!Array.isArray(billingItems)) {
    return res.status(400).json({ error: 'billingItems array is required' });
  }

  // Calculate stats to pass to Gemini
  const totalSpent = billingItems.reduce((acc, item) => acc + item.installmentValue, 0);
  
  const categoryTotals: Record<string, number> = {};
  const paymentTotals: Record<string, number> = {};
  let parcelCount = 0;
  let totalParcelValue = 0;

  billingItems.forEach(item => {
    categoryTotals[item.category] = (categoryTotals[item.category] || 0) + item.installmentValue;
    paymentTotals[item.paymentMethod] = (paymentTotals[item.paymentMethod] || 0) + item.installmentValue;
    if (item.paymentMethod === 'CREDIT_PARCEL') {
      parcelCount++;
      totalParcelValue += item.installmentValue;
    }
  });

  const ai = getGeminiClient();
  if (ai) {
    try {
      const prompt = `Você é o "Bahiano", um Engenheiro de Software e Planejador Financeiro Baiano, extremamente inteligente, carismático, relaxado (mas focado) e que usa gírias baianas de forma divertida, sábia e afetuosa para dar conselhos financeiros sinceros e analíticos.

Estamos analisando as finanças do usuário para o mês de competência ${currentMonth}.
Aqui está o resumo dos gastos deste mês:
- Total de gastos no mês: R$ ${totalSpent.toFixed(2)}
- Gastos por Categoria: ${JSON.stringify(categoryTotals)}
- Gastos por Forma de Pagamento: ${JSON.stringify(paymentTotals)}
- Total de parcelas caindo neste mês: R$ ${totalParcelValue.toFixed(2)} (${parcelCount} itens parcelados)
- Lista detalhada de lançamentos que caem neste mês:
${billingItems.map(item => `- ${item.name} (${item.category}): R$ ${item.installmentValue.toFixed(2)} [Forma: ${item.paymentMethod}${item.installmentsCount > 1 ? `, Parcela ${item.installmentIndex}/${item.installmentsCount}` : ''}]`).join('\n')}

Por favor, analise a situação e gere exatamente de 2 a 3 insights personalizados. Cada insight deve ser muito característico de um baiano arretado, usando termos típicos soteropolitanos/baianos como "meu rei", "oxente", "lá ele", "calma", "não se avexe", "barril", "suave", "baleado", "colar com a gente", "quebrar a cara", etc.
Siga estas regras de finanças:
1. Alerte de forma bem-humorada se alguma categoria (como Alimentação ou Lazer) estiver concentrando mais de 45% do orçamento.
2. Se o uso do cartão de crédito parcelado estiver alto (mais de 30% do total ou múltiplos parcelamentos), lembre que "parcela acumulada é barril dobrado pro mês que vem!".
3. Se os gastos totais estiverem muito baixos ou controlados (ex: abaixo de R$ 500 no total), parabenize calorosamente com "suave na nave, pronto pra curtir um pôr do sol na praia de Itapuã!".
4. Ofereça uma sugestão ("suggestedAction") prática e clara para cada conselho.

Você DEVE retornar a resposta estritamente no formato de um array JSON contendo objetos com os seguintes campos exatos:
- type: string (deve ser um de: 'info', 'warning', 'success', 'danger')
- title: string (um título curto e chamativo em português baiano)
- message: string (a descrição detalhada do insight com o conselho financeiro sábio, divertido e focado em melhorar a saúde financeira)
- suggestedAction: string (uma recomendação concreta para o usuário implementar)

Não inclua nenhuma outra marcação além do JSON puro (sem \`\`\`json no início ou no fim, apenas o array JSON válido).`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        }
      });

      const text = response.text || '';
      try {
        const insights = JSON.parse(text);
        if (Array.isArray(insights)) {
          return res.json({ insights });
        }
      } catch (jsonErr) {
        console.error('Failed to parse Gemini JSON:', text, jsonErr);
      }
    } catch (err) {
      console.error('Error calling Gemini for insights:', err);
    }
  }

  // 3. Robust Static Fallbacks based on data analysis
  const insights: any[] = [];

  // General state
  if (totalSpent === 0) {
    insights.push({
      type: 'info',
      title: 'Oxente! Cadê os gastos, meu rei?',
      message: 'Sua carteira está mais sossegada que rede na sombra no Pelourinho! Lance seus gastos do mês para eu te dar aquela mentoria de respeito.',
      suggestedAction: 'Clique no botão "Novo Lançamento" e registre seus gastos recentes.'
    });
  } else {
    // Check parcel risk
    const creditRatio = (paymentTotals['CREDIT_PARCEL'] || 0) / totalSpent;
    if (creditRatio > 0.4) {
      insights.push({
        type: 'danger',
        title: 'Cartão de crédito parcelado tá barril!',
        message: `Oxente! Mais de ${(creditRatio * 100).toFixed(0)}% do seu dinheiro desse mês tá travado em parcelamento de cartão de crédito. Lembra que parcela acumulada vira uma bola de neve pior que ladeira do Bonfim no Carnaval!`,
        suggestedAction: 'Dê uma segurada nas compras parceladas nos próximos dois meses para respirar suave.'
      });
    } else if (creditRatio > 0.1) {
      insights.push({
        type: 'warning',
        title: 'Olho aberto com as parcelas, viu?',
        message: 'Você tem lançamentos parcelados projetados para os meses seguintes. É confortável agora, mas no futuro pode pesar na moqueca!',
        suggestedAction: 'Prefira pagar no PIX ou débito sempre que puder negociar um descontinho.'
      });
    }

    // Check high categories
    let topCat = '';
    let topVal = 0;
    Object.entries(categoryTotals).forEach(([cat, val]) => {
      if (val > topVal) {
        topVal = val;
        topCat = cat;
      }
    });

    if (topCat && (topVal / totalSpent) > 0.45) {
      insights.push({
        type: 'warning',
        title: `Alerta de comilança ou ostentação em ${topCat}!`,
        message: `O setor de "${topCat}" tá abocanhando mais de ${((topVal / totalSpent) * 100).toFixed(0)}% dos seus gastos! R$ ${topVal.toFixed(2)} só aqui. Desse jeito o bolso fica mais baleado que o Elevador Lacerda em dia de manutenção.`,
        suggestedAction: `Coloque uma meta de gastar no máximo R$ ${(totalSpent * 0.3).toFixed(0)} em ${topCat} no próximo mês.`
      });
    }

    // Positive check
    if (insights.length === 0 || totalSpent < 1200) {
      insights.push({
        type: 'success',
        title: 'Suave na nave, parceiro!',
        message: `Seus gastos totais somam R$ ${totalSpent.toFixed(2)}. As contas estão sob controle e a moqueca tá garantida sem sufoco. Continue navegando manso nesse mar de tranquilidade!`,
        suggestedAction: 'Guarde pelo menos 10% desse valor restante para sua reserva financeira ou investimentos.'
      });
    }
  }

  return res.json({ insights });
});

// Serve Vite middleware in development or static files in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Vite middleware mounted for development.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Serving production static assets.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
