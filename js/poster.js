/**
 * MBTI 64 · 原生 Canvas 2D 杂志级高清长图海报渲染器 (1080 × 1920 px)
 * 纯前端零依赖生成，完美适配朋友圈、小红书竖版分享与微信长按保存。
 */
window.MBTI_POSTER = (function () {
  'use strict';

  const W = 1080;
  const H = 1920;
  const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function wrapChineseText(ctx, text, maxWidth) {
    const chars = Array.from(text);
    const lines = [];
    let current = '';
    for (let i = 0; i < chars.length; i++) {
      const test = current + chars[i];
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = chars[i];
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  async function renderPoster({ result, plan, posterTheme, config, profiles }) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const isDark = posterTheme !== 'light';
    const isGay = result.persona === 'gay' || plan === 'planB';
    const base = profiles.types[result.baseType];
    const group = profiles.groups[base.group];
    const suffixObj = profiles.suffixes[result.suffix];
    const copy = result.persona === 'gay' ? base.gay : base.normal;
    const suffixCopy = result.persona === 'gay' ? suffixObj.gay : suffixObj.normal;

    const ink1 = isDark ? '#F7F7FA' : '#111118';
    const ink2 = isDark ? 'rgba(235, 235, 245, 0.76)' : 'rgba(24, 24, 34, 0.72)';
    const ink3 = isDark ? 'rgba(235, 235, 245, 0.48)' : 'rgba(24, 24, 34, 0.48)';
    const cardFill = isDark ? 'rgba(255, 255, 255, 0.068)' : 'rgba(255, 255, 255, 0.78)';
    const cardBorder = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(17, 17, 24, 0.10)';

    // 1. Background Base Gradient
    const stops = isDark ? group.posterStopsDark : group.posterStopsLight;
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, stops[0]);
    bgGrad.addColorStop(0.48, stops[1]);
    bgGrad.addColorStop(1, stops[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Ambient Aurora Glow Orbs
    const mainGlow = ctx.createRadialGradient(W / 2, 430, 40, W / 2, 430, 560);
    mainGlow.addColorStop(0, group.posterGlow);
    mainGlow.addColorStop(0.55, isDark ? 'rgba(139, 92, 246, 0.14)' : 'rgba(139, 92, 246, 0.08)');
    mainGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = mainGlow;
    ctx.fillRect(0, 0, W, 1100);

    // Subtle Pearlescent Prism Aurora for Plan B / Gay Mode
    if (isGay) {
      const prismColors = [
        { x: 260, y: 360, r: 360, c: isDark ? 'rgba(56, 189, 248, 0.24)' : 'rgba(56, 189, 248, 0.16)' },
        { x: 820, y: 400, r: 360, c: isDark ? 'rgba(244, 114, 182, 0.22)' : 'rgba(244, 114, 182, 0.15)' },
        { x: 540, y: 520, r: 420, c: isDark ? 'rgba(52, 211, 153, 0.18)' : 'rgba(52, 211, 153, 0.12)' },
      ];
      prismColors.forEach((p) => {
        const g = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.r);
        g.addColorStop(0, p.c);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, 1000);
      });
    }

    // 3. Outer Editorial Frame Hairline
    roundRectPath(ctx, 36, 36, W - 72, H - 72, 48);
    if (isGay) {
      const prismStroke = ctx.createLinearGradient(36, 36, W - 36, H - 36);
      prismStroke.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
      prismStroke.addColorStop(0.35, 'rgba(168, 85, 247, 0.45)');
      prismStroke.addColorStop(0.7, 'rgba(244, 114, 182, 0.40)');
      prismStroke.addColorStop(1, 'rgba(52, 211, 153, 0.45)');
      ctx.strokeStyle = prismStroke;
    } else {
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.13)' : 'rgba(17, 17, 24, 0.08)';
    }
    ctx.lineWidth = 2;
    ctx.stroke();

    // 4. Magazine Top Masthead
    ctx.textBaseline = 'middle';
    // Left pill
    roundRectPath(ctx, 76, 78, 196, 56, 28);
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(108, 106, 8, 0, Math.PI * 2);
    ctx.fillStyle = group.accent;
    ctx.fill();

    ctx.fillStyle = ink1;
    ctx.font = `700 26px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(config.brandName || 'MBTI 64', 128, 107);

    // Right tagline
    ctx.fillStyle = ink3;
    ctx.font = `600 21px ${FONT}`;
    ctx.textAlign = 'right';
    const rightHeader = isGay ? `✨ PLAN B EDITION · ${group.en}` : `${group.name} · ${group.en}`;
    ctx.fillText(rightHeader, W - 76, 107);

    // 5. Hero Breaking-Out Liquid Glass Pedestal + 3D Character (Way B!)
    const pedW = 540;
    const pedH = 408;
    const pedX = (W - pedW) / 2;
    const pedY = 290;

    ctx.save();
    ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(15, 23, 42, 0.12)';
    ctx.shadowBlur = 54;
    ctx.shadowOffsetY = 24;
    roundRectPath(ctx, pedX, pedY, pedW, pedH, 76);
    const pedGrad = ctx.createLinearGradient(pedX, pedY, pedX + pedW, pedY + pedH);
    if (isDark) {
      pedGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
      pedGrad.addColorStop(1, 'rgba(255, 255, 255, 0.045)');
    } else {
      pedGrad.addColorStop(0, 'rgba(255, 255, 255, 0.90)');
      pedGrad.addColorStop(1, 'rgba(255, 255, 255, 0.56)');
    }
    ctx.fillStyle = pedGrad;
    ctx.fill();
    ctx.restore();

    // Specular Rim on Pedestal
    roundRectPath(ctx, pedX, pedY, pedW, pedH, 76);
    const rimGrad = ctx.createLinearGradient(pedX, pedY, pedX, pedY + pedH);
    rimGrad.addColorStop(0, isDark ? 'rgba(255, 255, 255, 0.48)' : 'rgba(255, 255, 255, 1)');
    rimGrad.addColorStop(1, isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(17, 17, 24, 0.08)');
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner ambient highlight behind character
    const innerGlow = ctx.createRadialGradient(W / 2, pedY + 190, 20, W / 2, pedY + 190, 220);
    innerGlow.addColorStop(0, isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.85)');
    innerGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = innerGlow;
    ctx.fillRect(pedX, pedY, pedW, pedH);

    // Draw Breaking-Out Transparent 3D Avatar
    try {
      const avatarImg = await loadImage(`assets/${plan}/${result.baseType}.webp`);
      const targetMaxH = 515;
      const targetMaxW = 540;
      const scale = Math.min(targetMaxW / avatarImg.width, targetMaxH / avatarImg.height);
      const dw = avatarImg.width * scale;
      const dh = avatarImg.height * scale;
      const dx = (W - dw) / 2;
      const dy = pedY + pedH - dh + 4; // flush to bottom of pedestal, head breaks out above!

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 18;
      ctx.drawImage(avatarImg, dx, dy, dw, dh);
      ctx.restore();
    } catch (e) {
      // Graceful fallback if avatar failed
    }

    // 6. Identity Header Block
    ctx.textAlign = 'center';
    ctx.fillStyle = ink1;
    ctx.font = `800 96px ${FONT}`;
    ctx.fillText(result.fullCode, W / 2, 774);

    ctx.fillStyle = isDark ? group.accent : group.accentLight;
    ctx.font = `700 36px ${FONT}`;
    ctx.fillText(`${base.name} · ${suffixCopy.badge}`, W / 2, 846);

    ctx.fillStyle = ink2;
    ctx.font = `500 28px ${FONT}`;
    ctx.fillText(copy.tagline, W / 2, 902);

    // Keyword Pills Row
    ctx.font = `600 23px ${FONT}`;
    const pillPadX = 24;
    const pillH = 48;
    const pillGap = 16;
    const pills = copy.keywords.map((kw) => {
      const txt = `# ${kw}`;
      const tw = ctx.measureText(txt).width;
      return { txt, w: tw + pillPadX * 2 };
    });
    const totalPillsW = pills.reduce((sum, p) => sum + p.w, 0) + pillGap * (pills.length - 1);
    let currPillX = (W - totalPillsW) / 2;
    const pillY = 942;

    pills.forEach((p) => {
      roundRectPath(ctx, currPillX, pillY, p.w, pillH, 24);
      ctx.fillStyle = cardFill;
      ctx.fill();
      ctx.strokeStyle = cardBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = ink1;
      ctx.textAlign = 'center';
      ctx.fillText(p.txt, currPillX + p.w / 2, pillY + pillH / 2 + 1);
      currPillX += p.w + pillGap;
    });

    // 7. Editorial Quote Card
    const qX = 76;
    const qY = 1024;
    const qW = W - 152;
    ctx.font = `550 28px ${FONT}`;
    const qLines = wrapChineseText(ctx, `“${copy.quote}”`, qW - 88);
    const qH = Math.max(114, 52 + qLines.length * 42);

    roundRectPath(ctx, qX, qY, qW, qH, 34);
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = ink1;
    ctx.textAlign = 'center';
    const qStartY = qY + (qH - (qLines.length - 1) * 42) / 2;
    qLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, qStartY + idx * 42);
    });

    // 8. Six-Dimension Energy Bars Panel
    const dX = 76;
    const dY = qY + qH + 28;
    const dW = W - 152;
    const dH = 478;

    roundRectPath(ctx, dX, dY, dW, dH, 38);
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Panel Header
    ctx.textAlign = 'left';
    ctx.fillStyle = ink1;
    ctx.font = `700 28px ${FONT}`;
    ctx.fillText('六维能量分布', dX + 38, dY + 48);

    ctx.textAlign = 'right';
    ctx.fillStyle = ink3;
    ctx.font = `600 22px ${FONT}`;
    const modeText = result.mode === '60' ? '快速 60 题版' : '精准 120 题版';
    ctx.fillText(`${modeText} · 7 级量表`, dX + dW - 38, dY + 48);

    const bars = [
      { left: 'E 外向', right: '内向 I', leftPct: result.scores.E, color: '#38bdf8' },
      { left: 'N 直觉', right: '实感 S', leftPct: result.scores.N, color: '#a78bfa' },
      { left: 'T 思考', right: '情感 F', leftPct: result.scores.T, color: '#34d399' },
      { left: 'J 判断', right: '知觉 P', leftPct: result.scores.J, color: '#fbbf24' },
      { left: 'A 果断', right: '纠结 O', leftPct: result.scores.A, color: '#f472b6' },
      { left: 'H 温暖', right: '高冷 C', leftPct: result.scores.H, color: '#60a5fa' },
    ];

    const barTrackX = dX + 38;
    const barTrackW = dW - 76;
    const barTrackH = 14;

    bars.forEach((b, i) => {
      const rowY = dY + 102 + i * 62;
      const rightPct = 100 - b.leftPct;
      const leftDom = b.leftPct >= 50;

      ctx.font = `${leftDom ? '700' : '500'} 22px ${FONT}`;
      ctx.fillStyle = leftDom ? ink1 : ink3;
      ctx.textAlign = 'left';
      ctx.fillText(`${b.left}  ${b.leftPct}%`, barTrackX, rowY);

      ctx.font = `${!leftDom ? '700' : '500'} 22px ${FONT}`;
      ctx.fillStyle = !leftDom ? ink1 : ink3;
      ctx.textAlign = 'right';
      ctx.fillText(`${rightPct}%  ${b.right}`, barTrackX + barTrackW, rowY);

      const ty = rowY + 20;
      roundRectPath(ctx, barTrackX, ty, barTrackW, barTrackH, 7);
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(17, 17, 24, 0.08)';
      ctx.fill();

      const fillW = Math.max(14, (Math.abs(b.leftPct - 50) / 100) * barTrackW);
      const midX = barTrackX + barTrackW / 2;
      const fillX = leftDom ? midX - fillW : midX;

      roundRectPath(ctx, fillX, ty, fillW, barTrackH, 7);
      ctx.fillStyle = b.color;
      ctx.fill();

      // Center tick
      ctx.fillStyle = isDark ? 'rgba(12, 12, 20, 0.7)' : 'rgba(255, 255, 255, 0.85)';
      ctx.fillRect(midX - 1.5, ty, 3, barTrackH);
    });

    // 9. Footer Brand Watermark & Soul Match Badge
    const fY = H - 178;
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(17, 17, 24, 0.09)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(76, fY);
    ctx.lineTo(W - 76, fY);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = ink1;
    ctx.font = `700 28px ${FONT}`;
    ctx.fillText(config.posterWatermark || 'MBTI 64 · 人格实验室', 76, fY + 52);

    ctx.fillStyle = ink3;
    ctx.font = `500 21px ${FONT}`;
    ctx.fillText(config.posterCtaText || '长按保存分享 · 测测你的 64 面真实人格', 76, fY + 94);

    // Right Soul Match Pill
    const matchText = `灵魂拍档  ${copy.idealMatch.join(' · ')}`;
    ctx.font = `650 22px ${FONT}`;
    const mw = ctx.measureText(matchText).width + 44;
    const mx = W - 76 - mw;
    roundRectPath(ctx, mx, fY + 38, mw, 52, 26);
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = isDark ? group.accent : group.accentLight;
    ctx.textAlign = 'center';
    ctx.fillText(matchText, mx + mw / 2, fY + 65);

    return canvas.toDataURL('image/png');
  }

  return { renderPoster };
})();
