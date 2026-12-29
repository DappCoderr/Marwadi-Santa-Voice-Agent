import { NextRequest, NextResponse } from 'next/server';

const NANO_BANANA_MODELS = [
  'gemini-2.5-flash-image',
  'gemini-2.0-flash-exp-image-generation',
] as const;

const FREE_TIER_SVG_MODEL = 'gemini-2.5-flash';

type GenerateStoryImageRequest = {
  storyText?: string;
  themeLabel?: string;
  childName?: string;
};

type GeminiPart = {
  text?: string;
  inlineData?: {
    mimeType?: string;
    data?: string;
  };
};

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
  error?: {
    code?: number;
    status?: string;
    message?: string;
  };
};

async function tryNanoBananaImage(
  apiKey: string,
  model: string,
  prompt: string,
): Promise<
  | { ok: true; imageUrl: string; model: string }
  | { ok: false; status: number; message: string; isQuota: boolean }
> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        responseModalities: ['IMAGE'],
        ...(model === 'gemini-2.5-flash-image' && {
          imageConfig: { aspectRatio: '16:9' },
        }),
      },
    }),
  });

  const data = (await response.json().catch(() => ({}))) as GeminiResponse;

  if (!response.ok) {
    const message =
      data.error?.message || `Image generation failed (${response.status})`;
    const isQuota =
      response.status === 429 ||
      data.error?.status === 'RESOURCE_EXHAUSTED' ||
      /quota|rate limit|limit:\s*0/i.test(message);
    return { ok: false, status: response.status, message, isQuota };
  }

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const imagePart = parts.find((part) => part.inlineData?.data);
  if (!imagePart?.inlineData?.data) {
    return {
      ok: false,
      status: 502,
      message: 'No image data returned',
      isQuota: false,
    };
  }

  const mimeType = imagePart.inlineData.mimeType || 'image/png';
  return {
    ok: true,
    imageUrl: `data:${mimeType};base64,${imagePart.inlineData.data}`,
    model,
  };
}

/**
 * Free-tier fallback: when Nano Banana image quota is 0 on a Free Tier key,
 * ask Gemini 2.5 Flash to paint a cozy, safe 16:9 SVG storybook illustration.
 */
async function tryFreeTierSvgIllustration(
  apiKey: string,
  themeLabel: string,
  storyText: string,
): Promise<{ ok: true; imageUrl: string; model: string } | { ok: false }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${FREE_TIER_SVG_MODEL}:generateContent`;
  const svgPrompt = [
    'You are a children\'s bedtime storybook illustrator.',
    `Theme: ${themeLabel}.`,
    `Story moment (may be in Marwadi/Hindi): "${storyText}".`,
    'Return ONLY a single valid, self-contained <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">...</svg> illustration depicting this exact bedtime scene in a warm, cozy midnight-blue and golden-candlelight storybook style.',
    'Rules: no markdown fences, no explanation text, no <script>, no external URLs, no <text> elements inside the SVG. Use rich gradients, glowing moon/stars, silhouettes, and cute characters.',
  ].join(' ');

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: svgPrompt }] }],
    }),
  });

  if (!response.ok) return { ok: false };

  const data = (await response.json().catch(() => ({}))) as GeminiResponse;
  const rawText =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('') ?? '';

  const match = rawText.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return { ok: false };

  // Strip any script tags or event handlers for safety
  const safeSvg = match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, '');

  const base64 = Buffer.from(safeSvg, 'utf-8').toString('base64');
  return {
    ok: true,
    imageUrl: `data:image/svg+xml;base64,${base64}`,
    model: `${FREE_TIER_SVG_MODEL}-svg-fallback`,
  };
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        fallback: true,
        reason: 'missing_api_key',
        imageUrl: null,
      });
    }

    const body = (await request.json()) as GenerateStoryImageRequest;
    const storyText = body.storyText?.trim().slice(0, 600);
    const themeLabel = body.themeLabel?.trim().slice(0, 80) || 'Cozy North Pole';

    if (!storyText) {
      return NextResponse.json(
        { error: 'storyText is required' },
        { status: 400 },
      );
    }

    const prompt = [
      "Create a warm, magical, soothing children's bedtime storybook illustration (16:9 landscape, painterly Pixar/storybook style, soft golden candlelight and starry midnight blue palette).",
      `Story theme: ${themeLabel}.`,
      `Illustrate this exact bedtime story moment told by Santa Claus (text may be in Marwadi/Hindi): "${storyText}".`,
      'Keep it 100% child-friendly, gentle, cozy, and dreamy. Include NO text, NO letters, NO speech bubbles, and NO watermarks.',
    ].join(' ');

    let sawQuotaError = false;

    for (const model of NANO_BANANA_MODELS) {
      const result = await tryNanoBananaImage(apiKey, model, prompt);
      if (result.ok) {
        return NextResponse.json({
          imageUrl: result.imageUrl,
          model: result.model,
          fallback: false,
        });
      }
      if (result.isQuota) {
        sawQuotaError = true;
      }
    }

    // Free Tier keys have limit: 0 on Nano Banana image models — fall back
    // seamlessly to a custom Gemini-drawn SVG storybook illustration.
    const svgFallback = await tryFreeTierSvgIllustration(
      apiKey,
      themeLabel,
      storyText,
    );
    if (svgFallback.ok) {
      return NextResponse.json({
        imageUrl: svgFallback.imageUrl,
        model: svgFallback.model,
        fallback: false,
      });
    }

    return NextResponse.json({
      fallback: true,
      reason: sawQuotaError ? 'quota_exceeded' : 'unavailable',
      imageUrl: null,
    });
  } catch {
    return NextResponse.json({
      fallback: true,
      reason: 'unavailable',
      imageUrl: null,
    });
  }
}
