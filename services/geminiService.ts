import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateCommunication = async (
  clientName: string,
  type: 'proposal' | 'reminder' | 'overdue' | 'renewal',
  details: { amount?: string; dueDate?: string; daysLate?: number }
): Promise<string> => {
  const model = "gemini-3-flash-preview";
  
  let prompt = "";
  
  if (type === 'proposal') {
    prompt = `Escreva uma mensagem curta e profissional de WhatsApp para o cliente ${clientName}.
    Assunto: Proposta de empréstimo aprovada no valor de ${details.amount}.
    Tom: Entusiasmado e profissional. Inclua emojis.
    Fale que o dinheiro cai na hora.`;
  } else if (type === 'reminder') {
    prompt = `Escreva uma mensagem curta e amigável de WhatsApp para o cliente ${clientName}.
    Assunto: Lembrete de vencimento da parcela amanhã (${details.dueDate}).
    Tom: Útil e educado. Inclua emojis.`;
  } else if (type === 'overdue') {
    prompt = `Escreva uma mensagem de cobrança para WhatsApp para o cliente ${clientName}.
    Assunto: Parcela atrasada há ${details.daysLate} dias.
    Tom: Firme mas respeitoso. Ofereça renegociação. Evite termos jurídicos pesados.`;
  } else if (type === 'renewal') {
    prompt = `Escreva uma mensagem de oferta para o cliente ${clientName} que acabou de quitar um empréstimo.
    Assunto: Oferta de renovação com melhores taxas.
    Tom: Parceiro e comemorativo.`;
  }

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });
    return response.text || "Olá! Entre em contato conosco.";
  } catch (error) {
    console.error("Erro ao gerar mensagem:", error);
    return `Olá ${clientName}, favor entrar em contato com a CrediFácil.`;
  }
};

export const analyzeCreditRisk = async (
  cpf: string,
  income: number,
  requestedAmount: number,
  history: string
): Promise<{ risk: 'Baixo' | 'Médio' | 'Alto'; reasoning: string }> => {
  const model = "gemini-3-flash-preview";
  
  const prompt = `Atue como um analista de risco de crédito sênior no Brasil.
  Analise os dados abaixo e retorne um JSON (sem markdown) com 'risk' (Baixo, Médio, Alto) e 'reasoning' (explicação curta de 1 frase).
  
  CPF (anonimizado): ${cpf}
  Renda Mensal: R$ ${income}
  Valor Solicitado: R$ ${requestedAmount}
  Histórico Prévio: ${history}
  
  Regra básica: Se o valor solicitado for maior que 30% da renda anual ou histórico ruim, risco Alto.`;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    
    const text = response.text || "{}";
    return JSON.parse(text);
  } catch (error) {
    console.error("Erro na análise:", error);
    return { risk: 'Médio', reasoning: 'Análise automática indisponível. Revisão manual necessária.' };
  }
};