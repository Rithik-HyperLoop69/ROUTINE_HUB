import React, { useEffect, useRef, useState } from 'react';
import { X, Crown, Share2, Download, Check } from 'lucide-react';

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function drawHexagon(ctx, cx, cy, radius, cornerRadius = 18) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    pts.push({
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    });
  }
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const curr = pts[i];
    const prev = pts[(i + 5) % 6];
    const next = pts[(i + 1) % 6];
    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    const p1x = curr.x - (v1x / l1) * cornerRadius;
    const p1y = curr.y - (v1y / l1) * cornerRadius;
    const p2x = curr.x + (v2x / l2) * cornerRadius;
    const p2y = curr.y + (v2y / l2) * cornerRadius;
    if (i === 0) ctx.moveTo(p1x, p1y);
    else ctx.lineTo(p1x, p1y);
    ctx.quadraticCurveTo(curr.x, curr.y, p2x, p2y);
  }
  ctx.closePath();
}

export default function CrShareCardModal({ isOpen, onClose, cr, batchSection }) {
  const canvasRef = useRef(null);
  const [format, setFormat] = useState('png');
  const [sharedMsg, setSharedMsg] = useState('');
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (isOpen) setClosing(false);
  }, [isOpen]);

  const initials = cr?.name
    ? cr.name
        .split(' ')
        .filter(Boolean)
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'CR';

  useEffect(() => {
    if (!isOpen || !cr || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const W = 760;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // 1. Deep Obsidian Base
    ctx.fillStyle = '#050b10';
    ctx.fillRect(0, 0, W, H);

    // Subtle dot matrix grid
    ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
    for (let gx = 32; gx < W; gx += 28) {
      for (let gy = 32; gy < H; gy += 28) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ambient corner glows
    const g1 = ctx.createRadialGradient(W * 0.85, H * 0.12, 10, W * 0.85, H * 0.12, 420);
    g1.addColorStop(0, 'rgba(16, 185, 129, 0.28)');
    g1.addColorStop(1, 'rgba(5, 11, 16, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(W * 0.15, H * 0.85, 10, W * 0.15, H * 0.85, 380);
    g2.addColorStop(0, 'rgba(6, 182, 212, 0.18)');
    g2.addColorStop(1, 'rgba(5, 11, 16, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // 2. Inner Glassmorphic Credential Frame
    const pad = 34;
    const frameGrad = ctx.createLinearGradient(pad, pad, W - pad, H - pad);
    frameGrad.addColorStop(0, 'rgba(14, 28, 38, 0.88)');
    frameGrad.addColorStop(1, 'rgba(8, 17, 25, 0.94)');
    ctx.fillStyle = frameGrad;
    drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 34);
    ctx.fill();

    const borderGrad = ctx.createLinearGradient(pad, pad, W - pad, H - pad);
    borderGrad.addColorStop(0, 'rgba(52, 211, 153, 0.45)');
    borderGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.18)');
    borderGrad.addColorStop(1, 'rgba(251, 191, 36, 0.35)');
    ctx.lineWidth = 2;
    ctx.strokeStyle = borderGrad;
    ctx.stroke();

    // 3. Top Bar: Routine HUB Brand + Verified Pill
    ctx.fillStyle = '#10b981';
    drawRoundedRect(ctx, 74, 74, 42, 42, 11);
    ctx.fill();
    // Cap icon inside brand square
    ctx.strokeStyle = '#050b10';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(95, 86);
    ctx.lineTo(109, 93);
    ctx.lineTo(95, 100);
    ctx.lineTo(81, 93);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(86, 96);
    ctx.lineTo(86, 103);
    ctx.quadraticCurveTo(95, 108, 104, 103);
    ctx.lineTo(104, 96);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '800 26px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('Routine', 128, 103);
    const rw = ctx.measureText('Routine ').width;
    ctx.fillStyle = '#34d399';
    ctx.fillText('HUB', 128 + rw, 103);

    // Verified pill on top-right
    ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    drawRoundedRect(ctx, W - 245, 76, 170, 38, 19);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(W - 222, 95, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText('VERIFIED CR', W - 208, 100);

    // 4. Centerpiece: Geometric Hexagonal Orbital Crest
    const cx = W / 2;
    const cy = 325;

    // Outer dashed orbital ring
    ctx.save();
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 152, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner soft glow
    const hexGlow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 155);
    hexGlow.addColorStop(0, 'rgba(16, 185, 129, 0.32)');
    hexGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = hexGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 155, 0, Math.PI * 2);
    ctx.fill();

    // Outer Hexagon
    const hexGrad = ctx.createLinearGradient(cx - 120, cy - 120, cx + 120, cy + 120);
    hexGrad.addColorStop(0, '#10b981');
    hexGrad.addColorStop(0.5, '#0d9488');
    hexGrad.addColorStop(1, '#06b6d4');
    ctx.fillStyle = hexGrad;
    drawHexagon(ctx, cx, cy, 124, 24);
    ctx.fill();

    // Inner dark hexagon
    ctx.fillStyle = '#08131c';
    drawHexagon(ctx, cx, cy, 114, 20);
    ctx.fill();

    // Crisp initials
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 92px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(initials, cx, cy + 4);

    // Gold Crown badge at top vertex of hexagon
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, cy - 124, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#09131c';
    ctx.stroke();

    ctx.fillStyle = '#050b10';
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 117);
    ctx.lineTo(cx - 12, cy - 130);
    ctx.lineTo(cx - 5, cy - 124);
    ctx.lineTo(cx, cy - 134);
    ctx.lineTo(cx + 5, cy - 124);
    ctx.lineTo(cx + 12, cy - 130);
    ctx.lineTo(cx + 10, cy - 117);
    ctx.closePath();
    ctx.fill();

    // 5. CR Name (auto-sized to fit cleanly)
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'center';
    const fullName = (cr.name || 'Class Representative').toUpperCase().trim();
    let fontSize = 40;
    ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", Inter, sans-serif`;
    while (ctx.measureText(fullName).width > W - 150 && fontSize > 24) {
      fontSize -= 2;
      ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", Inter, sans-serif`;
    }

    const words = fullName.split(/\s+/);
    const lastWord = words.length > 1 ? words.pop() : '';
    const firstPart = words.join(' ');
    const totalW = ctx.measureText(fullName).width;
    const startX = cx - totalW / 2;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    if (firstPart) {
      ctx.fillText(firstPart + (lastWord ? ' ' : ''), startX, 540);
    }
    if (lastWord) {
      const offset = firstPart ? ctx.measureText(firstPart + ' ').width : 0;
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(lastWord, startX + offset, 540);
    }

    // Subtitle Pill: Class Representative
    ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
    drawRoundedRect(ctx, cx - 145, 565, 290, 40, 20);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillStyle = '#fcd34d';
    ctx.fillText('CLASS REPRESENTATIVE', cx, 591);

    // 6. Structured 2x2 Metadata Panel
    const boxX = 74;
    const boxY = 642;
    const boxW = W - 148;
    const boxH = 220;

    ctx.fillStyle = 'rgba(13, 25, 36, 0.85)';
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.18)';
    ctx.stroke();

    // Inner cross dividers
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.beginPath();
    ctx.moveTo(boxX + boxW / 2, boxY + 24);
    ctx.lineTo(boxX + boxW / 2, boxY + boxH - 24);
    ctx.moveTo(boxX + 24, boxY + boxH / 2);
    ctx.lineTo(boxX + boxW - 24, boxY + boxH / 2);
    ctx.stroke();

    const drawCell = (label, value, x, y, valColor = '#f8fafc') => {
      ctx.textAlign = 'left';
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillStyle = '#64748b';
      ctx.fillText(label, x, y);
      ctx.font = '700 24px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillStyle = valColor;
      ctx.fillText(value, x, y + 34);
    };

    drawCell('DEPARTMENT', 'Dept. of CSE', boxX + 34, boxY + 46);
    drawCell('BATCH & SECTION', batchSection, boxX + boxW / 2 + 34, boxY + 46, '#34d399');
    drawCell('STUDENT ID', cr.student_id || 'N/A', boxX + 34, boxY + boxH / 2 + 44, '#e2e8f0');
    drawCell('SEMESTER', 'FALL 2026', boxX + boxW / 2 + 34, boxY + boxH / 2 + 44, '#fbbf24');

    // 7. Bottom Credential Footer & Barcode Strip
    const footY = 930;
    // Minimalist vector barcode
    const bars = [3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 3, 1, 2];
    let bx = 78;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    for (let i = 0; i < bars.length; i++) {
      const bw = bars[i] * 2.5;
      if (i % 2 === 0) {
        ctx.fillRect(bx, footY, bw, 34);
      }
      bx += bw + 3;
    }

    ctx.textAlign = 'left';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText(`CREDENTIAL • RH-${batchSection}-2026`, 78, footY + 56);

    ctx.textAlign = 'right';
    ctx.font = '700 16px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('DIU • CSE Routine HUB', W - 78, footY + 38);
  }, [isOpen, cr, batchSection, initials]);

  if (!isOpen || !cr) return null;

  const handleClose = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onClose();
    }, 200);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const ext = format === 'jpeg' ? 'jpg' : 'png';
    const url = canvas.toDataURL(mime, 0.95);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CR_${batchSection}_${cr.name.replace(/\s+/g, '_')}.${ext}`;
    a.click();
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const ext = format === 'jpeg' ? 'jpg' : 'png';

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `CR_${batchSection}.${ext}`, { type: mime });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: `${cr.name} — CR (${batchSection})`,
            text: `Class Representative for CSE ${batchSection} on Routine HUB`,
            files: [file],
          });
          return;
        } catch {
          // User cancelled or share failed
        }
      }
      try {
        await navigator.clipboard.writeText(
          `CR Card — CSE ${batchSection}\nName: ${cr.name}\nID: ${cr.student_id}`
        );
        setSharedMsg('Copied!');
        setTimeout(() => setSharedMsg(''), 2000);
      } catch {
        handleDownload();
      }
    }, mime, 0.95);
  };

  return (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm ${
        closing ? 'animate-fadeOut' : 'animate-fadeIn'
      }`}
    >
      <div
        className={`relative w-full max-w-sm bg-[#0c151d] border border-emerald-500/25 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${
          closing ? 'animate-modalFadeOut' : 'animate-modalFadeIn'
        }`}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100 truncate">
            <Crown className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="truncate">{cr.name}</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Canvas Card Preview */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          <div className="rounded-2xl overflow-hidden border border-emerald-500/20 shadow-xl bg-[#050b10]">
            <canvas ref={canvasRef} className="w-full h-auto block" />
          </div>

          {/* Format toggle */}
          <div className="flex items-center justify-between bg-[#081017] border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
            <span className="text-slate-400">Download Format</span>
            <div className="flex gap-1">
              {['png', 'jpeg'].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`px-2.5 py-1 rounded-lg font-mono-code font-bold uppercase transition cursor-pointer ${
                    format === fmt
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Share & Download Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleShare}
              className="py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 cursor-pointer"
            >
              {sharedMsg ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>{sharedMsg || 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="py-2.5 rounded-xl bg-[#111e29] hover:bg-[#172836] border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download {format.toUpperCase()}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
