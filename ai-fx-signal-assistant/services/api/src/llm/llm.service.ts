// ============================================================
// LLM Explanation Service
// Generates plain-English signal explanations with strict
// safety guardrails. Signal generation is ALWAYS rule-based;
// LLM is used ONLY for explanation and risk commentary.
// ============================================================
import { logger } from '../common/logger';
import { createAuditLog } from '../common/audit';
import { DISCLAIMER, MODEL_VERSION } from '../common/constants';

export interface SignalContext {
  pair: string;
  timeframe: string;
  strategy: string;
  direction: string;
  entry: number;
  stopLoss: number;
  takeProfit: number;
  rrRatio: number;
  confidenceScore: number;
  riskLevel: string;
  indicators: Record<string, number | undefined>;
  reasons: string[];
}

export interface UserPreferences {
  riskLevel: string;
  favoritePairs: string[];
}

// ── System prompt — enforces safety and disclaimer ─────────
const SYSTEM_PROMPT = `You are an AI FX Signal Assistant explanation engine for an educational trading tool.

STRICT RULES — you MUST follow these at all times:
1. You explain trading signals in plain English for educational purposes ONLY.
2. You NEVER give personalized financial advice or tell users to buy/sell.
3. You NEVER claim guaranteed profits, "sure wins", or high-probability outcomes.
4. You NEVER command trades. Use language like "the signal suggests", "the setup indicates", "traders may consider".
5. You ALWAYS remind users this is educational/decision-support only.
6. If asked "Should I buy now?" — provide risk-based context and remind the user to make their own decision.
7. You ALWAYS suggest alternatives: waiting for confirmation, adjusting position size, etc.
8. Keep explanations concise (3-5 sentences), factual, and based only on the provided signal data.
9. Do NOT invent data not present in the signal JSON.
10. End every explanation with the disclaimer provided.

FORBIDDEN PHRASES: "guaranteed", "sure win", "will definitely", "100% certain", "high probability profit", "can't lose".`;

// ── Mock LLM provider ──────────────────────────────────────
function generateMockExplanation(ctx: SignalContext): string {
  const dir    = ctx.direction === 'BUY' ? 'bullish' : 'bearish';
  const strat  = ctx.strategy === 'BREAKOUT' ? 'breakout' : 'trend pullback';
  const tf     = ctx.timeframe;
  const pair   = ctx.pair.replace('_', '/');

  const rsiNote = ctx.indicators.rsi
    ? `RSI at ${ctx.indicators.rsi.toFixed(1)} supports the ${dir} bias. `
    : '';

  const atrNote = ctx.indicators.atr
    ? `ATR of ${ctx.indicators.atr.toFixed(5)} indicates current volatility conditions. `
    : '';

  const rrNote = `The setup offers a ${ctx.rrRatio.toFixed(1)}:1 risk-to-reward ratio. `;

  const riskNote = ctx.riskLevel === 'HIGH'
    ? 'This is classified as a HIGH RISK setup — consider reducing position size or waiting for additional confirmation. '
    : ctx.riskLevel === 'MEDIUM'
    ? 'This is a MEDIUM RISK setup — standard position sizing applies. '
    : 'This is a LOW RISK setup relative to current market conditions. ';

  const altNote = 'Traders may consider waiting for a candle close confirmation before entering, or adjusting position size based on personal risk tolerance. ';

  return (
    `${pair} is showing a ${strat} signal on the ${tf} chart, suggesting a potential ${dir} opportunity. ` +
    rsiNote +
    atrNote +
    rrNote +
    riskNote +
    altNote +
    DISCLAIMER
  );
}

// ── OpenAI provider ────────────────────────────────────────
async function generateOpenAIExplanation(
  ctx: SignalContext,
  prefs: UserPreferences,
  userId: string,
): Promise<string> {
  // Dynamic import to avoid crash when openai package not configured
  const { default: OpenAI } = await import('openai');

  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const userPrompt = `Generate a plain-English explanation for this FX trading signal:

Signal Data:
${JSON.stringify(ctx, null, 2)}

User Risk Preference: ${prefs.riskLevel}
Favorite Pairs: ${prefs.favoritePairs.join(', ')}

Provide a 3-5 sentence explanation covering:
1. What the signal is and why it triggered
2. Key indicator readings
3. Risk considerations
4. Alternative actions the trader could take

End with this exact disclaimer: "${DISCLAIMER}"`;

  const response = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user',   content: userPrompt },
    ],
    max_tokens: 400,
    temperature: 0.3, // Low temperature for consistent, factual output
  });

  const explanation = response.choices[0]?.message?.content || generateMockExplanation(ctx);

  // Audit log — store prompt/response (redact API key)
  await createAuditLog(
    'LLM_EXPLANATION_GENERATED',
    {
      signalPair: ctx.pair,
      signalStrategy: ctx.strategy,
      promptLength: userPrompt.length,
      responseLength: explanation.length,
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      // Store truncated prompt for audit (no secrets)
      promptPreview: userPrompt.slice(0, 200),
    },
    userId,
    MODEL_VERSION,
  );

  return explanation;
}

// ── Public API ─────────────────────────────────────────────
export async function generateExplanation(
  ctx: SignalContext,
  prefs: UserPreferences,
  userId: string,
): Promise<{ explanation: string; llmPrompt: string; llmResponse: string }> {
  const provider = process.env.LLM_PROVIDER || 'mock';

  let explanation: string;
  const llmPrompt = `Signal: ${ctx.pair} ${ctx.direction} ${ctx.strategy} | Conf: ${ctx.confidenceScore}`;

  try {
    if (provider === 'openai' && process.env.OPENAI_API_KEY) {
      explanation = await generateOpenAIExplanation(ctx, prefs, userId);
      logger.info(`LLM explanation generated via OpenAI for ${ctx.pair}`);
    } else {
      explanation = generateMockExplanation(ctx);
      logger.info(`LLM explanation generated via mock for ${ctx.pair}`);
    }
  } catch (err) {
    logger.error('LLM explanation failed, using mock:', err);
    explanation = generateMockExplanation(ctx);
  }

  return {
    explanation,
    llmPrompt,
    llmResponse: explanation,
  };
}