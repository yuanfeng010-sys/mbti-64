/**
 * MBTI 64 v2.0 · 原生 Canvas 2D 杂志级高清长图海报渲染器 (1080 × 1920 px)
 * - 支持 OLED 真纯黑 (#000000) 与高亮纯白 (#FFFFFF) 双风格
 * - 支持单人 64 型杂志海报（带专属推荐码）与双人同框灵魂契合度海报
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
      const timer = setTimeout(() => reject(new Error('Image timeout')), 8000);
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = (err) => { clearTimeout(timer); reject(err); };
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

  // Word-aware line wrapping for poster text.
  // CJK (Chinese / Japanese) wraps character by character, exactly as
  // before, so zh-CN output is identical. Latin / Korean wraps at word
  // boundaries instead of breaking mid-word; a single word wider than the
  // whole line falls back to character splitting so it never overflows.
  // (The greedy loop body is the same as the old char-by-char version;
  // only the tokenisation changed, so CJK input produces the same lines.)
  var CJK_CHAR = /[\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
  function wrapChineseText(ctx, text, maxWidth) {
    // Tokenise: one CJK char per unit; a run of non-space non-CJK chars
    // (a Latin / Korean word, punctuation included) is one unit; each
    // space is its own unit.
    var chars = Array.from(text);
    var units = [];
    var i = 0;
    while (i < chars.length) {
      var ch = chars[i];
      if (ch === ' ' || CJK_CHAR.test(ch)) {
        units.push(ch);
        i++;
      } else {
        var j = i;
        while (j < chars.length && chars[j] !== ' ' && !CJK_CHAR.test(chars[j])) j++;
        units.push(chars.slice(i, j).join(''));
        i = j;
      }
    }
    var lines = [];
    var current = '';
    var k;
    function pushUnit(unit) {
      var test = current + unit;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = unit;
      } else {
        current = test;
      }
    }
    for (k = 0; k < units.length; k++) {
      var unit = units[k];
      // A single word wider than the whole line: split it character by
      // character so it wraps instead of overflowing.
      if (unit !== ' ' && !CJK_CHAR.test(unit)
          && ctx.measureText(unit).width > maxWidth) {
        var wordChars = Array.from(unit);
        for (var w = 0; w < wordChars.length; w++) pushUnit(wordChars[w]);
      } else {
        pushUnit(unit);
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  // Reduce the font before using canvas's horizontal fitting for very long labels.
  function drawLabel(ctx, text, x, y, width, weight, size) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    const measured = ctx.measureText(text).width;
    if (measured > width) {
      const smaller = Math.max(18, Math.floor(size * width / measured));
      ctx.font = `${weight} ${smaller}px ${FONT}`;
    }
    ctx.fillText(text, x, y, width);
  }

  // Give the CTA its own row. French and other long translations can need two lines.
  function drawFooter(ctx, { config, code, cta, ink, muted, accent, fill, border }) {
    const y = H - 172;
    const width = W - 152;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(76, y);
    ctx.lineTo(W - 76, y);
    ctx.stroke();

    ctx.font = `700 22px ${FONT}`;
    const pill = Math.min(width / 2, ctx.measureText(code).width + 44);
    const left = W - 76 - pill;
    roundRectPath(ctx, left, y + 18, pill, 54, 27);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    drawLabel(ctx, code, left + pill / 2, y + 45, pill - 44, 700, 22);

    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    drawLabel(ctx, t(config.posterWatermark || t('MBTI 64 · 人格实验室')), 76, y + 45, width - pill - 22, 700, 28);
    ctx.fillStyle = muted;
    ctx.font = `500 20px ${FONT}`;
    const lines = clampLines(wrapChineseText(ctx, cta, width), 2);
    lines.forEach((line, i) => ctx.fillText(line.trim(), 76, y + 92 + i * 25, width));
  }

  function drawBackdrop(ctx, { isDark, isGay, groupGlow }) {
    // True OLED Pure Black (#000000) or Crisp Highlight White (#FFFFFF)
    ctx.fillStyle = isDark ? '#000000' : '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // Focused Top Aurora (keeps edges pure OLED black / crisp white)
    const mainGlow = ctx.createRadialGradient(W / 2, 420, 40, W / 2, 420, 520);
    mainGlow.addColorStop(0, groupGlow);
    mainGlow.addColorStop(0.55, isDark ? 'rgba(139, 92, 246, 0.12)' : 'rgba(139, 92, 246, 0.07)');
    mainGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = mainGlow;
    ctx.fillRect(0, 0, W, 1080);

    if (isGay) {
      const prismColors = [
        { x: 250, y: 360, r: 350, c: isDark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.14)' },
        { x: 830, y: 390, r: 350, c: isDark ? 'rgba(244, 114, 182, 0.20)' : 'rgba(244, 114, 182, 0.13)' },
        { x: 540, y: 500, r: 400, c: isDark ? 'rgba(52, 211, 153, 0.16)' : 'rgba(52, 211, 153, 0.11)' },
      ];
      prismColors.forEach((p) => {
        const g = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.r);
        g.addColorStop(0, p.c);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, 980);
      });
    }

    // Editorial Hairline Frame
    roundRectPath(ctx, 36, 36, W - 72, H - 72, 48);
    if (isGay) {
      const stroke = ctx.createLinearGradient(36, 36, W - 36, H - 36);
      stroke.addColorStop(0, 'rgba(56, 189, 248, 0.50)');
      stroke.addColorStop(0.35, 'rgba(168, 85, 247, 0.50)');
      stroke.addColorStop(0.7, 'rgba(244, 114, 182, 0.44)');
      stroke.addColorStop(1, 'rgba(52, 211, 153, 0.48)');
      ctx.strokeStyle = stroke;
    } else {
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(10, 10, 15, 0.10)';
    }
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ==================== 单人 64 型杂志高清海报 ====================
  async function renderPoster({ result, plan, posterTheme, config, profiles }) {
    if (!result || result.illustrative || !result.scores) throw new Error('A scored result is required');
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

    const ink1 = isDark ? '#FFFFFF' : '#0A0A0F';
    const ink2 = isDark ? 'rgba(242, 242, 247, 0.78)' : 'rgba(17, 17, 26, 0.72)';
    const ink3 = isDark ? 'rgba(235, 235, 245, 0.48)' : 'rgba(17, 17, 26, 0.48)';
    const cardFill = isDark ? 'rgba(255, 255, 255, 0.065)' : 'rgba(245, 246, 251, 0.90)';
    const cardBorder = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(10, 10, 15, 0.09)';

    drawBackdrop(ctx, { isDark, isGay, groupGlow: group.posterGlow });

    // Top Masthead
    ctx.textBaseline = 'middle';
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
    ctx.fillText(config.brandName || 'MBTI 64', 128, 107, 124);

    ctx.fillStyle = ink3;
    ctx.font = `600 21px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(isGay ? `✨ PLAN B EDITION · ${group.en}` : `${group.name} · ${group.en}`, W - 76, 107, W - 372);

    // Hero Pedestal + Breaking-Out 3D Character
    const pedW = 540, pedH = 400, pedX = (W - pedW) / 2, pedY = 286;
    ctx.save();
    ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.7)' : 'rgba(15, 23, 42, 0.10)';
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 22;
    roundRectPath(ctx, pedX, pedY, pedW, pedH, 76);
    const pedGrad = ctx.createLinearGradient(pedX, pedY, pedX + pedW, pedY + pedH);
    pedGrad.addColorStop(0, isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.96)');
    pedGrad.addColorStop(1, isDark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(242, 244, 250, 0.72)');
    ctx.fillStyle = pedGrad;
    ctx.fill();
    ctx.restore();

    roundRectPath(ctx, pedX, pedY, pedW, pedH, 76);
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.34)' : 'rgba(10, 10, 15, 0.10)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    try {
      const avatarImg = await loadImage(`assets/${plan}/${result.baseType}.webp`);
      const scale = Math.min(540 / avatarImg.width, 505 / avatarImg.height);
      const dw = avatarImg.width * scale;
      const dh = avatarImg.height * scale;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 18;
      ctx.drawImage(avatarImg, (W - dw) / 2, pedY + pedH - dh + 4, dw, dh);
      ctx.restore();
    } catch (e) {}

    // Identity Header
    ctx.textAlign = 'center';
    ctx.fillStyle = ink1;
    ctx.font = `800 94px ${FONT}`;
    ctx.fillText(result.fullCode, W / 2, 766);

    const nickPrefix = result.nickname ? `${result.nickname} · ` : '';
    ctx.fillStyle = isDark ? group.accent : group.accentLight;
    ctx.font = `700 35px ${FONT}`;
    const title = `${nickPrefix}${base.name} · ${suffixCopy.badge}`;
    const splitTitle = ctx.measureText(title).width > W - 152;
    if (splitTitle) {
      drawLabel(ctx, nickPrefix + base.name, W / 2, 833, W - 152, 700, 32);
      drawLabel(ctx, suffixCopy.badge, W / 2, 870, W - 152, 650, 26);
    } else {
      ctx.fillText(title, W / 2, 838);
    }

    ctx.fillStyle = ink2;
    drawLabel(ctx, copy.tagline, W / 2, splitTitle ? 905 : 892, W - 152, 500, splitTitle ? 24 : 27);

    // Keyword Pills
    ctx.font = `600 22px ${FONT}`;
    const pillPadX = 18, pillH = 46, pillGap = 14;
    const labels = copy.keywords.map((kw) => `# ${kw}`);
    const space = W - 152 - labels.length * pillPadX * 2 - (labels.length - 1) * pillGap;
    const textWidth = () => labels.reduce((sum, txt) => sum + ctx.measureText(txt).width, 0);
    const natural = textWidth();
    if (natural > space) ctx.font = `600 ${Math.max(18, Math.floor(22 * space / natural))}px ${FONT}`;
    const ratio = Math.min(1, space / Math.max(1, textWidth()));
    const pills = labels.map(txt => ({ txt, w: ctx.measureText(txt).width * ratio + pillPadX * 2 }));
    const totalPillsW = pills.reduce((sum, p) => sum + p.w, 0) + pillGap * (pills.length - 1);
    let currPillX = (W - totalPillsW) / 2;
    pills.forEach((p) => {
      roundRectPath(ctx, currPillX, 932, p.w, pillH, 23);
      ctx.fillStyle = cardFill;
      ctx.fill();
      ctx.strokeStyle = cardBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = ink1;
      ctx.fillText(p.txt, currPillX + p.w / 2, 956, p.w - pillPadX * 2);
      currPillX += p.w + pillGap;
    });

    // Editorial Quote
    const qX = 76, qY = 1010, qW = W - 152;
    ctx.font = `550 27px ${FONT}`;
    const qLines = clampLines(wrapChineseText(ctx, `“${copy.quote}”`, qW - 88), 4);
    const qH = Math.max(108, 48 + qLines.length * 40);
    roundRectPath(ctx, qX, qY, qW, qH, 32);
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = ink1;
    const qStartY = qY + (qH - (qLines.length - 1) * 40) / 2;
    qLines.forEach((line, idx) => ctx.fillText(line, W / 2, qStartY + idx * 40, qW - 88));

    // Six-Dimension Energy Bars
    const dX = 76, dY = qY + qH + 26, dW = W - 152, dH = 472;
    roundRectPath(ctx, dX, dY, dW, dH, 36);
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const modeText = result.mode === '60' ? t('快速 60 题版') : t('完整 120 题版');
    const meta = result.mode ? t('${modeText} · 7 级量表', { 'modeText': modeText }) : '';
    const heading = t('六维能量分布');
    ctx.font = `700 28px ${FONT}`;
    const headingWidth = ctx.measureText(heading).width;
    ctx.font = `600 21px ${FONT}`;
    const stackHeader = headingWidth + ctx.measureText(meta).width + 24 > dW - 76;
    ctx.textAlign = 'left';
    ctx.fillStyle = ink1;
    drawLabel(ctx, heading, dX + 38, dY + (stackHeader ? 30 : 46), dW - 76, 700, 28);
    ctx.textAlign = stackHeader ? 'left' : 'right';
    ctx.fillStyle = ink3;
    drawLabel(ctx, meta, stackHeader ? dX + 38 : dX + dW - 38, dY + (stackHeader ? 62 : 46), dW - 76, 600, 21);

    const bars = [
      { left: t('E 外向'), right: t('内向 I'), leftPct: result.scores.E, color: '#38bdf8' },
      { left: t('N 直觉'), right: t('实感 S'), leftPct: result.scores.N, color: '#a78bfa' },
      { left: t('T 思考'), right: t('情感 F'), leftPct: result.scores.T, color: '#34d399' },
      { left: t('J 判断'), right: t('知觉 P'), leftPct: result.scores.J, color: '#fbbf24' },
      { left: t('A 果断'), right: t('纠结 O'), leftPct: result.scores.A, color: '#f472b6' },
      { left: t('H 温暖'), right: t('高冷 C'), leftPct: result.scores.H, color: '#60a5fa' },
    ];
    const barTrackX = dX + 38, barTrackW = dW - 76, barTrackH = 14;
    bars.forEach((b, i) => {
      const rowY = dY + 98 + i * 61;
      const rightPct = 100 - b.leftPct;
      const leftDom = b.leftPct >= 50;

      ctx.font = `${leftDom ? '700' : '500'} 22px ${FONT}`;
      ctx.fillStyle = leftDom ? ink1 : ink3;
      ctx.textAlign = 'left';
      ctx.fillText(`${b.left}  ${b.leftPct}%`, barTrackX, rowY, barTrackW / 2 - 8);

      ctx.font = `${!leftDom ? '700' : '500'} 22px ${FONT}`;
      ctx.fillStyle = !leftDom ? ink1 : ink3;
      ctx.textAlign = 'right';
      ctx.fillText(`${rightPct}%  ${b.right}`, barTrackX + barTrackW, rowY, barTrackW / 2 - 8);

      const ty = rowY + 19;
      roundRectPath(ctx, barTrackX, ty, barTrackW, barTrackH, 7);
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(10, 10, 15, 0.08)';
      ctx.fill();

      const fillW = b.leftPct / 100 * barTrackW;
      const midX = barTrackX + barTrackW / 2;
      roundRectPath(ctx, barTrackX, ty, fillW, barTrackH, 7);
      ctx.fillStyle = b.color;
      ctx.fill();

      ctx.fillStyle = isDark ? '#000000' : '#FFFFFF';
      ctx.fillRect(midX - 1.5, ty, 3, barTrackH);
    });

    drawFooter(ctx, {
      config, ink: ink1, muted: ink3, accent: isDark ? group.accent : group.accentLight,
      fill: cardFill, border: cardBorder,
      code: t('推荐码  ${result.myRefCode || result.fullCode}', { 'result.myRefCode || result.fullCode': result.myRefCode || result.fullCode }),
      cta: t(config.posterCtaText || t('测测你的 64 面真实人格')),
    });

    return canvas.toDataURL('image/png');
  }

  function clampLines(lines, maxLines) {
    if (lines.length <= maxLines) return lines;
    const out = lines.slice(0, maxLines);
    const last = Array.from(out[maxLines - 1].trimEnd());
    out[maxLines - 1] = (last.length > 2 ? last.slice(0, -1) : last).join('') + '…';
    return out;
  }

  // ==================== 双人同框契合度杂志高清海报 ====================
  async function renderDualPoster({ me, other, compat, myPlan, posterTheme, config, profiles }) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const isDark = posterTheme !== 'light';
    const isGay = me.persona === 'gay' || other.persona === 'gay' || myPlan === 'planB';
    const meBase = profiles.types[me.baseType];
    const otBase = profiles.types[other.baseType];
    const group = profiles.groups[meBase.group];
    const otherPlan = other.persona === 'gay' ? 'planB' : 'planA';
    const modeMeta = compat.modeMeta || {
      id: 'lover',
      accent: '#a855f7',
      posterBadge: t('💘 MBTI 64 · 双人契合度'),
      posterEn: 'SOUL COMPATIBILITY ARCHIVE',
    };
    const relAccent = modeMeta.accent || '#a855f7';

    const ink1 = isDark ? '#FFFFFF' : '#0A0A0F';
    const ink2 = isDark ? 'rgba(242, 242, 247, 0.80)' : 'rgba(17, 17, 26, 0.74)';
    const ink3 = isDark ? 'rgba(235, 235, 245, 0.50)' : 'rgba(17, 17, 26, 0.50)';
    const cardFill = isDark ? 'rgba(255, 255, 255, 0.068)' : 'rgba(245, 246, 251, 0.92)';
    const cardBorder = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(10, 10, 15, 0.09)';

    const glowMap = {
      lover: 'rgba(244, 114, 182, 0.44)',
      crush: 'rgba(192, 132, 252, 0.48)',
      friend: 'rgba(52, 211, 153, 0.42)',
      work: 'rgba(56, 189, 248, 0.44)',
    };
    drawBackdrop(ctx, { isDark, isGay, groupGlow: glowMap[modeMeta.id] || 'rgba(168, 85, 247, 0.50)' });

    // Top Masthead (dynamic width to fit all 9 languages)
    ctx.textBaseline = 'middle';
    ctx.font = `700 24px ${FONT}`;
    const badgeTxt = modeMeta.posterBadge || t('💘 MBTI 64 · 双人契合度');
    const badgeW = Math.min(540, Math.max(280, ctx.measureText(badgeTxt).width + 52));
    roundRectPath(ctx, 76, 78, badgeW, 56, 28);
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = ink1;
    ctx.textAlign = 'center';
    drawLabel(ctx, badgeTxt, 76 + badgeW / 2, 107, badgeW - 44, 700, 24);

    ctx.fillStyle = ink3;
    ctx.font = `600 20px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(isGay && modeMeta.id === 'lover' ? '✨ PLAN B SOUL MATCH' : (modeMeta.posterEn || 'SOUL COMPATIBILITY ARCHIVE'), W - 76, 107, W - 176 - badgeW);

    // Side-by-Side Breaking-Out 3D Character Pedestals
    const pedW = 410, pedH = 316, pedY = 232;
    const leftX = 84, rightX = W - 84 - pedW;

    for (const side of [
      { x: leftX, imgSrc: `assets/${myPlan}/${me.baseType}.webp`, code: me.fullCode, name: me.nickname || meBase.name },
      { x: rightX, imgSrc: `assets/${otherPlan}/${other.baseType}.webp`, code: other.fullCode, name: other.nickname || otBase.name },
    ]) {
      roundRectPath(ctx, side.x, pedY, pedW, pedH, 58);
      ctx.fillStyle = cardFill;
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.30)' : 'rgba(10, 10, 15, 0.10)';
      ctx.lineWidth = 2;
      ctx.stroke();

      try {
        const img = await loadImage(side.imgSrc);
        const scale = Math.min(370 / img.width, 386 / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
        ctx.shadowBlur = 28;
        ctx.shadowOffsetY = 14;
        ctx.drawImage(img, side.x + (pedW - dw) / 2, pedY + pedH - dh + 4, dw, dh);
        ctx.restore();
      } catch (e) {}

      ctx.textAlign = 'center';
      ctx.fillStyle = ink1;
      ctx.font = `800 40px ${FONT}`;
      ctx.fillText(side.code, side.x + pedW / 2, pedY + pedH + 48);
      ctx.fillStyle = ink2;
      drawLabel(ctx, side.name, side.x + pedW / 2, pedY + pedH + 88, pedW - 12, 600, 24);
    }

    // Center "×" Glow Badge
    ctx.beginPath();
    ctx.arc(W / 2, pedY + pedH / 2, 40, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#000000' : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = relAccent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = ink1;
    ctx.font = `800 36px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('×', W / 2, pedY + pedH / 2 + 2);

    // Giant Compatibility Score
    const scoreY = 740;
    const scoreGrad = ctx.createLinearGradient(W / 2 - 180, scoreY, W / 2 + 180, scoreY);
    scoreGrad.addColorStop(0, '#34d399');
    scoreGrad.addColorStop(0.5, '#38bdf8');
    scoreGrad.addColorStop(1, relAccent);
    ctx.fillStyle = scoreGrad;
    ctx.font = `800 122px ${FONT}`;
    ctx.fillText(`${compat.totalScore}%`, W / 2, scoreY);

    ctx.fillStyle = ink1;
    drawLabel(ctx, compat.tierTitle, W / 2, scoreY + 82, W - 152, 700, 35);

    // 4-Mode Score Comparison Strip
    const modesDef = [
      { id: 'lover', icon: '💘', label: t('恋人') },
      { id: 'crush', icon: '✨', label: t('暧昧') },
      { id: 'friend', icon: '🤝', label: t('朋友') },
      { id: 'work', icon: '💼', label: t('搭档') },
    ];
    const stripX = 76, stripY = 864, stripW = W - 152, stripH = 54, stripGap = 12;
    const pillW = (stripW - stripGap * 3) / 4;
    modesDef.forEach((m, idx) => {
      const px = stripX + idx * (pillW + stripGap);
      const active = m.id === modeMeta.id;
      const sc = compat.modeScores ? compat.modeScores[m.id] : compat.totalScore;
      roundRectPath(ctx, px, stripY, pillW, stripH, 27);
      ctx.fillStyle = active ? (isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(10, 10, 15, 0.08)') : cardFill;
      ctx.fill();
      ctx.strokeStyle = active ? relAccent : cardBorder;
      ctx.lineWidth = active ? 2.2 : 1.3;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = active ? ink1 : ink2;
      drawLabel(ctx, `${m.icon} ${m.label} ${sc}%`, px + pillW / 2, stripY + stripH / 2 + 1, pillW - 24, active ? 750 : 600, 21);
    });

    // 4 Compatibility Sub-Score Bars Card
    const sX = 76, sY = 942, sW = W - 152, sH = 304;
    roundRectPath(ctx, sX, sY, sW, sH, 34);
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    compat.subScores.forEach((sub, i) => {
      const y = sY + 48 + i * 64;
      ctx.textAlign = 'left';
      ctx.fillStyle = ink1;
      drawLabel(ctx, sub.label, sX + 36, y, sW - 156, 650, 23);

      ctx.textAlign = 'right';
      ctx.fillStyle = sub.color;
      ctx.font = `750 23px ${FONT}`;
      ctx.fillText(`${sub.score}%`, sX + sW - 36, y);

      const barX = sX + 36, barW = sW - 72, barY = y + 18;
      roundRectPath(ctx, barX, barY, barW, 12, 6);
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(10, 10, 15, 0.08)';
      ctx.fill();

      roundRectPath(ctx, barX, barY, Math.max(20, (sub.score / 100) * barW), 12, 6);
      ctx.fillStyle = sub.color;
      ctx.fill();
    });

    // Deep Relationship Highlights Card (Verdict + Strength + Caution + Action Tip)
    const vX = 76, vY = 1270, vW = W - 152, vH = 446;
    roundRectPath(ctx, vX, vY, vW, vH, 34);
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const textMaxW = vW - 80;
    ctx.textAlign = 'left';
    let curY = vY + 46;

    // Verdict (up to 3 lines)
    ctx.font = `600 23px ${FONT}`;
    ctx.fillStyle = ink1;
    const vLines = clampLines(wrapChineseText(ctx, compat.verdict || '', textMaxW), 3);
    vLines.forEach((l) => {
      ctx.fillText(l, vX + 40, curY, textMaxW);
      curY += 34;
    });

    // Subtle divider
    curY += 6;
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(vX + 40, curY);
    ctx.lineTo(vX + vW - 40, curY);
    ctx.stroke();
    curY += 28;

    // Top Strength (up to 2 lines)
    if (compat.strengths && compat.strengths[0]) {
      ctx.font = `560 21px ${FONT}`;
      ctx.fillStyle = isDark ? '#6ee7b7' : '#047857';
      const stLines = clampLines(wrapChineseText(ctx, `✨ ${compat.strengths[0]}`, textMaxW), 2);
      stLines.forEach((l) => {
        ctx.fillText(l, vX + 40, curY, textMaxW);
        curY += 31;
      });
      curY += 10;
    }

    // Top Watch-out (up to 2 lines)
    if (compat.weaknesses && compat.weaknesses[0]) {
      ctx.font = `560 21px ${FONT}`;
      ctx.fillStyle = isDark ? '#fcd34d' : '#b45309';
      const wkLines = clampLines(wrapChineseText(ctx, `⚠️ ${compat.weaknesses[0]}`, textMaxW), 2);
      wkLines.forEach((l) => {
        ctx.fillText(l, vX + 40, curY, textMaxW);
        curY += 31;
      });
      curY += 10;
    }

    // Action Tip (up to 2 lines)
    if (compat.datingTip && curY < vY + vH - 36) {
      ctx.font = `600 21px ${FONT}`;
      ctx.fillStyle = isDark ? '#c4b5fd' : '#6d28d9';
      const tipLines = clampLines(wrapChineseText(ctx, compat.datingTip, textMaxW), 2);
      tipLines.forEach((l) => {
        if (curY <= vY + vH - 22) {
          ctx.fillText(l, vX + 40, curY, textMaxW);
          curY += 31;
        }
      });
    }

    drawFooter(ctx, {
      config, ink: ink1, muted: ink3, accent: isDark ? group.accent : group.accentLight,
      fill: cardFill, border: cardBorder,
      code: t('我的码 ${me.myRefCode}', { 'me.myRefCode': me.myRefCode }),
      cta: t(config.dualPosterCtaText || t('输入推荐码测测你们的 64 型灵魂契合度')),
    });

    return canvas.toDataURL('image/png');
  }

  return { renderPoster, renderDualPoster };
})();
