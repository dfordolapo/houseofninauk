/**
 * Zero-dependency mobile-safe print helper & vector PDF 1.4 receipt/packing-slip generator.
 * Works cleanly on iOS Safari, Android Chrome, in-app WebViews, and Desktop browsers.
 */

function toWinAnsiPdfString(raw) {
  const str = String(raw || '')
    .replace(/\u2014|\u2013/g, '-')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ');

  let out = '';
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code === 0x5c || code === 0x28 || code === 0x29) {
      out += '\\' + str[i];
    } else if (code === 0x00a3) {
      out += '\\243'; // £ in WinAnsiEncoding
    } else if (code === 0x20ac) {
      out += '\\200'; // € in WinAnsiEncoding
    } else if (code >= 0x20 && code <= 0x7e) {
      out += str[i];
    } else if (code >= 0xa0 && code <= 0xff) {
      out += '\\' + code.toString(8).padStart(3, '0');
    } else {
      out += ' ';
    }
  }
  return out;
}

function wrapText(text, maxChars = 54) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if ((current + ' ' + w).length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a real, razor-sharp single-page A4 PDF (application/pdf) Blob.
 */
export function buildOrderPdfBlob({
  documentTitle = 'Official Order Receipt',
  subtitle = 'www.houseofnina.co.uk  |  orders@houseofnina.co.uk',
  orderNumber = '',
  date = '',
  customer = {},
  items = [],
  subtotal = '0.00',
  shippingCost = 'Free',
  discount = null,
  total = '0.00',
  currencySymbol = '£',
  paymentMethod = '',
  paymentStatus = 'Paid',
  deliveryMethod = '',
  estimatedArrival = '',
  trackingNumber = '',
  notes = ''
}) {
  const cmds = [];
  const left = 48;
  const right = 547; // A4 width = 595.28pt
  let y = 785;

  const text = (str, x, yPos, size = 10, bold = false, r = 0.1, g = 0.08, b = 0.07) => {
    const font = bold ? '/F2' : '/F1';
    cmds.push(`${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} rg`);
    cmds.push(`BT ${font} ${size} Tf ${x.toFixed(1)} ${yPos.toFixed(1)} Td (${toWinAnsiPdfString(str)}) Tj ET`);
  };

  const textRight = (str, rightX, yPos, size = 10, bold = false, r = 0.1, g = 0.08, b = 0.07) => {
    const clean = String(str || '');
    const approxWidth = clean.length * size * (bold ? 0.56 : 0.52);
    text(clean, Math.max(left, rightX - approxWidth), yPos, size, bold, r, g, b);
  };

  const hLine = (yPos, width = 0.8, r = 0.84, g = 0.80, b = 0.75) => {
    cmds.push(`${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} RG ${width} w ${left} ${yPos.toFixed(1)} m ${right} ${yPos.toFixed(1)} l S`);
  };

  // Header
  text('HOUSE OF NINA', left, y, 20, true, 0.10, 0.07, 0.06);
  textRight(documentTitle.toUpperCase(), right, y + 6, 9, true, 0.62, 0.48, 0.20);
  textRight(orderNumber || '', right, y - 10, 13, true, 0.10, 0.07, 0.06);
  y -= 16;
  text(subtitle, left, y, 8.5, false, 0.42, 0.36, 0.31);
  if (date) textRight(date, right, y - 8, 8.5, false, 0.42, 0.36, 0.31);
  y -= 18;
  hLine(y, 1.5, 0.10, 0.07, 0.06);
  y -= 24;

  // Two-column info block
  const col2 = 315;
  let yLeft = y;
  let yRight = y;

  text('RECIPIENT & DELIVERY ADDRESS', left, yLeft, 8, true, 0.54, 0.46, 0.40);
  yLeft -= 14;
  if (customer?.fullName) {
    text(customer.fullName, left, yLeft, 10.5, true);
    yLeft -= 14;
  }
  const addrParts = [
    customer?.address || customer?.line1,
    customer?.city,
    customer?.state,
    customer?.postalCode || customer?.postal_code,
    customer?.country
  ].filter(Boolean);
  const addrLines = wrapText(addrParts.join(', ') || 'Delivery address confirmed at checkout', 38);
  for (const line of addrLines) {
    text(line, left, yLeft, 9.5, false, 0.25, 0.20, 0.17);
    yLeft -= 13;
  }
  if (customer?.email && String(customer.email).toLowerCase() !== 'client@houseofnina.co.uk') {
    text(customer.email, left, yLeft, 9, false, 0.42, 0.36, 0.31);
    yLeft -= 13;
  }
  if (customer?.phone) {
    text(customer.phone, left, yLeft, 9, false, 0.42, 0.36, 0.31);
    yLeft -= 13;
  }

  text('PAYMENT & DISPATCH', col2, yRight, 8, true, 0.54, 0.46, 0.40);
  yRight -= 14;
  if (paymentMethod) {
    for (const line of wrapText(`Payment: ${paymentMethod}`, 38)) {
      text(line, col2, yRight, 9.5, false, 0.15, 0.11, 0.09);
      yRight -= 13;
    }
  }
  text(`Status: ${paymentStatus || 'Paid'}`, col2, yRight, 9.5, false, 0.15, 0.11, 0.09);
  yRight -= 13;
  if (deliveryMethod) {
    for (const line of wrapText(`Delivery: ${deliveryMethod}`, 38)) {
      text(line, col2, yRight, 9.5, false, 0.15, 0.11, 0.09);
      yRight -= 13;
    }
  }
  if (estimatedArrival) {
    text(`Est. Arrival: ${estimatedArrival}`, col2, yRight, 9.5, false, 0.42, 0.36, 0.31);
    yRight -= 13;
  }
  if (trackingNumber) {
    text(`Tracking: ${trackingNumber}`, col2, yRight, 9.5, true, 0.10, 0.07, 0.06);
    yRight -= 13;
  }

  y = Math.min(yLeft, yRight) - 14;

  if (notes) {
    hLine(y + 6, 0.6, 0.90, 0.87, 0.82);
    text('NOTES / INSTRUCTIONS:', left, y - 8, 8, true, 0.54, 0.46, 0.40);
    y -= 20;
    for (const line of wrapText(notes, 86)) {
      text(line, left, y, 9, false, 0.25, 0.20, 0.17);
      y -= 12;
    }
    y -= 8;
  }

  // Table header
  hLine(y, 1, 0.82, 0.78, 0.72);
  y -= 15;
  text('ITEM', left, y, 8.5, true, 0.42, 0.36, 0.31);
  textRight('QTY', 430, y, 8.5, true, 0.42, 0.36, 0.31);
  textRight('AMOUNT', right, y, 8.5, true, 0.42, 0.36, 0.31);
  y -= 8;
  hLine(y, 0.8, 0.82, 0.78, 0.72);
  y -= 16;

  // Items
  const safeItems = Array.isArray(items) ? items : [];
  for (const item of safeItems) {
    if (y < 140) break;
    const qty = Number(item.quantity || 1);
    const lineTotal = (Number(item.price || 0) * qty).toFixed(2);
    const nameLines = wrapText(item.name || 'House of Nina Item', 52);

    nameLines.forEach((nl, i) => {
      text(nl, left, y, 10, true, 0.10, 0.07, 0.06);
      if (i === 0) {
        textRight(String(qty), 430, y, 10, false, 0.15, 0.11, 0.09);
        textRight(`${currencySymbol}${lineTotal}`, right, y, 10, true, 0.10, 0.07, 0.06);
      }
      y -= 13;
    });

    const specParts = [item.selectedVariant, item.selectedLength, item.selectedLace, item.selectedDensity].filter(Boolean);
    if (specParts.length > 0) {
      for (const sl of wrapText(specParts.join('  |  '), 64)) {
        text(sl, left, y, 8.5, false, 0.42, 0.36, 0.31);
        y -= 11;
      }
    }
    if (item.customizationSummary) {
      for (const cl of wrapText(item.customizationSummary, 64)) {
        text(cl, left, y, 8.5, false, 0.42, 0.36, 0.31);
        y -= 11;
      }
    }
    if (item.customization?.note) {
      for (const nl of wrapText(`Note: ${item.customization.note}`, 64)) {
        text(nl, left, y, 8.5, false, 0.42, 0.36, 0.31);
        y -= 11;
      }
    }

    y -= 5;
    hLine(y, 0.4, 0.92, 0.89, 0.85);
    y -= 14;
  }

  // Financial summary
  y -= 6;
  const sumLabelX = 360;
  text('Subtotal', sumLabelX, y, 10, false, 0.35, 0.29, 0.24);
  textRight(`${currencySymbol}${subtotal}`, right, y, 10, false, 0.10, 0.07, 0.06);
  y -= 16;

  text('Shipping', sumLabelX, y, 10, false, 0.35, 0.29, 0.24);
  textRight(String(shippingCost || 'Free'), right, y, 10, false, 0.10, 0.07, 0.06);
  y -= 16;

  if (discount) {
    text('Discount', sumLabelX, y, 10, false, 0.62, 0.48, 0.20);
    textRight(String(discount), right, y, 10, true, 0.62, 0.48, 0.20);
    y -= 16;
  }

  cmds.push(`0.10 0.07 0.06 RG 1.2 w ${sumLabelX} ${(y + 6).toFixed(1)} m ${right} ${(y + 6).toFixed(1)} l S`);
  y -= 10;
  text('Total', sumLabelX, y, 12, true, 0.10, 0.07, 0.06);
  textRight(`${currencySymbol}${total}`, right, y, 12, true, 0.10, 0.07, 0.06);

  // Footer
  hLine(72, 0.6, 0.88, 0.84, 0.78);
  text('Thank you for shopping with House of Nina. Questions? Email orders@houseofnina.co.uk', left, 54, 8.5, false, 0.48, 0.42, 0.36);

  const streamContent = cmds.join('\n') + '\n';
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function downloadOrderPdf(docData, filename = 'House-of-Nina-Receipt.pdf') {
  try {
    const blob = buildOrderPdfBlob(docData);
    const url = URL.createObjectURL(blob);
    const isIos = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/i.test(navigator.userAgent || '');

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    if (isIos) {
      // iOS Safari opens PDF Blob directly in native PDF viewer with Share / Save to Files / AirPrint
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch {}
    }, 60000);
    return true;
  } catch (err) {
    console.warn('[House of Nina] PDF generation notice:', err);
    return false;
  }
}

/**
 * Mobile & desktop safe window.print() for portal receipts / packing slips.
 * Temporarily unlocks scrollLock inline styles on body synchronously before print so mobile Safari/Chrome never prints blank.
 */
export function printPortalDocument(bodyClassName = 'hn-printing-receipt') {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const body = document.body;
  const html = document.documentElement;
  const prevInline = {
    position: body.style.position,
    top: body.style.top,
    left: body.style.left,
    right: body.style.right,
    width: body.style.width,
    overflow: body.style.overflow,
    htmlOverflow: html.style.overflow
  };

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    body.classList.remove(bodyClassName);
    body.style.position = prevInline.position;
    body.style.top = prevInline.top;
    body.style.left = prevInline.left;
    body.style.right = prevInline.right;
    body.style.width = prevInline.width;
    body.style.overflow = prevInline.overflow;
    html.style.overflow = prevInline.htmlOverflow;
    window.removeEventListener('afterprint', cleanup);
  };

  body.style.position = 'static';
  body.style.top = 'auto';
  body.style.left = 'auto';
  body.style.right = 'auto';
  body.style.width = 'auto';
  body.style.overflow = 'visible';
  html.style.overflow = 'visible';
  body.classList.add(bodyClassName);

  window.addEventListener('afterprint', cleanup);
  setTimeout(cleanup, 12000);

  try {
    window.print();
  } catch {
    cleanup();
  }
}
