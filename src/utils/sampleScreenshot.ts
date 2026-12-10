export function createSampleScreenshotDataUrl(): string {
  const width = 1200;
  const height = 760;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Outer browser backdrop
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, width, height);

  // Browser window frame
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 48, 40, width - 96, height - 80, 14);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top browser chrome
  ctx.fillStyle = '#f8fafc';
  roundRectTop(ctx, 48, 40, width - 96, 52, 14);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(48, 92);
  ctx.lineTo(width - 48, 92);
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  // Window dots
  ['#ef4444', '#f59e0b', '#22c55e'].forEach((color, idx) => {
    ctx.beginPath();
    ctx.arc(80 + idx * 20, 66, 6, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });

  // URL bar
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 360, 52, 480, 28, 6);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();
  ctx.fillStyle = '#64748b';
  ctx.font = '500 13px Arial, sans-serif';
  ctx.fillText('portal.acme-billing.example/invoices/2026-08', 380, 71);

  // App Sidebar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(49, 93, 210, height - 134);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 17px Arial, sans-serif';
  ctx.fillText('Acme Workspace', 74, 134);

  const navItems = ['Overview', 'Invoices', 'Team Members', 'API Keys', 'Security'];
  navItems.forEach((label, i) => {
    const y = 178 + i * 42;
    if (i === 1) {
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, 64, y - 22, 180, 34, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
    } else {
      ctx.fillStyle = '#94a3b8';
    }
    ctx.font = '500 14px Arial, sans-serif';
    ctx.fillText(label, 80, y);
  });

  // Main Panel Header
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 24px Arial, sans-serif';
  ctx.fillText('Invoice #INV-2026-8419', 292, 146);

  ctx.fillStyle = '#64748b';
  ctx.font = '400 14px Arial, sans-serif';
  ctx.fillText('Issued August 14, 2026 · Quarterly Team Plan', 292, 172);

  // Paid Status Tag
  ctx.fillStyle = '#dcfce7';
  roundRect(ctx, 1020, 128, 86, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#15803d';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillText('PAID', 1047, 148);

  // Customer Contact Info Card (great for testing Blur / Pixelate / Text Replacement)
  ctx.fillStyle = '#f8fafc';
  roundRect(ctx, 292, 204, 814, 152, 10);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText('Account Holder Details (Sensitive Info Sample)', 318, 236);

  ctx.fillStyle = '#64748b';
  ctx.font = '500 13px Arial, sans-serif';
  ctx.fillText('Full Name', 318, 272);
  ctx.fillText('Billing Email', 560, 272);
  ctx.fillText('Phone Number', 840, 272);

  ctx.fillStyle = '#0f172a';
  ctx.font = '600 15px Arial, sans-serif';
  ctx.fillText('Alex Morgan', 318, 296);
  ctx.fillText('alex.morgan@example.com', 560, 296);
  ctx.fillText('+1 (555) 019-2834', 840, 296);

  ctx.fillStyle = '#64748b';
  ctx.font = '500 13px Arial, sans-serif';
  ctx.fillText('Workspace ID: ws_live_99482710_sample', 318, 334);

  // Line items table
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 292, 382, 814, 274, 10);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  roundRectTop(ctx, 292, 382, 814, 42, 10);
  ctx.fill();

  ctx.fillStyle = '#475569';
  ctx.font = '600 13px Arial, sans-serif';
  ctx.fillText('DESCRIPTION', 318, 408);
  ctx.fillText('SEATS', 760, 408);
  ctx.fillText('AMOUNT', 1000, 408);

  const rows = [
    ['Core Workspace Plan (Quarterly)', '12 seats', '$420.00'],
    ['Dedicated Audit Export Add-on', '1 team', '$90.00'],
    ['Priority Support Retainer', 'Included', '$0.00'],
  ];

  rows.forEach((row, idx) => {
    const y = 460 + idx * 54;
    ctx.beginPath();
    ctx.moveTo(292, y - 34);
    ctx.lineTo(1106, y - 34);
    ctx.strokeStyle = '#f1f5f9';
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '500 14px Arial, sans-serif';
    ctx.fillText(row[0], 318, y);
    ctx.fillStyle = '#475569';
    ctx.fillText(row[1], 760, y);
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 14px Arial, sans-serif';
    ctx.fillText(row[2], 1000, y);
  });

  // Total Row
  ctx.beginPath();
  ctx.moveTo(292, 594);
  ctx.lineTo(1106, 594);
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 16px Arial, sans-serif';
  ctx.fillText('Total Charged', 760, 630);
  ctx.fillStyle = '#2563eb';
  ctx.fillText('$510.00 USD', 982, 630);

  return canvas.toDataURL('image/png');
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function roundRectTop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
