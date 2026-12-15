import PDFDocument from 'pdfkit';

function formatCurrency(amount, symbol = 'Rs. ') {
  const num = Number(amount || 0);
  // PDFKit built-in Helvetica does not include the Unicode Rupee glyph cleanly on all systems,
  // so we use "INR " / "Rs. " for crisp universal PDF rendering unless ASCII-safe.
  const safeSymbol = symbol === '₹' ? 'INR ' : `${symbol} `;
  return `${safeSymbol}${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function drawAutozLogo(doc, x, y) {
  doc.save();
  // Rounded yellow badge
  doc.roundedRect(x, y, 36, 36, 9).fill('#FACC15');
  // Minimalist auto-rickshaw vector silhouette inside badge
  doc.fillColor('#111827');
  // Canopy / roof
  doc.moveTo(x + 9, y + 16)
    .lineTo(x + 12, y + 9)
    .lineTo(x + 25, y + 9)
    .lineTo(x + 27, y + 16)
    .closePath()
    .fill();
  // Body
  doc.roundedRect(x + 7, y + 16, 22, 8, 3).fill('#111827');
  // Windshield cutout
  doc.roundedRect(x + 18, y + 11, 6, 4, 1).fill('#FACC15');
  // Wheels
  doc.circle(x + 12, y + 26, 3).fill('#111827');
  doc.circle(x + 24, y + 26, 3).fill('#111827');
  doc.restore();
}

function drawSectionHeader(doc, title, y) {
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(12).text(title, 44, y);
  doc.moveTo(44, y + 17).lineTo(551, y + 17).lineWidth(0.75).strokeColor('#E5E7EB').stroke();
  return y + 26;
}

function drawTableHeader(doc, columns, y) {
  doc.save();
  doc.roundedRect(44, y, 507, 22, 4).fill('#F3F4F6');
  doc.fillColor('#374151').font('Helvetica-Bold').fontSize(8.5);
  for (const col of columns) {
    doc.text(col.label, col.x, y + 7, {
      width: col.width,
      align: col.align || 'left',
    });
  }
  doc.restore();
  return y + 26;
}

/**
 * Generates and streams a branded Autoz PDF statement to an Express response.
 */
export function streamStatementPDF(res, payload) {
  const {
    title = 'Financial Statement',
    subtitle = '',
    companyName = 'Autoz Fleet',
    supportEmail = 'support@autoz.app',
    supportPhone = '',
    currencySymbol = '₹',
    periodLabel = 'All Time',
    owner = null,
    summary = { totalEarnings: 0, totalReceived: 0, pendingBalance: 0 },
    earnings = [],
    payments = [],
    ownerBreakdown = [],
    fileName = 'autoz-statement.pdf',
  } = payload;

  const doc = new PDFDocument({
    size: 'A4',
    margin: 44,
    bufferPages: true,
    info: {
      Title: `${companyName} - ${title}`,
      Author: companyName,
    },
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

  doc.pipe(res);

  // Header
  drawAutozLogo(doc, 44, 38);
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(18).text(companyName, 90, 40);
  doc.fillColor('#6B7280').font('Helvetica').fontSize(9).text('Auto Earnings & Payment Statement', 90, 61);

  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(13).text(title, 300, 40, {
    width: 251,
    align: 'right',
  });
  doc.fillColor('#6B7280').font('Helvetica').fontSize(9).text(`Period: ${periodLabel}`, 300, 58, {
    width: 251,
    align: 'right',
  });
  if (subtitle) {
    doc.text(subtitle, 300, 70, { width: 251, align: 'right' });
  }

  doc.moveTo(44, 88).lineTo(551, 88).lineWidth(1).strokeColor('#E5E7EB').stroke();

  let cursorY = 102;

  // Owner Details Box (if personal or owner-specific report)
  if (owner) {
    doc.roundedRect(44, cursorY, 507, 56, 8).fillAndStroke('#FAFAFA', '#E5E7EB');
    doc.fillColor('#6B7280').font('Helvetica-Bold').fontSize(8).text('AUTO OWNER', 58, cursorY + 10);
    doc.fillColor('#111827').font('Helvetica-Bold').fontSize(11).text(owner.name || '-', 58, cursorY + 22);
    doc.fillColor('#4B5563').font('Helvetica').fontSize(8.5).text(
      `${owner.email || ''}${owner.phone ? `  |  ${owner.phone}` : ''}`,
      58,
      cursorY + 38
    );

    doc.fillColor('#6B7280').font('Helvetica-Bold').fontSize(8).text('VEHICLE', 360, cursorY + 10, {
      width: 177,
      align: 'right',
    });
    doc.fillColor('#111827').font('Helvetica-Bold').fontSize(11).text(
      owner.vehicleNumber || 'Not Assigned',
      360,
      cursorY + 22,
      { width: 177, align: 'right' }
    );
    doc.fillColor('#4B5563').font('Helvetica').fontSize(8.5).text(
      owner.vehicleModel || 'Auto Rickshaw',
      360,
      cursorY + 38,
      { width: 177, align: 'right' }
    );
    cursorY += 70;
  }

  // Summary Cards
  const cardWidth = 161;
  const gap = 12;
  const cards = [
    {
      label: 'TOTAL EARNINGS',
      value: formatCurrency(summary.totalEarnings, currencySymbol),
      bg: '#FFFBEB',
      border: '#FDE68A',
      accent: '#92400E',
    },
    {
      label: 'TOTAL RECEIVED',
      value: formatCurrency(summary.totalReceived, currencySymbol),
      bg: '#ECFDF5',
      border: '#A7F3D0',
      accent: '#065F46',
    },
    {
      label: 'PENDING BALANCE',
      value: formatCurrency(summary.pendingBalance, currencySymbol),
      bg: '#F3F4F6',
      border: '#D1D5DB',
      accent: '#111827',
    },
  ];

  cards.forEach((card, index) => {
    const cx = 44 + index * (cardWidth + gap);
    doc.roundedRect(cx, cursorY, cardWidth, 56, 8).fillAndStroke(card.bg, card.border);
    doc.fillColor(card.accent).font('Helvetica-Bold').fontSize(7.5).text(card.label, cx + 12, cursorY + 12);
    doc.fillColor('#111827').font('Helvetica-Bold').fontSize(13).text(card.value, cx + 12, cursorY + 28, {
      width: cardWidth - 24,
    });
  });

  cursorY += 74;

  // Owner Breakdown (for Admin Overall Reports)
  if (ownerBreakdown.length > 0) {
    if (cursorY > 680) {
      doc.addPage();
      cursorY = 48;
    }
    cursorY = drawSectionHeader(doc, `Owner Summary (${ownerBreakdown.length})`, cursorY);
    const cols = [
      { label: 'Owner', x: 50, width: 150 },
      { label: 'Vehicle', x: 205, width: 85 },
      { label: 'Earnings', x: 295, width: 80, align: 'right' },
      { label: 'Received', x: 380, width: 80, align: 'right' },
      { label: 'Pending', x: 465, width: 80, align: 'right' },
    ];
    cursorY = drawTableHeader(doc, cols, cursorY);

    for (const row of ownerBreakdown) {
      if (cursorY > 750) {
        doc.addPage();
        cursorY = 48;
        cursorY = drawTableHeader(doc, cols, cursorY);
      }
      doc.fillColor('#111827').font('Helvetica').fontSize(8.5);
      doc.text(row.name || '-', 50, cursorY, { width: 150, ellipsis: true });
      doc.fillColor('#4B5563').text(row.vehicleNumber || '-', 205, cursorY, { width: 85, ellipsis: true });
      doc.fillColor('#111827').text(formatCurrency(row.totalEarnings, currencySymbol), 295, cursorY, {
        width: 80,
        align: 'right',
      });
      doc.text(formatCurrency(row.totalReceived, currencySymbol), 380, cursorY, {
        width: 80,
        align: 'right',
      });
      doc.font('Helvetica-Bold').text(formatCurrency(row.pendingBalance, currencySymbol), 465, cursorY, {
        width: 80,
        align: 'right',
      });
      cursorY += 18;
      doc.moveTo(44, cursorY - 4).lineTo(551, cursorY - 4).lineWidth(0.4).strokeColor('#F3F4F6').stroke();
    }
    cursorY += 14;
  }

  // Earnings Table
  if (cursorY > 680) {
    doc.addPage();
    cursorY = 48;
  }
  cursorY = drawSectionHeader(doc, `Earnings History (${earnings.length})`, cursorY);
  if (earnings.length === 0) {
    doc.fillColor('#6B7280').font('Helvetica').fontSize(9).text('No earnings recorded in this period.', 48, cursorY);
    cursorY += 24;
  } else {
    const eCols = owner
      ? [
          { label: 'Date', x: 50, width: 85 },
          { label: 'Description', x: 145, width: 295 },
          { label: 'Amount', x: 445, width: 100, align: 'right' },
        ]
      : [
          { label: 'Date', x: 50, width: 75 },
          { label: 'Owner', x: 130, width: 135 },
          { label: 'Description', x: 270, width: 170 },
          { label: 'Amount', x: 445, width: 100, align: 'right' },
        ];
    cursorY = drawTableHeader(doc, eCols, cursorY);

    for (const item of earnings) {
      if (cursorY > 750) {
        doc.addPage();
        cursorY = 48;
        cursorY = drawTableHeader(doc, eCols, cursorY);
      }
      doc.fillColor('#111827').font('Helvetica').fontSize(8.5);
      if (owner) {
        doc.text(item.dateString, 50, cursorY, { width: 85 });
        doc.fillColor('#4B5563').text(item.description || 'Daily auto earning', 145, cursorY, {
          width: 295,
          ellipsis: true,
        });
        doc.fillColor('#111827').font('Helvetica-Bold').text(
          formatCurrency(item.amount, currencySymbol),
          445,
          cursorY,
          { width: 100, align: 'right' }
        );
      } else {
        doc.text(item.dateString, 50, cursorY, { width: 75 });
        doc.text(item.ownerId?.name || '-', 130, cursorY, { width: 135, ellipsis: true });
        doc.fillColor('#4B5563').text(item.description || 'Daily auto earning', 270, cursorY, {
          width: 170,
          ellipsis: true,
        });
        doc.fillColor('#111827').font('Helvetica-Bold').text(
          formatCurrency(item.amount, currencySymbol),
          445,
          cursorY,
          { width: 100, align: 'right' }
        );
      }
      cursorY += 18;
      doc.moveTo(44, cursorY - 4).lineTo(551, cursorY - 4).lineWidth(0.4).strokeColor('#F3F4F6').stroke();
    }
    cursorY += 14;
  }

  // Payments Table
  if (cursorY > 680) {
    doc.addPage();
    cursorY = 48;
  }
  cursorY = drawSectionHeader(doc, `Payments History (${payments.length})`, cursorY);
  if (payments.length === 0) {
    doc.fillColor('#6B7280').font('Helvetica').fontSize(9).text('No payments recorded in this period.', 48, cursorY);
    cursorY += 24;
  } else {
    const pCols = owner
      ? [
          { label: 'Date', x: 50, width: 75 },
          { label: 'Method', x: 130, width: 85 },
          { label: 'Reference / Notes', x: 220, width: 220 },
          { label: 'Amount', x: 445, width: 100, align: 'right' },
        ]
      : [
          { label: 'Date', x: 50, width: 70 },
          { label: 'Owner', x: 125, width: 120 },
          { label: 'Method', x: 250, width: 75 },
          { label: 'Ref / Notes', x: 330, width: 115 },
          { label: 'Amount', x: 445, width: 100, align: 'right' },
        ];
    cursorY = drawTableHeader(doc, pCols, cursorY);

    for (const item of payments) {
      if (cursorY > 750) {
        doc.addPage();
        cursorY = 48;
        cursorY = drawTableHeader(doc, pCols, cursorY);
      }
      const refText = [item.transactionRef, item.description].filter(Boolean).join(' - ') || '-';
      doc.fillColor('#111827').font('Helvetica').fontSize(8.5);
      if (owner) {
        doc.text(item.dateString, 50, cursorY, { width: 75 });
        doc.text(item.method, 130, cursorY, { width: 85 });
        doc.fillColor('#4B5563').text(refText, 220, cursorY, { width: 220, ellipsis: true });
        doc.fillColor('#065F46').font('Helvetica-Bold').text(
          formatCurrency(item.amount, currencySymbol),
          445,
          cursorY,
          { width: 100, align: 'right' }
        );
      } else {
        doc.text(item.dateString, 50, cursorY, { width: 70 });
        doc.text(item.ownerId?.name || '-', 125, cursorY, { width: 120, ellipsis: true });
        doc.text(item.method, 250, cursorY, { width: 75 });
        doc.fillColor('#4B5563').text(refText, 330, cursorY, { width: 115, ellipsis: true });
        doc.fillColor('#065F46').font('Helvetica-Bold').text(
          formatCurrency(item.amount, currencySymbol),
          445,
          cursorY,
          { width: 100, align: 'right' }
        );
      }
      cursorY += 18;
      doc.moveTo(44, cursorY - 4).lineTo(551, cursorY - 4).lineWidth(0.4).strokeColor('#F3F4F6').stroke();
    }
  }

  // Page Footers
  const pages = doc.bufferedPageRange();
  const generatedStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  for (let i = 0; i < pages.count; i += 1) {
    doc.switchToPage(i);
    doc.fillColor('#9CA3AF').font('Helvetica').fontSize(7.5);
    doc.text(
      `Generated by ${companyName} on ${generatedStr} IST  |  ${supportEmail}${supportPhone ? `  |  ${supportPhone}` : ''}`,
      44,
      790,
      { width: 410, lineBreak: false }
    );
    doc.text(`Page ${i + 1} of ${pages.count}`, 460, 790, { width: 91, align: 'right', lineBreak: false });
  }

  doc.end();
}
