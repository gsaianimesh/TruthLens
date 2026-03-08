import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const reqId = Date.now().toString(36);
  console.log(`\n[NEWS-${reqId}] ========== NEWS VERIFICATION START ==========`);

  try {
    const { text } = await req.json();
    console.log(`[NEWS-${reqId}] Input received — length: ${text?.length ?? 0} chars`);
    console.log(`[NEWS-${reqId}] Preview: "${String(text ?? '').slice(0, 150)}..."`);

    if (!text || typeof text !== "string" || !text.trim()) {
      console.log(`[NEWS-${reqId}] ERROR: No valid claim/headline provided`);
      return NextResponse.json(
        { error: "No claim or headline provided" },
        { status: 400 }
      );
    }

    // Run all three analyses in parallel:
    // 1. Groq fact-check (primary — evaluates claim credibility)
    // 2. ZeroGPT (detects if the news text itself is AI-generated)
    // 3. Groq AI-text detection (linguistic analysis of the text)
    const [factCheckResult, zeroGptResult, aiTextResult] = await Promise.allSettled([
      factCheckWithGroq(text, reqId),
      analyzeWithZeroGPT(text, reqId),
      detectAITextWithGroq(text, reqId),
    ]);

    // Process fact-check result (primary)
    let fcParsed: {
      credibility_score: number;
      ai_probability: number;
      claim_credibility: string;
      explanation: string;
      verified_sources: { title: string; url: string }[];
    } | null = null;

    if (factCheckResult.status === "fulfilled" && factCheckResult.value) {
      fcParsed = factCheckResult.value;
      console.log(`[NEWS-${reqId}] Fact-check → credibility: ${fcParsed.credibility_score}, claim: ${fcParsed.claim_credibility}`);
    } else {
      const reason = factCheckResult.status === "rejected" ? factCheckResult.reason : "No result";
      console.warn(`[NEWS-${reqId}] Fact-check FAILED:`, reason);
    }

    // Process ZeroGPT result
    let zgAiProb: number | null = null;
    let zgSentences: { sentence: string; isAI: boolean }[] = [];

    if (zeroGptResult.status === "fulfilled" && zeroGptResult.value) {
      zgAiProb = zeroGptResult.value.aiProbability;
      zgSentences = zeroGptResult.value.sentences;
      console.log(`[NEWS-${reqId}] ZeroGPT → AI%: ${zgAiProb}, flagged: ${zgSentences.filter(s => s.isAI).length}/${zgSentences.length}`);
    } else {
      const reason = zeroGptResult.status === "rejected" ? zeroGptResult.reason : "No result";
      console.warn(`[NEWS-${reqId}] ZeroGPT FAILED:`, reason);
    }

    // Process Groq AI-text detection result
    let groqAiProb: number | null = null;
    let groqAiExplanation: string | null = null;

    if (aiTextResult.status === "fulfilled" && aiTextResult.value) {
      groqAiProb = aiTextResult.value.ai_probability;
      groqAiExplanation = aiTextResult.value.explanation;
      console.log(`[NEWS-${reqId}] Groq AI-text → AI%: ${groqAiProb}`);
    } else {
      const reason = aiTextResult.status === "rejected" ? aiTextResult.reason : "No result";
      console.warn(`[NEWS-${reqId}] Groq AI-text FAILED:`, reason);
    }

    // ---- Merge misinfo probability ----
    // Fact-check credibility is the primary signal for news
    const fcCredibility = fcParsed?.credibility_score ?? null;
    const fcMisinfoProb = fcParsed?.ai_probability ?? null;

    // Merge AI-generated text detection (ZeroGPT 60% + Groq AI-text 40%)
    let textAiProbability: number | null = null;
    if (zgAiProb !== null && groqAiProb !== null) {
      textAiProbability = Math.round(zgAiProb * 0.6 + groqAiProb * 0.4);
      console.log(`[NEWS-${reqId}] Text AI merged: ZG(${zgAiProb})*0.6 + Groq(${groqAiProb})*0.4 = ${textAiProbability}`);
    } else if (zgAiProb !== null) {
      textAiProbability = zgAiProb;
    } else if (groqAiProb !== null) {
      textAiProbability = groqAiProb;
    }

    // Final misinfo probability: combine fact-check score with AI text detection
    // Fact-check gets 70% weight, AI text detection 30%
    let finalMisinfoProb: number;
    if (fcMisinfoProb !== null && textAiProbability !== null) {
      finalMisinfoProb = Math.round(fcMisinfoProb * 0.7 + textAiProbability * 0.3);
      console.log(`[NEWS-${reqId}] Final misinfo: FC(${fcMisinfoProb})*0.7 + TextAI(${textAiProbability})*0.3 = ${finalMisinfoProb}`);
    } else if (fcMisinfoProb !== null) {
      finalMisinfoProb = fcMisinfoProb;
    } else if (textAiProbability !== null) {
      finalMisinfoProb = textAiProbability;
    } else {
      finalMisinfoProb = 50;
    }

    const finalCredibility = fcCredibility ?? (100 - finalMisinfoProb);

    // Determine claim credibility label
    let claimCredibility = fcParsed?.claim_credibility ?? "MEDIUM";
    if (!fcParsed) {
      if (finalCredibility >= 70) claimCredibility = "HIGH";
      else if (finalCredibility >= 40) claimCredibility = "MEDIUM";
      else claimCredibility = "LOW";
    }

    // Build explanation
    const explanationParts: string[] = [];
    if (fcParsed?.explanation) {
      explanationParts.push(fcParsed.explanation);
    }
    if (zgAiProb !== null) {
      const flaggedCount = zgSentences.filter(s => s.isAI).length;
      explanationParts.push(
        `ZeroGPT detected ${zgAiProb}% AI-generated content (${flaggedCount} of ${zgSentences.length} sentences flagged).`
      );
    }
    if (groqAiExplanation && !fcParsed?.explanation) {
      explanationParts.push(groqAiExplanation);
    }

    const result = {
      type: "news" as const,
      credibility_score: finalCredibility,
      ai_probability: finalMisinfoProb,
      claim_credibility: claimCredibility,
      explanation: explanationParts.join(" ") || "Analysis completed.",
      verified_sources: fcParsed?.verified_sources ?? [],
      zerogpt: zgAiProb !== null ? {
        ai_probability: zgAiProb,
        total_sentences: zgSentences.length,
        ai_sentences: zgSentences.filter(s => s.isAI).length,
        flagged_sentences: zgSentences.filter(s => s.isAI).map(s => s.sentence),
      } : null,
    };

    console.log(`[NEWS-${reqId}] FINAL RESULT:`, JSON.stringify(result, null, 2));
    console.log(`[NEWS-${reqId}] Sources found: ${result.verified_sources.length}`);
    console.log(`[NEWS-${reqId}] ========== NEWS VERIFICATION END ==========\n`);
    return NextResponse.json(result);
  } catch (error) {
    console.error(`[NEWS-${reqId}] FATAL ERROR:`, error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// ========================
// Groq Fact-Check
// ========================
async function factCheckWithGroq(
  text: string,
  reqId: string
): Promise<{
  credibility_score: number;
  ai_probability: number;
  claim_credibility: string;
  explanation: string;
  verified_sources: { title: string; url: string }[];
}> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("Groq API key not configured");

  console.log(`[NEWS-${reqId}][FC] Sending to Groq for fact-check...`);
  const startTime = Date.now();

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: `You are an expert fact-checker and misinformation analyst. Given a news headline, claim, or article URL, analyze whether the claim is likely true, misleading, or false.

Steps:
1. Extract the key claims from the input.
2. Evaluate based on your knowledge of verified facts, known misinformation patterns, and journalistic standards.
3. Provide verified sources that support or contradict the claim.

You MUST respond in this EXACT JSON format only, with no extra text:
{
  "credibility_score": <number 0-100>,
  "ai_probability": <number 0-100, where this represents misinfo probability>,
  "claim_credibility": "<LOW or MEDIUM or HIGH>",
  "explanation": "<detailed 2-4 sentence explanation of the fact-check>",
  "verified_sources": [
    {"title": "<source name and description>", "url": "<url>"},
    {"title": "<source name and description>", "url": "<url>"}
  ]
}

Where:
- credibility_score: 100 = fully credible, 0 = fully false
- ai_probability: represents misinformation probability (100 = definitely misinfo)
- claim_credibility: LOW = likely false, MEDIUM = mixed/unverified, HIGH = likely true
- Include 2-5 real, well-known journalism sources (Reuters, BBC, AP, etc.) when possible.`,
          },
          {
            role: "user",
            content: `Fact-check this claim or headline:\n\n${text.slice(0, 4000)}`,
          },
        ],
        max_tokens: 1500,
        temperature: 0.3,
      }),
    }
  );

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  if (!response.ok) {
    const err = await response.text();
    console.error(`[NEWS-${reqId}][FC] HTTP ${response.status} error (${elapsed}s):`, err);
    throw new Error(`Groq fact-check HTTP ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "";
  console.log(`[NEWS-${reqId}][FC] Response (${elapsed}s):`, content.slice(0, 500));

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    const parsed = JSON.parse(jsonMatch[0]);
    console.log(`[NEWS-${reqId}][FC] Parsed:`, JSON.stringify(parsed, null, 2));
    return {
      credibility_score: parsed.credibility_score ?? 50,
      ai_probability: parsed.ai_probability ?? 50,
      claim_credibility: parsed.claim_credibility ?? "MEDIUM",
      explanation: parsed.explanation ?? "Fact-check completed.",
      verified_sources: parsed.verified_sources ?? [],
    };
  }

  throw new Error("Failed to parse Groq fact-check response");
}

// ========================
// ZeroGPT Analysis
// ========================
async function analyzeWithZeroGPT(
  text: string,
  reqId: string
): Promise<{
  aiProbability: number;
  sentences: { sentence: string; isAI: boolean }[];
}> {
  const apiKey = process.env.ZEROGPT_API_KEY;
  if (!apiKey) {
    console.warn(`[NEWS-${reqId}][ZG] No ZEROGPT_API_KEY set — skipping`);
    throw new Error("ZeroGPT API key not configured");
  }

  console.log(`[NEWS-${reqId}][ZG] Sending text to ZeroGPT API...`);
  const startTime = Date.now();

  const response = await fetch("https://api.zerogpt.com/api/detect/detectText", {
    method: "POST",
    headers: {
      "ApiKey": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input_text: text.slice(0, 15000),
    }),
  });

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  if (!response.ok) {
    const err = await response.text();
    console.error(`[NEWS-${reqId}][ZG] HTTP ${response.status} error (${elapsed}s):`, err);
    throw new Error(`ZeroGPT HTTP ${response.status}`);
  }

  const data = await response.json();
  console.log(`[NEWS-${reqId}][ZG] Response (${elapsed}s):`, JSON.stringify(data, null, 2));

  if (!data.success && !data.data) {
    throw new Error("ZeroGPT returned unsuccessful response");
  }

  const result = data.data;
  const aiProbability = typeof result.fakePercentage === "number"
    ? Math.round(result.fakePercentage)
    : typeof result.isHuman === "number"
    ? Math.round((1 - result.isHuman) * 100)
    : 50;

  const sentences: { sentence: string; isAI: boolean }[] = [];
  const aiSentences: string[] = result.h || result.aiSentences || result.sentences || [];
  if (Array.isArray(aiSentences)) {
    for (const s of aiSentences) {
      if (typeof s === "string" && s.trim()) {
        sentences.push({ sentence: s.trim(), isAI: true });
      }
    }
  }

  console.log(`[NEWS-${reqId}][ZG] AI probability: ${aiProbability}%, AI sentences: ${sentences.length}`);
  return { aiProbability, sentences };
}

// ========================
// Groq AI Text Detection
// ========================
async function detectAITextWithGroq(
  text: string,
  reqId: string
): Promise<{
  ai_probability: number;
  explanation: string;
}> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("Groq API key not configured");

  console.log(`[NEWS-${reqId}][AI-TXT] Sending to Groq for AI text detection...`);
  const startTime = Date.now();

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: `You are a forensic AI text analyst. Determine whether the given text is likely written by an AI language model or a human. Analyze linguistic entropy, repetitiveness, structural patterns, and vocabulary diversity.

You MUST respond in this EXACT JSON format only, with no extra text:
{
  "ai_probability": <number 0-100>,
  "explanation": "<1-2 sentence explanation>"
}

Where ai_probability is how likely the text is AI-generated (100 = definitely AI, 0 = definitely human).`,
          },
          {
            role: "user",
            content: `Analyze this text:\n\n${text.slice(0, 4000)}`,
          },
        ],
        max_tokens: 512,
        temperature: 0.3,
      }),
    }
  );

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  if (!response.ok) {
    const err = await response.text();
    console.error(`[NEWS-${reqId}][AI-TXT] HTTP ${response.status} error (${elapsed}s):`, err);
    throw new Error(`Groq AI-text HTTP ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "";
  console.log(`[NEWS-${reqId}][AI-TXT] Response (${elapsed}s):`, content.slice(0, 300));

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    const parsed = JSON.parse(jsonMatch[0]);
    return {
      ai_probability: parsed.ai_probability ?? 50,
      explanation: parsed.explanation ?? "",
    };
  }

  throw new Error("Failed to parse Groq AI-text response");
}
