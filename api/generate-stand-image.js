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

const WIG_MODELS = [
  'gemini-3-pro-image',
  'gemini-3.1-flash-image',
  'gemini-2.5-flash-image'
];

const ACCESSORY_MODELS = [
  'gemini-3-pro-image',
  'gemini-3.1-flash-image',
  'gemini-2.5-flash-image'
];

function isNonWigProduct(category = '', productName = '') {
  const combined = `${category} ${productName}`.toLowerCase();
  return /\b(bag|tote|pouch|scarf|scarves|silk|accessor|band|bonnet|care|comb|brush|wax|spray|serum|oil|mousse|gel|glue|remover|bottle|jar|cream|shampoo|conditioner|cap|clip)\b/i.test(combined);
}

function isPackagedCareProduct(category = '', productName = '') {
  const combined = `${category} ${productName}`.toLowerCase();
  return /\b(serum|oil|spray|wax|mousse|gel|glue|adhesive|remover|bottle|jar|cream|lotion|shampoo|conditioner|mist|foam|pomade|edge\s*control|care)\b/i.test(combined);
}

function selectModelsForProduct(category = '', productName = '') {
  return isNonWigProduct(category, productName) ? ACCESSORY_MODELS : WIG_MODELS;
}

function buildStudioPrompt(category = '', productName = '', { laceTypes = '', lengths = '', referenceCount = 1 } = {}) {
  const normalized = String(category).toLowerCase();
  const nameLower = String(productName).toLowerCase();
  const laceText = Array.isArray(laceTypes)
    ? laceTypes.filter(Boolean).join(', ')
    : String(laceTypes || '').trim();
  const lengthText = Array.isArray(lengths)
    ? lengths.filter(Boolean).join(', ')
    : String(lengths || '').trim();
  const multiAngleNote = referenceCount > 1
    ? `MULTI-ANGLE REFERENCE: You are given ${referenceCount} photos of the EXACT same product (Photo 1 is the primary front/hero view; Photos 2-${referenceCount} show side/back/detail angles). Use all angles together to preserve the true fullness, volume, density, length, proportions, and construction 1:1. `
    : '';

  const isBag =
    normalized.includes('bag') ||
    normalized.includes('tote') ||
    nameLower.includes('tote') ||
    nameLower.includes('bag') ||
    nameLower.includes('pouch');

  const isScarf = normalized.includes('scarf') || normalized.includes('scarv') || normalized.includes('silk');
  const isPackagedCare = !isBag && !isScarf && isPackagedCareProduct(category, productName);
  const isFlatAccessory =
    !isBag &&
    !isScarf &&
    !isPackagedCare &&
    (normalized.includes('accessor') ||
      normalized.includes('band') ||
      normalized.includes('bonnet') ||
      /\b(comb|brush|clip|pin|band|headband|bonnet|cap|grip)\b/i.test(nameLower));

  if (isPackagedCare) {
    const labelRule =
      `${multiAngleNote}` +
      'CRITICAL PACKAGING & LABEL PRESERVATION RULE: Treat the bottle/jar/product in the uploaded photo(s) as a locked, uneditable foreground subject. ' +
      'Preserve EVERY printed word, brand name, logo, font, spelling, number (ml/oz), cap, dropper, pump, label layout, bottle shape, glass/plastic colour, and liquid tone verbatim and legible 1:1 from the original photo(s). ' +
      'Do NOT erase, blur, misspell, rewrite, restyle, or invent any label text, logos, or packaging details. ' +
      'ONLY remove the original background, hands, or clutter and composite the exact untouched product onto the studio plinth. ' +
      'NO tall metal stand, NO hanging stand, NO added watermarks, NO hands, NO people. ' +
      'FULL-FRAME COMPOSITION: Fill 75-85% of the vertical 3:4 frame cleanly with the product and low plinth centered, soft neutral studio lighting, subtle natural contact shadow, crisp focus.';

    return (
      'Place the exact hair care bottle/product from the uploaded photo standing upright and centered on a sleek, low minimalist ' +
      'matte-black rectangular or circular stone/metal plinth (pedestal), resting on a smooth warm stone/sand surface against a ' +
      `clean warm cream-beige studio backdrop (#EFE2CB to #E7D6BA). ${labelRule}`
    );
  }

  if (isFlatAccessory) {
    const accessoryRule =
      `${multiAngleNote}` +
      'CRITICAL PIXEL-FAITHFUL COMPOSITING RULE: Treat the accessory in the uploaded photo(s) as a locked, uneditable foreground subject. ' +
      'Preserve its exact shape, colour, material, texture, proportions, and any printed brand logo/text verbatim 1:1 from the input photo(s). ' +
      'Do NOT redraw, recolor, alter, or invent details, and do NOT force it onto a tall wig stand. ' +
      'ONLY remove the original background, hands, or clutter and place the exact untouched accessory neatly on the low matte-black plinth or warm stone surface. ' +
      'NO tall metal stand, NO added watermarks, NO hands, NO people. ' +
      'FULL-FRAME COMPOSITION: Fill 75-85% of the vertical 3:4 frame cleanly, soft neutral studio lighting, subtle natural contact shadow, crisp focus.';

    return (
      'Arrange the exact hair accessory from the uploaded photo neatly resting on a sleek, low minimalist matte-black stone/metal ' +
      'plinth (pedestal) or directly on a smooth warm stone/sand surface against a clean warm cream-beige studio backdrop ' +
      `(#EFE2CB to #E7D6BA). ${accessoryRule}`
    );
  }

  const strictRule =
    `${multiAngleNote}` +
    'CRITICAL PIXEL-FAITHFUL COMPOSITING RULE: Treat the product in the uploaded photo(s) as a locked, uneditable foreground subject. ' +
    'Do NOT redraw, restyle, lengthen, shorten, thin out, thicken, recolor, brighten, darken, smooth, add or remove curls/waves/layers/bangs, change the parting, alter the closure/frontal type, or invent any logos, clasps, patterns, stitching, or details not present in the original photo(s). ' +
    'Preserve the exact silhouette, hair fullness/volume, hair strands, texture, colour/highlights, proportions, and surface details 1:1 from the input image(s). ' +
    'ONLY remove the original background/mannequin/person/hand and composite the exact untouched product onto the matte-black stand in the studio setting. ' +
    'FULL-FRAME COMPOSITION: Fill 85-90% of the vertical 3:4 frame with the product and stand. Keep minimal headroom (only ~5-8% empty backdrop above the top of the wig/product) so the ENTIRE hair length from crown to tips plus the matte-black stand base is completely visible inside the frame with zero cut-off. ' +
    'Neutral soft studio lighting that preserves true product colour, crisp focus, vertical 3:4 framing, no added text, no watermarks, no hands, no people or mannequins.';

  if (isBag) {
    return (
      'Place the exact tote bag from the uploaded photo, preserving its exact fabric, color, stitching, ' +
      'logos, hardware, shape, and handles, hanging neatly on a sleek, minimalist matte-black metal bag display ' +
      'stand with a flat matte-black base, resting on a smooth warm stone/sand surface against a clean warm ' +
      `cream-beige studio backdrop (#EFE2CB to #E7D6BA). ${strictRule}`
    );
  }

  if (isScarf) {
    return (
      'Drape the exact scarf from the uploaded photo, preserving its exact fabric color, sheen, border, ' +
      'and pattern, symmetrically over a sleek, minimalist matte-black metal T-bar display stand with a flat ' +
      'rectangular matte-black base, resting on a smooth warm stone/sand surface against a clean warm cream-beige ' +
      `studio backdrop (#EFE2CB to #E7D6BA). ${strictRule}`
    );
  }

  const laceRule = laceText
    ? `Lace/closure construction: ${laceText}. Match this exact closure or frontal hairline, lace area, and parting width (do not turn a closure into a full frontal or widen the lace). `
    : '';
  const lengthRule = lengthText
    ? `Target length(s): ${lengthText}. Preserve the exact length shown in the photo(s). `
    : '';

  return (
    'Place the exact hair wig from the uploaded photo(s), preserving its exact hair color, highlights, fullness, volume, ' +
    'texture, length, curl or wave pattern, parting, and lace/closure hairline, onto a sleek, minimalist matte-black ' +
    'metal wig stand with a round matte-black base, resting on a smooth warm stone/sand surface against a clean ' +
    `warm cream-beige studio backdrop (#EFE2CB to #E7D6BA). ${laceRule}${lengthRule}${strictRule}`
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
    const {
      imageDataUrl,
      imageUrl,
      referenceImages = [],
      category = 'Wigs',
      productName = '',
      laceTypes = '',
      lengths = ''
    } = req.body || {};
    const sourceImage = await resolveInputImage({ imageDataUrl, imageUrl });

    if (!sourceImage) {
      return res.status(400).json({ error: 'A valid imageDataUrl or imageUrl is required.' });
    }

    const extraInputs = Array.isArray(referenceImages) ? referenceImages.slice(0, 3) : [];
    const extraResolved = (
      await Promise.all(
        extraInputs.map((item) => {
          if (!item) return null;
          if (typeof item === 'string') {
            return item.startsWith('data:')
              ? resolveInputImage({ imageDataUrl: item })
              : resolveInputImage({ imageUrl: item });
          }
          return resolveInputImage(item);
        })
      )
    ).filter(Boolean);

    const allImages = [sourceImage, ...extraResolved].slice(0, 4);
    const prompt = buildStudioPrompt(category, productName, {
      laceTypes,
      lengths,
      referenceCount: allImages.length
    });
    const requestBody = JSON.stringify({
      contents: [
        {
          parts: [
            ...allImages.map((img) => ({
              inlineData: {
                mimeType: img.mimeType,
                data: img.data
              }
            })),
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
    });

    let payload = null;
    let lastStatus = 502;
    let lastErrorMessage = '';
    const modelsToTry = selectModelsForProduct(category, productName);

    for (const modelName of modelsToTry) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const geminiResponse = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: requestBody
      });

      const candidatePayload = await geminiResponse.json().catch(() => ({}));
      if (geminiResponse.ok) {
        const parts = candidatePayload?.candidates?.[0]?.content?.parts || [];
        if (parts.some(p => p.inlineData?.data)) {
          payload = candidatePayload;
          break;
        }
        lastErrorMessage = 'Studio image generator did not return an image.';
        continue;
      }

      lastStatus = geminiResponse.status;
      lastErrorMessage = candidatePayload?.error?.message || `Gemini API error (${geminiResponse.status})`;
      if (geminiResponse.status === 429) {
        return res.status(429).json({
          error: 'GEMINI_QUOTA_EXCEEDED',
          message: 'Gemini image generation quota exceeded on this API key. Check your billing/rate limits in Google AI Studio.'
        });
      }
      // Retry next model on 404/400/5xx model availability issues
      if (geminiResponse.status !== 404 && geminiResponse.status !== 400 && geminiResponse.status < 500) {
        return res.status(502).json({ error: 'GEMINI_API_ERROR', message: lastErrorMessage });
      }
    }

    if (!payload) {
      return res.status(lastStatus === 429 ? 429 : 502).json({
        error: 'GEMINI_API_ERROR',
        message: lastErrorMessage || 'Studio image generator did not return an image.'
      });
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
