import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const reqId = Date.now().toString(36);
  console.log(`\n[TXT-${reqId}] ========== TEXT VERIFICATION START ==========`);

  try {
    const { text } = await req.json();
    console.log(`[TXT-${reqId}] Text received — length: ${text?.length ?? 0} chars`);
    console.log(`[TXT-${reqId}] Preview: "${String(text ?? "").slice(0, 120)}..."`);

    if (!text || typeof text !== "string" || !text.trim()) {
      console.log(`[TXT-${reqId}] ERROR: No valid text provided`);
      return NextResponse.json({ error: "No text provided" }, { status: 400 });
    }

    // Step 1: Try Sapling first — if it fails, fall back to dual-Groq scoring
    let aiProb: number | null = null;
    let flaggedSentences: { sentence: string; isAI: boolean }[] = [];
    let totalSentences = 0;
    let detectionMethod: "sapling" | "dual-groq" = "sapling";

    try {
      const saplingResult = await analyzeWithSapling(text, reqId);
      aiProb = saplingResult.aiProbability;
      flaggedSentences = saplingResult.sentences;
      totalSentences = saplingResult.totalSentences;
      console.log(`[TXT-${reqId}] Sapling → AI%: ${aiProb}, flagged: ${flaggedSentences.length}/${totalSentences}`);
    } catch (err) {
      console.error(`[TXT-${reqId}] Sapling FAILED:`, err);
      console.log(`[TXT-${reqId}] Falling back to dual-Groq analysis...`);

      // Dual-Groq fallback: run two independent Groq analyses in parallel
      try {
        const dualResult = await analyzeWithDualGroq(text, reqId);
        aiProb = dualResult.aiProbability;
        flaggedSentences = dualResult.flaggedSentences.map((s) => ({ sentence: s, isAI: true }));
        totalSentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
        detectionMethod = "dual-groq";
        console.log(`[TXT-${reqId}] Dual-Groq → AI%: ${aiProb}, flagged: ${flaggedSentences.length}/${totalSentences}`);
      } catch (groqErr) {
        console.error(`[TXT-${reqId}] Dual-Groq ALSO FAILED:`, groqErr);
      }
    }

    // Derive score
    const finalAiProbability = aiProb !== null ? aiProb : 50;
    const credibilityScore = 100 - finalAiProbability;
    console.log(`[TXT-${reqId}] Score: AI%=${finalAiProbability}, Credibility=${credibilityScore}, method=${detectionMethod}`);

    // Step 2: Use Groq to generate a human-readable explanation
    let explanation = "Analysis completed.";
    try {
      explanation = await generateExplanationWithGroq(
        {
          text: text.slice(0, 3000),
          aiProbability: finalAiProbability,
          flaggedSentences: flaggedSentences.map((s) => s.sentence),
          totalSentences: totalSentences,
          method: detectionMethod,
        },
        reqId
      );
    } catch (err) {
      console.warn(`[TXT-${reqId}] Groq explanation FAILED:`, err);
      if (aiProb !== null) {
        const flaggedCount = flaggedSentences.length;
        explanation = `Analysis detected ${aiProb}% AI-generated probability. ${flaggedCount} of ${totalSentences} sentences were flagged as potentially AI-written.`;
      }
    }

    const result = {
      type: "text" as const,
      credibility_score: credibilityScore,
      ai_probability: finalAiProbability,
      explanation,
      verified_sources: [],
      detection_method: detectionMethod,
      sapling: aiProb !== null ? {
        ai_probability: aiProb,
        total_sentences: totalSentences,
        ai_sentences: flaggedSentences.length,
        flagged_sentences: flaggedSentences.map((s) => s.sentence),
      } : null,
    };

    console.log(`[TXT-${reqId}] FINAL RESULT:`, JSON.stringify(result, null, 2));
    console.log(`[TXT-${reqId}] ========== TEXT VERIFICATION END ==========\n`);
    return NextResponse.json(result);
  } catch (error) {
    console.error(`[TXT-${reqId}] FATAL ERROR:`, error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// ========================
// Dual-Groq Fallback Analysis
// ========================
async function analyzeWithDualGroq(
  text: string,
  reqId: string
): Promise<{ aiProbability: number; flaggedSentences: string[] }> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("Groq API key not configured");

  console.log(`[TXT-${reqId}][DUAL-GROQ] Running two parallel Groq analyses...`);
  const startTime = Date.now();

  const excerpt = text.slice(0, 4000);

  // Analysis 1: Deep forensic analysis (llama-3.3-70b-versatile)
  const forensicPromise = fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: `You are a forensic AI text detection expert. Analyze the given text and determine the probability it was written by AI. Look for: uniform sentence structure, lack of personal anecdotes, overly formal transitions, repetitive patterns, generic vocabulary, perfect grammar without natural errors, list-heavy formatting, hedging phrases. Respond in EXACTLY this JSON format: {"ai_probability": <number 0-100>, "flagged_sentences": ["sentence1", "sentence2"]}`,
        },
        { role: "user", content: `Analyze this text:\n\n"${excerpt}"` },
      ],
      max_tokens: 500,
      temperature: 0.2,
    }),
  });

  // Analysis 2: Pattern-based analysis (llama-3.1-8b-instant)
  const patternPromise = fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: `You detect AI-generated text. Analyze the writing style: does it feel robotic, overly smooth, or unnaturally structured? Real human writing has personality, inconsistencies, and voice. AI writing is often polished but generic. Respond in EXACTLY this JSON format: {"ai_probability": <number 0-100>, "flagged_sentences": ["sentence1", "sentence2"]}`,
        },
        { role: "user", content: `Is this AI-written?\n\n"${excerpt}"` },
      ],
      max_tokens: 500,
      temperature: 0.3,
    }),
  });

  const [forensicRes, patternRes] = await Promise.all([forensicPromise, patternPromise]);
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`[TXT-${reqId}][DUAL-GROQ] Both analyses completed in ${elapsed}s`);

  let forensicScore = 50;
  let patternScore = 50;
  let allFlagged: string[] = [];

  // Parse forensic result
  if (forensicRes.ok) {
    const data = await forensicRes.json();
    const content = (data.choices?.[0]?.message?.content || "").trim();
    console.log(`[TXT-${reqId}][DUAL-GROQ] Forensic raw:`, content.slice(0, 300));
    try {
      const match = content.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        forensicScore = Math.max(0, Math.min(100, Math.round(Number(parsed.ai_probability) || 50)));
        if (Array.isArray(parsed.flagged_sentences)) {
          allFlagged.push(...parsed.flagged_sentences.filter((s: unknown) => typeof s === "string"));
        }
      }
    } catch { console.warn(`[TXT-${reqId}][DUAL-GROQ] Forensic parse failed`); }
  }

  // Parse pattern result
  if (patternRes.ok) {
    const data = await patternRes.json();
    const content = (data.choices?.[0]?.message?.content || "").trim();
    console.log(`[TXT-${reqId}][DUAL-GROQ] Pattern raw:`, content.slice(0, 300));
    try {
      const match = content.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        patternScore = Math.max(0, Math.min(100, Math.round(Number(parsed.ai_probability) || 50)));
        if (Array.isArray(parsed.flagged_sentences)) {
          allFlagged.push(...parsed.flagged_sentences.filter((s: unknown) => typeof s === "string"));
        }
      }
    } catch { console.warn(`[TXT-${reqId}][DUAL-GROQ] Pattern parse failed`); }
  }

  // Weighted average: 60% forensic, 40% pattern
  const combined = Math.round(forensicScore * 0.6 + patternScore * 0.4);
  console.log(`[TXT-${reqId}][DUAL-GROQ] Forensic: ${forensicScore}%, Pattern: ${patternScore}%, Combined: ${combined}%`);

  // Deduplicate flagged sentences
  const uniqueFlagged = [...new Set(allFlagged)].slice(0, 5);

  return { aiProbability: combined, flaggedSentences: uniqueFlagged };
}

// ========================
// Sapling AI Detection
// ========================
async function analyzeWithSapling(
  text: string,
  reqId: string
): Promise<{
  aiProbability: number;
  sentences: { sentence: string; isAI: boolean }[];
  totalSentences: number;
}> {
  const apiKey = process.env.SAPLING_API_KEY;
  if (!apiKey) throw new Error("Sapling API key not configured");

  console.log(`[TXT-${reqId}][SAP] Sending text to Sapling AI detect API...`);
  const startTime = Date.now();

  const response = await fetch("https://api.sapling.ai/api/v1/aidetect", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ key: apiKey, text: text.slice(0, 15000) }),
  });

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  if (!response.ok) {
    const err = await response.text();
    console.error(`[TXT-${reqId}][SAP] HTTP ${response.status} error (${elapsed}s):`, err);
    throw new Error(`Sapling HTTP ${response.status}`);
  }

  const data = await response.json();
  console.log(`[TXT-${reqId}][SAP] Response (${elapsed}s):`, JSON.stringify(data, null, 2));

  // Sapling returns: { score: 0-1 (AI probability), sentence_scores: [[start, end, sentence, score], ...] }
  const overallScore = typeof data.score === "number" ? data.score : null;
  if (overallScore === null) {
    throw new Error(`Sapling returned no score: ${JSON.stringify(data)}`);
  }

  const aiProbability = Math.round(overallScore * 100);

  // Parse per-sentence scores — flag sentences with score > 0.5
  const sentences: { sentence: string; isAI: boolean }[] = [];
  const sentenceScores: [number, number, string, number][] = data.sentence_scores || [];
  for (const entry of sentenceScores) {
    const sentenceText = entry[2];
    const sentenceScore = entry[3];
    if (typeof sentenceText === "string" && sentenceText.trim() && sentenceScore > 0.5) {
      sentences.push({ sentence: sentenceText.trim(), isAI: true });
    }
  }

  const totalSentences = sentenceScores.length || text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;

  console.log(`[TXT-${reqId}][SAP] AI%: ${aiProbability}, flagged: ${sentences.length}, total: ${totalSentences}`);
  return { aiProbability, sentences, totalSentences };
}

// ========================
// Groq Explanation Generator
// ========================
async function generateExplanationWithGroq(
  zgData: {
    text: string;
    aiProbability: number;
    flaggedSentences: string[];
    totalSentences: number;
    method: "sapling" | "dual-groq";
  },
  reqId: string
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("Groq API key not configured");

  const flaggedExamples = zgData.flaggedSentences.slice(0, 3).join(" | ");

  console.log(`[TXT-${reqId}][GROQ] Generating explanation from ZeroGPT data...`);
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
            content: `You are a forensic text analysis expert. Given the results from an AI text detection analysis and the original text, write a clear, concise 2-4 sentence explanation for a non-technical user about whether the text appears to be AI-generated or human-written. Explain WHY — point out specific patterns, sentence structures, or vocabulary choices from the actual text that support the conclusion. Be direct and informative. Do NOT output JSON — just plain text.`,
          },
          {
            role: "user",
            content: `AI text detection results:
- AI-generated probability: ${zgData.aiProbability}%
- Flagged AI sentences: ${zgData.flaggedSentences.length} out of ${zgData.totalSentences} total
${flaggedExamples ? `- Example flagged sentences: "${flaggedExamples}"` : "- No specific sentences flagged"}
- Detection method: ${zgData.method === "sapling" ? "Sapling AI Detector" : "Multi-model AI analysis"}

Original text (excerpt):
"${zgData.text.slice(0, 1500)}"

Write a clear explanation of these results for the user, referencing specific patterns in the text.`,
          },
        ],
        max_tokens: 300,
        temperature: 0.4,
      }),
    }
  );

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  if (!response.ok) {
    const err = await response.text();
    console.error(`[TXT-${reqId}][GROQ] HTTP ${response.status} error (${elapsed}s):`, err);
    throw new Error(`Groq HTTP ${response.status}`);
  }

  const data = await response.json();
  const content = (data.choices?.[0]?.message?.content || "").trim();
  console.log(`[TXT-${reqId}][GROQ] Explanation (${elapsed}s):`, content.slice(0, 300));

  return content || "Analysis completed.";
}
