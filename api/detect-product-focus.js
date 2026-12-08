/**
 * ============================================================================
 * HOUSE OF NINA: GEMINI VISION PRODUCT AUTO-FRAMING ENDPOINT
 * ============================================================================
 * Uses Gemini 2.5 Flash (vision-only, ~$0.0002/photo) to detect the exact
 * bounding box of the uploaded hair wig, bag, scarf, or accessory and returns
 * the optimal CSS `object-position` percentage so the product is framed cleanly
 * without clipping hair length or leaving excess empty space on top.
 * ============================================================================
 */

const GEMINI_VISION_MODEL = 'gemini-2.5-flash';

function parseDataUrl(dataUrl) {
  const match = /^data:([^;]+);base64,(.+)$/i.exec(String(dataUrl || ''));
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

async function resolveInputImage({ imageDataUrl, imageUrl }) {
  if (imageDataUrl) {
    const parsed = parseDataUrl(imageDataUrl);
    if (parsed) return parsed;
  }

  if (imageUrl && /^https?:\/\//i.test(imageUrl)) {
    const response = await fetch(imageUrl);
    if (!response.ok) return null;
    const mimeType = response.headers.get('content-type')?.split(';')[0] || 'image/jpeg';
    const arrayBuffer = await response.arrayBuffer();
    const data = Buffer.from(arrayBuffer).toString('base64');
    return { mimeType, data };
  }

  return null;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({ focalX: 50, focalY: 50, objectPosition: '50% 50%', source: 'default' });
  }

  try {
    const { imageDataUrl, imageUrl, category = 'Wigs' } = req.body || {};
    const sourceImage = await resolveInputImage({ imageDataUrl, imageUrl });
    if (!sourceImage) {
      return res.status(400).json({ error: 'A valid imageDataUrl or imageUrl is required.' });
    }

    const prompt =
      `Locate the main product (${category} — e.g. hair wig from crown to hair ends, tote bag, silk scarf, or hair accessory) in this photo. ` +
      'Return ONLY a JSON object with normalized integer coordinates from 0 to 1000: ' +
      '{"ymin": number, "xmin": number, "ymax": number, "xmax": number} where ymin is the top edge of the product and ymax is the bottom edge of the product.';

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_VISION_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const geminiResponse = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: sourceImage.mimeType,
                  data: sourceImage.data
                }
              },
              { text: prompt }
            ]
          }
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!geminiResponse.ok) {
      return res.status(200).json({ focalX: 50, focalY: 50, objectPosition: '50% 50%', source: 'fallback' });
    }

    const payload = await geminiResponse.json().catch(() => ({}));
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return res.status(200).json({ focalX: 50, focalY: 50, objectPosition: '50% 50%', source: 'fallback' });
    }

    const box = JSON.parse(jsonMatch[0]);
    const ymin = Number(box.ymin);
    const ymax = Number(box.ymax);
    const xmin = Number(box.xmin);
    const xmax = Number(box.xmax);

    if (![ymin, ymax, xmin, xmax].every(Number.isFinite) || ymax <= ymin) {
      return res.status(200).json({ focalX: 50, focalY: 50, objectPosition: '50% 50%', source: 'fallback' });
    }

    // Center horizontally on the product; vertically center on the product bounding box
    const focalX = clamp(Math.round(((xmin + xmax) / 2) / 10), 20, 80);
    const focalY = clamp(Math.round(((ymin + ymax) / 2) / 10), 10, 90);

    return res.status(200).json({
      focalX,
      focalY,
      objectPosition: `${focalX}% ${focalY}%`,
      source: 'gemini-vision'
    });
  } catch {
    return res.status(200).json({ focalX: 50, focalY: 50, objectPosition: '50% 50%', source: 'fallback' });
  }
}
