import React, { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Check, Download, FileText, QrCode, Share2 } from 'lucide-react';

const PlantQrCard = ({ plant, compact = false, className = '', onRegenerate = null }) => {
  const canvasRef = useRef(null);
  const wrapperRef = useRef(null);
  const [busy, setBusy] = useState('');
  const [copied, setCopied] = useState(false);
  const qrValue =
    plant?.qr?.qr_url ||
    plant?.qr_code_url ||
    `${window.location.origin}/p/${encodeURIComponent(plant?.id || '')}`;
  const plantCode = plant?.qr?.identifiant || plant?.code || plant?.id || '';
  const plantName = plant?.nom_commun || plant?.espece || 'Plante Naatal';

  const getCanvas = () => canvasRef.current || wrapperRef.current?.querySelector('canvas') || null;

  const downloadPng = () => {
    const canvas = getCanvas();
    if (!canvas) return;
    setBusy('png');
    try {
      const link = document.createElement('a');
      link.download = `QR-${plantCode || 'naatal'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setBusy('');
    }
  };

  const downloadPdf = async () => {
    const canvas = getCanvas();
    if (!canvas) return;
    setBusy('pdf');
    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a6' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      pdf.setFillColor(11, 59, 46);
      pdf.rect(0, 0, pageWidth, 30, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14);
      pdf.text('Naatal Dakar', pageWidth / 2, 12, { align: 'center' });
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.text('Green Rewards — Inventaire végétal citoyen', pageWidth / 2, 19, { align: 'center' });

      pdf.setTextColor(16, 35, 27);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(12);
      pdf.text(plantName, pageWidth / 2, 43, { align: 'center', maxWidth: pageWidth - 24 });
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(14, 138, 95);
      pdf.text(plantCode, pageWidth / 2, 51, { align: 'center' });

      const qrSize = 68;
      const qrX = (pageWidth - qrSize) / 2;
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', qrX, 58, qrSize, qrSize);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7);
      pdf.setTextColor(95, 114, 105);
      pdf.text('Scanner pour découvrir la fiche numérique de la plante', pageWidth / 2, 132, {
        align: 'center'
      });
      pdf.text(qrValue, pageWidth / 2, 138, { align: 'center', maxWidth: pageWidth - 20 });
      pdf.save(`QR-${plantCode || 'naatal'}.pdf`);
    } finally {
      setBusy('');
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(qrValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      // Presse-papiers indisponible.
    }
  };

  return (
    <div className={`rounded-3xl border border-emerald-100 bg-gradient-to-br from-white via-emerald-50/40 to-white p-4 shadow-soft ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="section-eyebrow">
            <QrCode size={13} /> QR code individuel
          </p>
          {!compact && (
            <p className="mt-1 text-xs text-naatal-muted">
              Permanent, unique et lié à la fiche numérique.
            </p>
          )}
        </div>
        <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-mono text-[11px] font-bold text-naatal-green-dark">
          {plantCode}
        </span>
      </div>

      <div className="mt-4 flex flex-col items-center">
        <div ref={wrapperRef} className="rounded-2xl border border-emerald-100 bg-white p-3 shadow-sm">
          <QRCodeCanvas
            ref={canvasRef}
            value={qrValue}
            size={compact ? 148 : 188}
            level="M"
            includeMargin
            bgColor="#ffffff"
            fgColor="#0B3B2E"
          />
        </div>
        <p className="mt-2 max-w-full break-all text-center text-[10px] text-naatal-muted">{qrValue}</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={downloadPng} disabled={busy === 'png'} className="btn-secondary !px-3 !py-2 text-xs">
          <Download size={14} /> {busy === 'png' ? '...' : 'PNG'}
        </button>
        <button type="button" onClick={downloadPdf} disabled={busy === 'pdf'} className="btn-secondary !px-3 !py-2 text-xs">
          <FileText size={14} /> {busy === 'pdf' ? '...' : 'PDF'}
        </button>
      </div>
      <button type="button" onClick={copyLink} className="btn-ghost mt-1 w-full !py-2 text-xs">
        {copied ? <Check size={14} /> : <Share2 size={14} />}
        {copied ? 'Lien copié' : 'Copier le lien de la fiche'}
      </button>
      {onRegenerate && (
        <button
          type="button"
          onClick={onRegenerate}
          className="btn-ghost mt-1 w-full !py-2 text-xs text-amber-700 hover:bg-amber-50"
        >
          <QrCode size={14} /> Régénérer le QR code
        </button>
      )}
    </div>
  );
};

export default PlantQrCard;
