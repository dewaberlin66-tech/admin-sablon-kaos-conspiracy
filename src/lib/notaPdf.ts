import { jsPDF } from 'jspdf';
import {
  formatDateTimeID,
  formatRupiah,
  getPaymentStatusLabel,
  STORE_DEFAULTS,
} from './constants';
import type { Order, StoreSettings } from '../types';

interface LoadedImage {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

function loadImageAsDataUrl(
  src: string,
  options: { transparentWhite?: boolean; rotateDeg?: number; preferPng?: boolean } = {}
): Promise<LoadedImage | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 200;
        const h = img.naturalHeight || img.height || 200;
        const rad = ((options.rotateDeg || 0) * Math.PI) / 180;
        const cos = Math.abs(Math.cos(rad));
        const sin = Math.abs(Math.sin(rad));
        const outW = Math.ceil(w * cos + h * sin);
        const outH = Math.ceil(w * sin + h * cos);

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.save();
        ctx.translate(outW / 2, outH / 2);
        if (rad !== 0) {
          ctx.rotate(rad);
        }
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        ctx.restore();

        if (options.transparentWhite) {
          const imageData = ctx.getImageData(0, 0, outW, outH);
          const data = imageData.data;
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const a = data[i + 3];
            if (a === 0) continue;
            const minChannel = Math.min(r, g, b);
            const avg = (r + g + b) / 3;
            if (minChannel > 225 && avg > 232) {
              data[i + 3] = 0;
            } else if (minChannel > 195 && avg > 205) {
              const factor = Math.max(0, Math.min(1, (232 - avg) / 27));
              data[i + 3] = Math.round(a * factor);
            }
          }
          ctx.putImageData(imageData, 0, 0);
        }

        const usePng = Boolean(options.transparentWhite || options.preferPng);
        const format: 'PNG' | 'JPEG' = usePng ? 'PNG' : 'JPEG';
        const dataUrl = usePng
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', 0.92);

        resolve({ dataUrl, format, width: outW, height: outH });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function downloadNotaPdf(
  order: Order,
  settings?: StoreSettings
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm

  const brandName = settings?.brandName || STORE_DEFAULTS.brandName;
  const storeAddress = settings?.address || STORE_DEFAULTS.address;
  const storePostal = settings?.postalCode || STORE_DEFAULTS.postalCode;
  const storeWhatsapp = settings?.whatsapp || STORE_DEFAULTS.whatsapp;

  const [logoImg, sigImg, stampImg] = await Promise.all([
    loadImageAsDataUrl(STORE_DEFAULTS.logoSrc, { preferPng: false }),
    loadImageAsDataUrl(STORE_DEFAULTS.ownerSignatureSrc, { transparentWhite: true }),
    loadImageAsDataUrl(STORE_DEFAULTS.storeStampSrc, {
      transparentWhite: true,
      rotateDeg: -6,
    }),
  ]);

  let y = 14;

  // --- Header Nota ---
  if (logoImg) {
    doc.addImage(logoImg.dataUrl, logoImg.format, marginX, y, 18, 18);
  } else {
    doc.setFillColor(9, 9, 11);
    doc.roundedRect(marginX, y, 18, 18, 2, 2, 'F');
  }

  const brandX = marginX + 22;
  doc.setTextColor(9, 9, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text(brandName, brandX, y + 4.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(63, 63, 70);
  doc.text(STORE_DEFAULTS.appName, brandX, y + 9.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(82, 82, 91);
  const addressLines = doc.splitTextToSize(`${storeAddress} ${storePostal}`, 82) as string[];
  doc.text(addressLines, brandX, y + 13.5);
  const waY = y + 13.5 + addressLines.length * 3.5;
  doc.text(`WA / Telp: ${storeWhatsapp}`, brandX, waY);

  // Right side badge + metadata
  const badgeW = 40;
  const badgeH = 7;
  doc.setFillColor(9, 9, 11);
  doc.roundedRect(pageWidth - marginX - badgeW, y, badgeW, badgeH, 1.5, 1.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('NOTA PESANAN', pageWidth - marginX - badgeW / 2, y + 4.8, { align: 'center' });

  doc.setTextColor(9, 9, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(order.orderNumber, pageWidth - marginX, y + 12, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(82, 82, 91);
  doc.text(`Tanggal: ${formatDateTimeID(order.createdAt)}`, pageWidth - marginX, y + 16, {
    align: 'right',
  });
  let metaNextY = y + 19.8;
  if (order.dueDate) {
    doc.text(`Target Selesai: ${order.dueDate}`, pageWidth - marginX, metaNextY, {
      align: 'right',
    });
    metaNextY += 3.8;
  }
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(39, 39, 42);
  doc.text(`Status: ${order.status}`, pageWidth - marginX, metaNextY, {
    align: 'right',
  });

  y = Math.max(waY + 4, metaNextY + 4);
  doc.setDrawColor(9, 9, 11);
  doc.setLineWidth(0.6);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 5;

  // --- Customer Box ---
  const custAddrLines = doc.splitTextToSize(order.shippingAddress || '-', 84) as string[];
  const custNotesLines = order.notes
    ? (doc.splitTextToSize(`Catatan: ${order.notes}`, 84) as string[])
    : [];
  const rightColHeight = 8 + custAddrLines.length * 3.6 + custNotesLines.length * 3.6;
  const custBoxHeight = Math.max(20, rightColHeight + 4);

  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, y, contentWidth, custBoxHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(113, 113, 122);
  doc.text('KEPADA PELANGGAN', marginX + 4, y + 5);
  doc.text('ALAMAT PENGIRIMAN & CATATAN', marginX + 94, y + 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(9, 9, 11);
  doc.text(order.customerName, marginX + 4, y + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(63, 63, 70);
  doc.text(order.customerPhone, marginX + 4, y + 14.5);

  doc.setFontSize(8.2);
  doc.text(custAddrLines, marginX + 94, y + 9.5);
  if (custNotesLines.length > 0) {
    doc.setTextColor(113, 113, 122);
    doc.text(custNotesLines, marginX + 94, y + 9.5 + custAddrLines.length * 3.6 + 1);
  }

  y += custBoxHeight + 5;

  // --- Order Items Table ---
  const colNoX = marginX;
  const colItemX = marginX + 10;
  const colQtyX = marginX + 114;
  const colPriceX = marginX + 130;
  const colTotalX = pageWidth - marginX;

  const drawTableHeader = (headerY: number) => {
    doc.setFillColor(244, 244, 245);
    doc.setDrawColor(161, 161, 170);
    doc.setLineWidth(0.3);
    doc.rect(marginX, headerY, contentWidth, 8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(63, 63, 70);
    doc.text('No', colNoX + 5, headerY + 5.3, { align: 'center' });
    doc.text('Item & Spesifikasi', colItemX + 2, headerY + 5.3);
    doc.text('Qty', colQtyX + 7, headerY + 5.3, { align: 'center' });
    doc.text('Harga', colPriceX + 21, headerY + 5.3, { align: 'right' });
    doc.text('Subtotal', colTotalX - 3, headerY + 5.3, { align: 'right' });
    return headerY + 8;
  };

  y = drawTableHeader(y);

  order.items.forEach((item, idx) => {
    const itemTitleLines = doc.splitTextToSize(item.name, 98) as string[];
    const specText = `Ukuran: ${item.size}${item.sleeve ? ` · ${item.sleeve}` : ''} · Warna: ${item.color}`;
    const specLines = doc.splitTextToSize(specText, 98) as string[];
    const rowHeight = Math.max(11, itemTitleLines.length * 3.8 + specLines.length * 3.4 + 4.5);

    if (y + rowHeight > pageHeight - 40) {
      doc.addPage();
      y = 16;
      y = drawTableHeader(y);
    }

    doc.setDrawColor(228, 228, 231);
    doc.setLineWidth(0.25);
    doc.rect(marginX, y, contentWidth, rowHeight, 'S');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(82, 82, 91);
    doc.text(String(idx + 1), colNoX + 5, y + 5.2, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(9, 9, 11);
    doc.text(itemTitleLines, colItemX + 2, y + 4.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(82, 82, 91);
    doc.text(specLines, colItemX + 2, y + 4.8 + itemTitleLines.length * 3.8 + 0.6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(9, 9, 11);
    doc.text(String(item.quantity), colQtyX + 7, y + 5.2, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(63, 63, 70);
    doc.text(formatRupiah(item.unitPrice), colPriceX + 21, y + 5.2, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(9, 9, 11);
    doc.text(formatRupiah(item.lineTotal), colTotalX - 3, y + 5.2, { align: 'right' });

    y += rowHeight;
  });

  y += 5;

  // --- Payment Summary Box ---
  const summaryRows: Array<{
    label: string;
    value: string;
    bold?: boolean;
    color?: [number, number, number];
    dividerBefore?: boolean;
  }> = [
    { label: 'Subtotal', value: formatRupiah(order.subtotal) },
  ];
  if (order.discount > 0) {
    summaryRows.push({
      label: 'Diskon',
      value: `- ${formatRupiah(order.discount)}`,
      color: [4, 120, 87],
    });
  }
  if (order.shippingFee > 0) {
    summaryRows.push({
      label: 'Ongkos Kirim',
      value: formatRupiah(order.shippingFee),
    });
  }
  summaryRows.push({
    label: 'Total Tagihan',
    value: formatRupiah(order.total),
    bold: true,
    dividerBefore: true,
  });
  summaryRows.push({
    label: 'Sudah Dibayar / DP',
    value: formatRupiah(order.paidAmount),
    bold: true,
    color: [4, 120, 87],
  });
  summaryRows.push({
    label: 'Sisa Tagihan',
    value: formatRupiah(order.remainingAmount),
    bold: true,
    dividerBefore: true,
  });

  const payBoxW = 84;
  const payBoxX = pageWidth - marginX - payBoxW;
  const payBoxH = summaryRows.length * 5.2 + 11;

  if (y + payBoxH > pageHeight - 60) {
    doc.addPage();
    y = 16;
  }

  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.3);
  doc.roundedRect(payBoxX, y, payBoxW, payBoxH, 2, 2, 'FD');

  let py = y + 5.5;
  summaryRows.forEach((row) => {
    if (row.dividerBefore) {
      doc.setDrawColor(200, 200, 205);
      doc.setLineWidth(0.25);
      doc.line(payBoxX + 4, py - 3.3, payBoxX + payBoxW - 4, py - 3.3);
    }
    doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
    doc.setFontSize(row.bold ? 9 : 8.2);
    const col = row.color || (row.bold ? [9, 9, 11] : [82, 82, 91]);
    doc.setTextColor(col[0], col[1], col[2]);
    doc.text(row.label, payBoxX + 4, py);
    doc.text(row.value, payBoxX + payBoxW - 4, py, { align: 'right' });
    py += 5.2;
  });

  const payStatusText = getPaymentStatusLabel(order.paymentStatus).label;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(82, 82, 91);
  doc.text(`Status: ${payStatusText}`, payBoxX + 4, py + 0.8);
  doc.text(order.paymentMethod || '-', payBoxX + payBoxW - 4, py + 0.8, { align: 'right' });

  y += payBoxH + 7;

  // --- Divider separating items/payment from signature & stamp ---
  doc.setDrawColor(228, 228, 231);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 7;

  // Ensure signature block fits completely on current page
  if (y + 52 > pageHeight - 10) {
    doc.addPage();
    y = 20;
  }

  // Left Footer Notes
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(39, 39, 42);
  doc.text('Keterangan Nota:', marginX, y + 3);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(82, 82, 91);
  doc.text(`1. Nota ini merupakan bukti pemesanan resmi ${brandName}.`, marginX, y + 8);
  doc.text(
    '2. Harap periksa detail ukuran, warna, serta jumlah pembayaran di atas.',
    marginX,
    y + 12.2
  );
  doc.text('3. Terima kasih atas kepercayaan Anda!', marginX, y + 16.4);

  // Right Signature + Stamp Block
  const sigCenterX = 166;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(63, 63, 70);
  doc.text('Hormat Kami,', sigCenterX, y + 3, { align: 'center' });

  doc.setFontSize(7.6);
  doc.setTextColor(113, 113, 122);
  doc.text(`Pemilik ${STORE_DEFAULTS.appName}`, sigCenterX, y + 6.8, { align: 'center' });

  const sigImgY = y + 8.5;
  if (sigImg) {
    const sigH = 21;
    const sigW = Math.min(36, (sigImg.width / sigImg.height) * sigH);
    doc.addImage(sigImg.dataUrl, sigImg.format, sigCenterX - sigW / 2, sigImgY, sigW, sigH);
  }

  // Line + Owner Name
  const nameLineY = sigImgY + 23;
  doc.setDrawColor(39, 39, 42);
  doc.setLineWidth(0.35);
  doc.line(sigCenterX - 22, nameLineY, sigCenterX + 22, nameLineY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(9, 9, 11);
  doc.text(STORE_DEFAULTS.ownerFullName, sigCenterX, nameLineY + 4.5, { align: 'center' });

  // Store Stamp (drawn last with transparent white background so it overlaps slightly onto signature & name)
  if (stampImg) {
    const stampSize = 24;
    const stampX = sigCenterX - 27; // overlaps bottom-left of signature & start of 'Dewa Berlin'
    const stampY = sigImgY + 6.5; // strictly below payment summary box and divider line
    doc.addImage(stampImg.dataUrl, stampImg.format, stampX, stampY, stampSize, stampSize);
  }

  const fileName = `Nota-${order.orderNumber}.pdf`;
  doc.save(fileName);
  return fileName;
}
