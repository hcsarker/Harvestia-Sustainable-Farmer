// @ts-expect-error Deno global provided in edge runtime
declare const Deno: {
  serve: (handler: (req: Request) => Response | Promise<Response>) => void;
  env: { get: (key: string) => string | undefined };
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VisionRequest {
  imageBase64: string;
  mimeType?: string;
  symptomHint?: string;
  language?: 'bn' | 'en';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'GEMINI_API_KEY is not configured in Supabase Edge Function secrets.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = (await req.json()) as VisionRequest;
    if (!body?.imageBase64) {
      return new Response(
        JSON.stringify({ error: 'imageBase64 is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Strip data URL prefix if present
    const cleanBase64 = body.imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const mimeType = body.mimeType || 'image/jpeg';
    const langInstruction = body.language === 'en' ? 'Respond in English.' : 'Respond in simple, farmer-friendly Bengali (বাংলা).';

    const prompt = `You are an expert agricultural plant pathologist. Analyze this crop/leaf image${body.symptomHint ? ` (user symptom hint: ${body.symptomHint})` : ''}.
${langInstruction}
Return ONLY a valid JSON object with these exact keys (no markdown fences):
{
  "diseaseName": "string",
  "scientificName": "string",
  "confidence": number (0-100),
  "severity": "Low" | "Moderate" | "High",
  "symptoms": "string",
  "organicRemedy": "string",
  "prevention": "string"
}`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
    const geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: cleanBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return new Response(
        JSON.stringify({ error: 'Gemini API error', details: errText }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText.replace(/```json|```/g, '').trim());

    return new Response(JSON.stringify({ source: 'gemini-vision', diagnosis: parsed }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message || 'Unexpected error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
