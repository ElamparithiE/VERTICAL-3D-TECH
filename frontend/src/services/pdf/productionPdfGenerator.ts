import { jsPDF } from 'jspdf';
import {
  CANOPY_PRODUCT_DEFINITION,
  CANOPY_SURFACES,
  ConfigurationData,
  SurfaceId,
  getSizeSpec,
} from '@configurator/shared';
import { getSceneController } from '../three/screenshotCapture';
import { formatCurrency } from '../../utils/colorUtils';

export interface PdfCustomerInfo {
  customerName?: string;
  email?: string;
  phone?: string;
  organization?: string;
  eventDate?: string;
  designNotes?: string;
}

export async function generateProductionSummaryPdf(
  config: ConfigurationData,
  customer?: PdfCustomerInfo,
): Promise<{ fileName: string; heroPreviewDataUrl?: string }> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = 14;

  const sceneCtrl = getSceneController();
  const views = sceneCtrl ? await sceneCtrl.captureViews() : null;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('ELAMPARITHI — PRODUCTION SPECIFICATION', margin, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(241, 178, 65);
  doc.text(`Configuration ID: ${config.id}`, margin, 19);
  doc.setTextColor(203, 213, 225);
  doc.text(`Generated: ${new Date().toLocaleString()}`, pageW - margin, 19, { align: 'right' });
  doc.text(`Currency: ${config.pricing.currency}`, pageW - margin, 12, { align: 'right' });

  y = 35;

  // Hero 3D Preview + Core Specifications Side-by-Side
  const sizeSpec = getSizeSpec(config.size);
  if (views?.hero3d) {
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, 82, 56);
    doc.addImage(views.hero3d, 'PNG', margin + 1, y + 1, 80, 54);
  }

  const specX = margin + 87;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(CANOPY_PRODUCT_DEFINITION.name, specX, y + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const specRows: Array<[string, string]> = [
    ['Tent Size:', `${sizeSpec.label} (${sizeSpec.mappingMode === 'exact' ? 'Exact GLB' : 'Adapted'})`],
    ['Setup Type:', config.setupType === 'canopy-frame' ? 'Canopy + Frame' : 'Canopy Only'],
    ['Back Wall:', config.walls.back],
    ['Side Walls:', `L: ${config.walls.leftSide} / R: ${config.walls.rightSide}`],
    ['Front Wall:', `${config.walls.front} (${config.walls.printType})`],
    ['Quantity:', `${config.quantity} unit(s)`],
    ['Branding Style:', `${config.branding.style.toUpperCase()} · Variant ${config.branding.variant}`],
    ['Canopy Text:', config.branding.text || 'None'],
  ];

  let sy = y + 12;
  for (const [label, value] of specRows) {
    doc.setFont('helvetica', 'bold');
    doc.text(label, specX, sy);
    doc.setFont('helvetica', 'normal');
    doc.text(value, specX + 28, sy, { maxWidth: contentW - 115 });
    sy += 5.5;
  }

  y += 63;

  // Colors & Logo Info Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin, y, contentW, 20, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('FABRIC COLORS & ARTWORK', margin + 4, y + 6);

  // Color swatches
  const drawSwatch = (hex: string, label: string, sx: number, syPos: number) => {
    const r = parseInt(hex.slice(1, 3), 16) || 0;
    const g = parseInt(hex.slice(3, 5), 16) || 0;
    const b = parseInt(hex.slice(5, 7), 16) || 0;
    doc.setFillColor(r, g, b);
    doc.setDrawColor(148, 163, 184);
    doc.rect(sx, syPos - 3.5, 5, 5, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`${label}: ${hex}`, sx + 7, syPos);
  };

  drawSwatch(config.colors.primary, 'Primary', margin + 4, y + 14);
  drawSwatch(config.colors.secondary, 'Secondary', margin + 48, y + 14);

  const logoDesc = config.branding.logo
    ? `${config.branding.logo.name} (${config.branding.logo.isVector ? 'Vector SVG' : 'Raster'}, ${config.branding.logo.removeBackground ? 'BG Removed' : 'Original BG'})`
    : 'No uploaded logo';
  doc.text(`Logo: ${logoDesc}`, margin + 96, y + 14, { maxWidth: contentW - 100 });

  y += 26;

  // Customer Details & Design Notes (if provided)
  const notes = customer?.designNotes || config.branding.customNotes;
  if (customer?.customerName || customer?.email || notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('CUSTOMER & PRODUCTION NOTES', margin, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const custParts = [
      customer?.customerName ? `Name: ${customer.customerName}` : '',
      customer?.email ? `Email: ${customer.email}` : '',
      customer?.phone ? `Phone: ${customer.phone}` : '',
      customer?.organization ? `Org: ${customer.organization}` : '',
      customer?.eventDate ? `Event Date: ${customer.eventDate}` : '',
    ].filter(Boolean);
    if (custParts.length > 0) {
      doc.text(custParts.join('  |  '), margin, y + 3, { maxWidth: contentW });
      y += 6;
    }
    if (notes) {
      const splitNotes = doc.splitTextToSize(`Notes: ${notes}`, contentW);
      doc.text(splitNotes, margin, y + 3);
      y += splitNotes.length * 4 + 4;
    } else {
      y += 3;
    }
  }

  // Pricing Breakdown Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`PRICING SUMMARY (${config.pricing.currency})`, margin, y + 2);
  y += 6;

  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentW, 7, 'F');
  doc.setFontSize(8.5);
  doc.text('Item / Line Description', margin + 3, y + 4.8);
  doc.text('Unit', pageW - margin - 38, y + 4.8, { align: 'right' });
  doc.text('Total', pageW - margin - 3, y + 4.8, { align: 'right' });
  y += 7;

  doc.setFont('helvetica', 'normal');
  for (const item of config.pricing.breakdown) {
    doc.text(item.label, margin + 3, y + 4.8, { maxWidth: contentW - 55 });
    doc.text(formatCurrency(item.unitAmount, config.pricing.currency), pageW - margin - 38, y + 4.8, {
      align: 'right',
    });
    doc.text(formatCurrency(item.totalAmount, config.pricing.currency), pageW - margin - 3, y + 4.8, {
      align: 'right',
    });
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 6.5, pageW - margin, y + 6.5);
    y += 6.8;
  }

  y += 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(
    `Unit Price: ${formatCurrency(config.pricing.unitPrice)}  |  Branding Charges: ${formatCurrency(config.pricing.brandingPrice)}  |  Subtotal: ${formatCurrency(config.pricing.subtotal)}`,
    margin,
    y + 3,
  );
  doc.setFontSize(11);
  doc.text(`FINAL TOTAL: ${formatCurrency(config.pricing.total)} ${config.pricing.currency}`, pageW - margin, y + 3, {
    align: 'right',
  });

  // Shopify Order & Attachment Reference Block
  y += 10;
  const shopifySku = `CANOPY-${config.size.replace('.', '').toUpperCase()}-${config.setupType === 'canopy-frame' ? 'FRM' : 'TOP'}`;
  const designRef = `DES-${config.id}-${config.branding.style.toUpperCase()}`;
  const pdfFileName = `ELAMPARITHI-Production-${config.id}-${config.size}.pdf`;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, contentW, 20, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('SHOPIFY ORDER & LINE-ITEM ATTACHMENT METADATA', margin + 4, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `SKU: ${shopifySku}   |   Design Ref: ${designRef}   |   Config ID: ${config.id}`,
    margin + 4,
    y + 12,
  );
  doc.text(
    `Attachment File: ${pdfFileName}   |   Status: Structured for Shopify Order Attachment / Metafield`,
    margin + 4,
    y + 17,
  );

  // Page 2: Multi-Angle 3D Previews + Customized Surface Element Coordinates
  doc.addPage();
  y = 14;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('MULTI-ANGLE 3D RENDER PREVIEWS', margin, y);
  y += 6;

  if (views) {
    const gridW = (contentW - 6) / 2;
    const gridH = 50;
    const angleItems: Array<{ label: string; src: string }> = [
      { label: 'Front View', src: views.front },
      { label: 'Side View', src: views.side },
      { label: 'Top View', src: views.top },
      { label: 'Back View', src: views.back },
    ];

    angleItems.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px = margin + col * (gridW + 6);
      const py = y + row * (gridH + 10);
      doc.setDrawColor(203, 213, 225);
      doc.rect(px, py, gridW, gridH);
      doc.addImage(item.src, 'PNG', px + 1, py + 1, gridW - 2, gridH - 2);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text(item.label, px, py + gridH + 4.5);
    });
    y += (gridH + 10) * 2 + 4;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.text('3D canvas screenshots unavailable in headless mode.', margin, y + 5);
    y += 12;
  }

  // Customized Surfaces & Element Placement Details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('CUSTOMIZED SURFACES & ELEMENT COORDINATES', margin, y);
  y += 6;

  const activeSurfaces = CANOPY_SURFACES.filter(
    (s) => config.surfaces[s.id as SurfaceId]?.some((el) => el.visible),
  );

  if (activeSurfaces.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('No custom design elements placed on canopy surfaces.', margin, y);
  } else {
    doc.setFontSize(8.2);
    for (const surface of activeSurfaces) {
      if (y > 268) {
        doc.addPage();
        y = 16;
      }
      const els = config.surfaces[surface.id].filter((e) => e.visible);
      doc.setFont('helvetica', 'bold');
      doc.text(`${surface.label} (${els.length} element${els.length > 1 ? 's' : ''})`, margin, y);
      y += 4.5;
      doc.setFont('helvetica', 'normal');

      for (const el of els) {
        const desc =
          el.type === 'text'
            ? `Text "${el.text}" (${el.fontFamily}, ${el.color})`
            : `Image "${el.name}" (${el.removeBackground ? 'BG Removed' : 'Original'})`;
        const coords = `X=${(el.x * 100).toFixed(0)}% Y=${(el.y * 100).toFixed(0)}% W=${(el.width * 100).toFixed(0)}% H=${(el.height * 100).toFixed(0)}% Rot=${Math.round(el.rotation)}°`;
        doc.text(`• ${desc} — ${coords}`, margin + 4, y, { maxWidth: contentW - 4 });
        y += 4.5;
      }
      y += 2;
    }
  }

  const fileName = `ELAMPARITHI-Production-${config.id}-${config.size}.pdf`;
  doc.save(fileName);
  return { fileName, heroPreviewDataUrl: views?.hero3d };
}
