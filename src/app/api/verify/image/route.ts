import { NextRequest, NextResponse } from "next/server";
import { RealityDefender } from "@realitydefender/realitydefender";
import { writeFile, unlink, mkdir } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
import { randomUUID } from "crypto";

// Allow large image uploads (up to 20MB base64)
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const requestId = randomUUID().slice(0, 8);
  console.log(`\n[IMG-${requestId}] ========== IMAGE VERIFICATION START ==========`);

  try {
    const { image, largeImage } = await req.json();

    if (!image) {
      console.log(`[IMG-${requestId}] ERROR: No image provided in request body`);
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    console.log(`[IMG-${requestId}] Image received — base64 length: ${image.length}, largeImage: ${!!largeImage}`);

    // ---- Save base64 image to temp file for Reality Defender ----
    const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
    const ext = image.match(/^data:image\/(\w+);/)?.[1] || "png";
    const tempDir = join(tmpdir(), "truthlens");
    await mkdir(tempDir, { recursive: true });
    const tempFilePath = join(tempDir, `${requestId}.${ext}`);
    await writeFile(tempFilePath, Buffer.from(base64Data, "base64"));
    console.log(`[IMG-${requestId}] Temp file saved: ${tempFilePath} (${ext})`);

    let finalAiProbability: number;
    let explanation = "Analysis completed.";
    let rdResponseData: { score: number; status: string; models: { name: string; status: string; score: number | null }[] } | null = null;
    let analysisMethod: "reality_defender" | "openrouter" = "reality_defender";

    if (largeImage) {
      // ========== LARGE IMAGE PATH: Use OpenRouter vision model ==========
      console.log(`[IMG-${requestId}] LARGE IMAGE — using OpenRouter vision model`);
      analysisMethod = "openrouter";

      try {
        const orResult = await analyzeWithOpenRouter(image, requestId);
        finalAiProbability = orResult.aiProbability;
        console.log(`[IMG-${requestId}] OpenRouter → AI%: ${finalAiProbability}`);

        // Use Groq to refine the explanation from OpenRouter's analysis
        try {
          explanation = await generateExplanationWithGroq(
            {
              aiProbability: finalAiProbability,
              status: finalAiProbability > 60 ? "LIKELY AI-GENERATED" : finalAiProbability > 40 ? "UNCERTAIN" : "LIKELY AUTHENTIC",
              models: [{ name: "OpenRouter Vision", status: finalAiProbability > 50 ? "AI-GENERATED" : "AUTHENTIC", score: finalAiProbability / 100 }],
              openRouterReasoning: orResult.reasoning,
            },
            requestId
          );
        } catch (err) {
          console.warn(`[IMG-${requestId}] Groq explanation FAILED, using OpenRouter reasoning:`, err);
          explanation = orResult.reasoning;
        }
      } catch (err) {
        console.error(`[IMG-${requestId}] OpenRouter FAILED:`, err);
        finalAiProbability = 50;
        explanation = "The image was too large for our primary scanner and the backup analysis also failed. Results are inconclusive.";
      }

      // Clean up temp file
      await unlink(tempFilePath).catch(() => {});

    } else {
      // ========== NORMAL PATH: Use Reality Defender ==========
      let rdScore: number | null = null;
      let rdStatus: string | null = null;
      let rdModels: { name: string; status: string; score: number | null }[] = [];

      try {
        const rdResult = await analyzeWithRealityDefender(tempFilePath, requestId);
        rdScore = rdResult.score;
        rdStatus = rdResult.status;
        rdModels = rdResult.models;
        rdResponseData = { score: rdScore!, status: rdStatus, models: rdModels };
        console.log(`[IMG-${requestId}] Reality Defender → score: ${rdScore}, status: ${rdStatus}`);
      } catch (err) {
        console.error(`[IMG-${requestId}] Reality Defender FAILED:`, err);
      }

      // Clean up temp file
      await unlink(tempFilePath).catch(() => {});
      console.log(`[IMG-${requestId}] Temp file cleaned up`);

      // Derive score purely from Reality Defender (0–1 → 0–100)
      finalAiProbability = rdScore !== null ? Math.round(rdScore * 100) : 50;

      // Use Groq to generate explanation
      try {
        explanation = await generateExplanationWithGroq(
          { aiProbability: finalAiProbability, status: rdStatus, models: rdModels },
          requestId
        );
      } catch (err) {
        console.warn(`[IMG-${requestId}] Groq explanation FAILED:`, err);
        if (rdStatus) {
          const label = rdStatus === "MANIPULATED" ? "likely AI-generated" : rdStatus === "AUTHENTIC" ? "likely authentic" : rdStatus.toLowerCase();
          explanation = `Reality Defender analysis: image is ${label} (${finalAiProbability}% AI probability).${
            rdModels.length > 0
              ? " Models: " + rdModels.map((m) => `${m.name}: ${m.status}${m.score !== null ? ` (${Math.round(m.score * 100)}%)` : ""}`).join(", ") + "."
              : ""
          }`;
        }
      }
    }

    const credibilityScore = 100 - finalAiProbability;
    console.log(`[IMG-${requestId}] Final: AI%=${finalAiProbability}, Credibility=${credibilityScore}, method=${analysisMethod}`);

    const response = {
      type: "image" as const,
      credibility_score: credibilityScore,
      ai_probability: finalAiProbability,
      explanation: largeImage
        ? `⚠️ Large image — analyzed with lighter model. Results may be less accurate.\n\n${explanation}`
        : explanation,
      verified_sources: [],
      analysis_method: analysisMethod,
      reality_defender: rdResponseData ? {
        score: rdResponseData.score,
        status: rdResponseData.status,
        models: rdResponseData.models,
      } : null,
    };

    console.log(`[IMG-${requestId}] FINAL RESPONSE:`, JSON.stringify(response, null, 2));
    console.log(`[IMG-${requestId}] ========== IMAGE VERIFICATION END ==========\n`);

    return NextResponse.json(response);
  } catch (error) {
    console.error(`[IMG-${requestId}] FATAL ERROR:`, error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// ========================
// OpenRouter Vision Analysis (for large images)
// ========================
async function analyzeWithOpenRouter(
  base64Image: string,
  reqId: string
): Promise<{ aiProbability: number; reasoning: string }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OpenRouter API key not configured");

  console.log(`[IMG-${reqId}][OR] Sending large image to OpenRouter vision model...`);
  const startTime = Date.now();

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.0-flash-001",
      messages: [
        {
          role: "system",
          content: `You are an expert AI-generated image forensics analyst. Analyze the given image and determine the probability that it was created by AI (deepfake, Stable Diffusion, DALL-E, Midjourney, etc.) vs being a real photograph.

Look for these AI indicators:
- Unnatural skin textures, lighting inconsistencies, or warped backgrounds
- Too-perfect symmetry, plastic-looking surfaces, or uncanny valley faces
- Hands/fingers with wrong counts, fused, or distorted
- Text/lettering that's garbled or nonsensical
- Repeating patterns, tiling artifacts, or blurry detail areas
- Inconsistent shadows, reflections, or perspective errors

Respond in EXACTLY this JSON format:
{"ai_probability": <number 0-100>, "reasoning": "<2-3 sentence explanation>"}`,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Analyze this image. Is it AI-generated or a real photo? Give your ai_probability (0-100) and reasoning.",
            },
            {
              type: "image_url",
              image_url: { url: base64Image },
            },
          ],
        },
      ],
      max_tokens: 400,
      temperature: 0.3,
    }),
  });

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  if (!response.ok) {
    const err = await response.text();
    console.error(`[IMG-${reqId}][OR] HTTP ${response.status} error (${elapsed}s):`, err);
    throw new Error(`OpenRouter HTTP ${response.status}`);
  }

  const data = await response.json();
  const content = (data.choices?.[0]?.message?.content || "").trim();
  console.log(`[IMG-${reqId}][OR] Response (${elapsed}s):`, content.slice(0, 500));

  // Parse the JSON response
  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        aiProbability: Math.max(0, Math.min(100, Math.round(Number(parsed.ai_probability) || 50))),
        reasoning: String(parsed.reasoning || "Analysis completed."),
      };
    }
  } catch {
    console.warn(`[IMG-${reqId}][OR] Failed to parse JSON, extracting manually`);
  }

  // Fallback: try to extract a number
  const numMatch = content.match(/(\d{1,3})%?/);
  return {
    aiProbability: numMatch ? Math.min(100, parseInt(numMatch[1])) : 50,
    reasoning: content.slice(0, 500),
  };
}

// ========================
// Reality Defender Analysis
// ========================
async function analyzeWithRealityDefender(
  filePath: string,
  reqId: string
): Promise<{ score: number | null; status: string; models: { name: string; status: string; score: number | null }[] }> {
  const apiKey = process.env.REALITY_DEFENDER_API_KEY;
  if (!apiKey) throw new Error("Reality Defender API key not configured");

  console.log(`[IMG-${reqId}][RD] Initializing Reality Defender SDK...`);
  const rd = new RealityDefender({ apiKey });

  console.log(`[IMG-${reqId}][RD] Calling detect() with file: ${filePath}`);
  const startTime = Date.now();

  // Wrap in a timeout — RD SDK can hang if API is slow/unreachable
  const TIMEOUT_MS = 60_000;
  const result = await Promise.race([
    rd.detect({ filePath }, { maxAttempts: 20, pollingInterval: 3000 }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Reality Defender timed out after ${TIMEOUT_MS / 1000}s`)), TIMEOUT_MS)
    ),
  ]);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`[IMG-${reqId}][RD] detect() completed in ${elapsed}s`);
  console.log(`[IMG-${reqId}][RD] Raw result:`, JSON.stringify(result, null, 2));

  return {
    score: result.score,
    status: result.status,
    models: result.models.map((m) => ({
      name: m.name,
      status: m.status,
      score: m.score,
    })),
  };
}

// ========================
// Groq Explanation Generator
// ========================
async function generateExplanationWithGroq(
  rdData: {
    aiProbability: number;
    status: string | null;
    models: { name: string; status: string; score: number | null }[];
    openRouterReasoning?: string;
  },
  reqId: string
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("Groq API key not configured");

  const modelsInfo = rdData.models
    .map((m) => `${m.name}: ${m.status}${m.score !== null ? ` (${Math.round(m.score * 100)}%)` : ""}`)
    .join(", ");

  console.log(`[IMG-${reqId}][GROQ] Generating explanation from RD data...`);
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
            content: rdData.openRouterReasoning
              ? `You are a digital forensics expert. Given the output from a vision-based AI image analysis, write a clear, concise 2-4 sentence explanation for a non-technical user about whether the image appears to be AI-generated or authentic. Explain the visual clues found. Be direct and informative. Do NOT output JSON — just plain text.`
              : `You are a digital forensics expert. Given the output from the Reality Defender deepfake detection API, write a clear, concise 2-4 sentence explanation for a non-technical user about whether the image appears to be AI-generated or authentic. Explain what the detection models found and what it means. Be direct and informative. Do NOT output JSON — just plain text.`,
          },
          {
            role: "user",
            content: rdData.openRouterReasoning
              ? `Vision model analysis results:
- Overall AI probability: ${rdData.aiProbability}%
- Verdict: ${rdData.status || "UNKNOWN"}
- Detailed reasoning: ${rdData.openRouterReasoning}

Write a clear explanation of these results for the user.`
              : `Reality Defender scan results:
- Overall AI probability: ${rdData.aiProbability}%
- Verdict: ${rdData.status || "UNKNOWN"}
- Detection models: ${modelsInfo || "none available"}

Write a clear explanation of these results for the user.`,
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
    console.error(`[IMG-${reqId}][GROQ] HTTP ${response.status} error (${elapsed}s):`, err);
    throw new Error(`Groq HTTP ${response.status}`);
  }

  const data = await response.json();
  const content = (data.choices?.[0]?.message?.content || "").trim();
  console.log(`[IMG-${reqId}][GROQ] Explanation (${elapsed}s):`, content.slice(0, 300));

  return content || "Analysis completed.";
}
