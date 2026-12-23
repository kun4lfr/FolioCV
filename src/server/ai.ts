import { GoogleGenAI } from '@google/genai';

const SYSTEM_HONESTY_RULE = `
CRITICAL TRUTHFULNESS RULES:
- Never fabricate qualifications, employment history, companies, degrees, dates, metrics, certifications, awards, or skills.
- Use only the facts provided by the user.
- If a metric or specific detail would strengthen a bullet point, insert a clear placeholder such as [X%], [N users], or [amount] rather than inventing a number.
- Write clear, natural, professional prose without clichés or buzzwords ("synergy", "rockstar", "ninja", "spearheaded" overused).
`;

let sharedAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey) {
    throw new Error('AI service is currently unavailable because no server API key is configured.');
  }
  if (!sharedAi) {
    sharedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedAi;
}

export async function runStructuredAi<T>(params: {
  prompt: string;
  systemInstruction: string;
  schema: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
}): Promise<T> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: params.prompt,
    system_instruction: `${params.systemInstruction}\n${SYSTEM_HONESTY_RULE}`,
    store: false,
    ...(params.thinkingLevel ? { generation_config: { thinking_level: params.thinkingLevel } } : {}),
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: params.schema,
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI service returned an empty response. Please try again.');
  }

  try {
    return JSON.parse(text) as T;
  } catch (error) {
    console.error('Failed to parse structured AI JSON:', error, text);
    throw new Error('The AI response could not be parsed cleanly. Please try again.', { cause: error });
  }
}

export async function runTextAi(params: {
  prompt: string;
  systemInstruction: string;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
}): Promise<string> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: params.prompt,
    system_instruction: `${params.systemInstruction}\n${SYSTEM_HONESTY_RULE}`,
    store: false,
    ...(params.thinkingLevel ? { generation_config: { thinking_level: params.thinkingLevel } } : {}),
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI service returned an empty response. Please try again.');
  }
  return text;
}
