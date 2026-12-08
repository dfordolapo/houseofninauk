/**
 * ============================================================================
 * HOUSE OF NINA: STUDIO BLACK-STAND PRODUCT IMAGE GENERATOR
 * ============================================================================
 * Converts an uploaded product photo into a matching House of Nina studio
 * product image on a minimalist matte-black stand against a warm cream-beige
 * backdrop using Gemini Image Generation (`gemini-2.5-flash-image`).
 *
 * Requires GEMINI_API_KEY in environment variables (.env locally / Vercel).
 * ============================================================================
 */

const GEMINI_IMAGE_MODEL = 'gemini-2.5-flash-image';

function buildStudioPrompt(category = '', productName = '') {
  const normalized = String(category).toLowerCase();
  const nameLower = String(productName).toLowerCase();
  const strictRule =
    'CRITICAL PIXEL-FAITHFUL COMPOSITING RULE: Treat the product in the uploaded photo as a locked, uneditable foreground subject. ' +
    'Do NOT redraw, restyle, lengthen, shorten, recolor, brighten, darken, smooth, add or remove curls/waves/layers/bangs, change the parting, or invent any logos, clasps, patterns, stitching, or details not present in the original photo. ' +
    'Preserve the exact silhouette, hair strands, texture, colour/highlights, proportions, and surface details 1:1 from the input image. ' +
    'ONLY remove the original background/mannequin/person/hand and composite the exact untouched product onto the matte-black stand in the studio setting. ' +
    'Neutral soft studio lighting that preserves true product colour, crisp focus, vertical 3:4 framing, no text, no watermarks, no hands, no people or mannequins.';

  if (
    normalized.includes('bag') ||
    normalized.includes('tote') ||
    nameLower.includes('tote') ||
    nameLower.includes('bag') ||
    nameLower.includes('pouch')
  ) {
    return (
      'Place the exact tote bag from the uploaded photo — preserving its exact fabric, color, stitching, ' +
      'logos, hardware, shape, and handles — hanging neatly on a sleek, minimalist matte-black metal bag display ' +
      'stand with a flat matte-black base, resting on a smooth warm stone/sand surface against a clean warm ' +
      `cream-beige studio backdrop (#EFE2CB to #E7D6BA). ${strictRule}`
    );
  }

  if (normalized.includes('scarf') || normalized.includes('silk')) {
    return (
      'Drape the exact scarf from the uploaded photo — preserving its exact fabric color, sheen, border, ' +
      'and pattern — symmetrically over a sleek, minimalist matte-black metal T-bar display stand with a flat ' +
      'rectangular matte-black base, resting on a smooth warm stone/sand surface against a clean warm cream-beige ' +
      `studio backdrop (#EFE2CB to #E7D6BA). ${strictRule}`
    );
  }

  if (normalized.includes('accessor') || normalized.includes('band') || normalized.includes('bonnet') || normalized.includes('care')) {
    return (
      'Display the exact hair accessory from the uploaded photo — preserving its exact color, material, shape, ' +
      'and design — neatly on a sleek minimalist matte-black metal display stand on a smooth warm stone/sand surface ' +
      `against a clean warm cream-beige studio backdrop (#EFE2CB to #E7D6BA). ${strictRule}`
    );
  }

  return (
    'Place the exact hair wig from the uploaded photo — preserving its exact hair color, highlights, density, ' +
    'texture, length, curl or wave pattern, parting, and lace hairline — onto a sleek, minimalist matte-black ' +
    'metal wig stand with a round matte-black base, resting on a smooth warm stone/sand surface against a clean ' +
    `warm cream-beige studio backdrop (#EFE2CB to #E7D6BA). ${strictRule}`
  );
}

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
    if (!response.ok) {
      throw new Error(`Could not fetch source image (${response.status})`);
    }
    const mimeType = response.headers.get('content-type')?.split(';')[0] || 'image/jpeg';
    const arrayBuffer = await response.arrayBuffer();
    const data = Buffer.from(arrayBuffer).toString('base64');
    return { mimeType, data };
  }

  return null;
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
    return res.status(503).json({
      error: 'GEMINI_API_KEY_NOT_CONFIGURED',
      message: 'Add GEMINI_API_KEY in Vercel / .env to enable automatic black-stand studio conversion.'
    });
  }

  try {
    const { imageDataUrl, imageUrl, category = 'Wigs', productName = '' } = req.body || {};
    const sourceImage = await resolveInputImage({ imageDataUrl, imageUrl });

    if (!sourceImage) {
      return res.status(400).json({ error: 'A valid imageDataUrl or imageUrl is required.' });
    }

    const prompt = buildStudioPrompt(category, productName);
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_IMAGE_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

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
          temperature: 0.1,
          responseModalities: ['IMAGE'],
          imageConfig: {
            aspectRatio: '3:4'
          }
        }
      })
    });

    const payload = await geminiResponse.json();
    if (!geminiResponse.ok) {
      const apiMsg = payload?.error?.message || `Gemini API error (${geminiResponse.status})`;
      if (geminiResponse.status === 429) {
        return res.status(429).json({
          error: 'GEMINI_QUOTA_EXCEEDED',
          message: 'Gemini image generation has 0 free-tier quota on this API key. Enable billing in Google AI Studio / Google Cloud for this key to generate black-stand images.'
        });
      }
      return res.status(502).json({ error: 'GEMINI_API_ERROR', message: apiMsg });
    }

    const parts = payload?.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find(p => p.inlineData?.data);
    if (!imagePart?.inlineData?.data) {
      return res.status(502).json({
        error: 'NO_IMAGE_RETURNED',
        message: 'Studio image generator did not return an image.'
      });
    }

    const outMime = imagePart.inlineData.mimeType || 'image/png';
    return res.status(200).json({
      imageDataUrl: `data:${outMime};base64,${imagePart.inlineData.data}`
    });
  } catch (err) {
    return res.status(500).json({
      error: 'STAND_GENERATION_FAILED',
      message: err?.message || 'Unexpected error generating black-stand image.'
    });
  }
}
