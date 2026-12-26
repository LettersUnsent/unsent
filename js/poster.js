(() => {
  'use strict';

  const PAPER_PALETTES = {
    xuan: {
      desk: '#efeae0',
      paper: '#fcfaf4',
      edge: '#e0d9cc',
      ink: '#231f1b',
      soft: '#615a50',
      faint: '#928a7e',
      rule: 'rgba(97, 90, 80, 0.14)',
      redRule: 'rgba(156, 55, 43, 0.2)',
      stamp: '#9c372b',
      foldLight: 'rgba(255, 255, 255, 0.55)',
      foldDark: 'rgba(35, 31, 27, 0.045)'
    },
    kraft: {
      desk: '#dfd5c3',
      paper: '#f3ead8',
      edge: '#d2c4ae',
      ink: '#2c231a',
      soft: '#685948',
      faint: '#94836f',
      rule: 'rgba(104, 89, 72, 0.16)',
      redRule: 'rgba(142, 58, 40, 0.24)',
      stamp: '#8e3a28',
      foldLight: 'rgba(255, 248, 232, 0.42)',
      foldDark: 'rgba(44, 35, 26, 0.06)'
    },
    night: {
      desk: '#141311',
      paper: '#1f1d1a',
      edge: '#34302a',
      ink: '#e7e0d4',
      soft: '#ada497',
      faint: '#797166',
      rule: 'rgba(231, 224, 212, 0.1)',
      redRule: 'rgba(194, 85, 70, 0.24)',
      stamp: '#c25546',
      foldLight: 'rgba(255, 255, 255, 0.045)',
      foldDark: 'rgba(0, 0, 0, 0.25)'
    }
  };

  const WAX_COLORS = {
    cinnabar: { main: '#9c372b', light: '#b84c3e', dark: '#6d2219' },
    pine: { main: '#385445', light: '#4d6f5d', dark: '#23362c' },
    prussian: { main: '#2e4761', light: '#426282', dark: '#1c2e42' },
    ink: { main: '#38342f', light: '#514b44', dark: '#1f1c19' },
    bronze: { main: '#93703a', light: '#b28c4e', dark: '#644a22' }
  };

  const WEATHER_LABELS = {
    clear: '晴',
    cloud: '多云',
    rain: '雨',
    snow: '雪',
    wind: '风',
    night: '深夜'
  };

  const SERIF_FONT = '"Songti SC", "STSong", "Noto Serif SC", "SimSun", Georgia, serif';
  const MONO_FONT = '"JetBrains Mono", "Cascadia Mono", Consolas, monospace';

  function drawPaperGrain(ctx, x, y, w, h, darkMode) {
    ctx.save();
    const count = Math.min(2800, Math.floor((w * h) / 260));
    for (let i = 0; i < count; i++) {
      const gx = x + Math.random() * w;
      const gy = y + Math.random() * h;
      const a = darkMode ? 0.024 : 0.032;
      ctx.fillStyle = i % 2 === 0
        ? `rgba(120, 104, 84, ${a})`
        : `rgba(255, 252, 245, ${a})`;
      ctx.fillRect(gx, gy, 1.3, 1.3);
    }
    ctx.restore();
  }

  function drawFoldCreases(ctx, x, y, w, h, palette) {
    [0.335, 0.67].forEach((ratio) => {
      const fy = Math.round(y + h * ratio);
      const grad = ctx.createLinearGradient(0, fy - 4, 0, fy + 5);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(0.42, palette.foldDark);
      grad.addColorStop(0.55, palette.foldLight);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, fy - 4, w - 2, 9);
    });
  }

  function drawPostmark(ctx, cx, cy, r, dateStr, stampColor, label) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    ctx.strokeStyle = stampColor;
    ctx.fillStyle = stampColor;
    ctx.globalAlpha = 0.82;

    ctx.lineWidth = 1.6;
    ctx.setLineDash([2.2, 1.1]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-r * 0.76, -r * 0.24);
    ctx.lineTo(r * 0.76, -r * 0.24);
    ctx.moveTo(-r * 0.76, r * 0.24);
    ctx.lineTo(r * 0.76, r * 0.24);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `500 ${Math.round(r * 0.17)}px ${MONO_FONT}`;
    ctx.fillText(label || 'UNSENT POST', 0, -r * 0.48);

    ctx.font = `600 ${Math.round(r * 0.23)}px ${MONO_FONT}`;
    ctx.fillText((dateStr || '').replace(/-/g, '.'), 0, 1);

    ctx.font = `400 ${Math.round(r * 0.19)}px ${SERIF_FONT}`;
    ctx.fillText('未寄出', 0, r * 0.5);
    ctx.restore();
  }

  function drawWaxSeal(ctx, cx, cy, r, seal) {
    const colorKey = (seal && seal.color) || 'cinnabar';
    const colors = WAX_COLORS[colorKey] || WAX_COLORS.cinnabar;
    const emblem = (seal && seal.emblem) || 'snow';
    const customChar = (seal && seal.char) || '';

    ctx.save();
    ctx.translate(cx, cy);

    // 轻微阴影
    ctx.shadowColor = 'rgba(20, 14, 10, 0.28)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;

    // 有机不规则火漆边缘
    ctx.beginPath();
    const lobes = 24;
    for (let i = 0; i <= lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 3 + 0.6) * 0.045 + Math.cos(a * 5 - 0.3) * 0.03;
      const px = Math.cos(a) * r * wobble;
      const py = Math.sin(a) * r * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.1);
    grad.addColorStop(0, colors.light);
    grad.addColorStop(0.65, colors.main);
    grad.addColorStop(1, colors.dark);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowColor = 'transparent';

    // 内压圆环
    ctx.strokeStyle = 'rgba(255, 245, 232, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
    ctx.stroke();

    // 浮雕印记
    ctx.strokeStyle = 'rgba(252, 244, 232, 0.85)';
    ctx.fillStyle = 'rgba(252, 244, 232, 0.88)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (customChar) {
      ctx.font = `600 ${Math.round(r * 0.72)}px ${SERIF_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(customChar.slice(0, 1), 0, 1);
    } else if (emblem === 'moon') {
      ctx.beginPath();
      ctx.arc(2, 0, r * 0.32, 0.45 * Math.PI, 1.55 * Math.PI);
      ctx.arc(8, 0, r * 0.26, 1.35 * Math.PI, 0.65 * Math.PI, true);
      ctx.closePath();
      ctx.fill();
    } else if (emblem === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        const rad = i % 2 === 0 ? r * 0.38 : r * 0.12;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (emblem === 'leaf') {
      ctx.beginPath();
      ctx.moveTo(-r * 0.25, r * 0.28);
      ctx.quadraticCurveTo(-r * 0.3, -r * 0.22, r * 0.28, -r * 0.3);
      ctx.quadraticCurveTo(r * 0.22, r * 0.22, -r * 0.25, r * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.28, r * 0.32);
      ctx.lineTo(r * 0.14, -r * 0.14);
      ctx.stroke();
    } else if (emblem === 'bird') {
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, r * 0.1);
      ctx.quadraticCurveTo(-r * 0.08, -r * 0.28, r * 0.32, -r * 0.18);
      ctx.quadraticCurveTo(r * 0.04, r * 0.04, r * 0.16, r * 0.28);
      ctx.quadraticCurveTo(-r * 0.06, r * 0.08, -r * 0.34, r * 0.1);
      ctx.stroke();
    } else {
      // 默认小雪花
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function wrapHorizontalText(ctx, text, maxWidth) {
    const paragraphs = String(text || '').split('\n');
    const lines = [];
    for (const para of paragraphs) {
      if (!para) {
        lines.push('');
        continue;
      }
      let current = '';
      for (const ch of Array.from(para)) {
        const test = current + ch;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = ch;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
    }
    return lines;
  }

  function wrapVerticalColumns(text, charsPerCol) {
    const paragraphs = String(text || '').split('\n');
    const cols = [];
    for (const para of paragraphs) {
      if (!para) {
        cols.push([]);
        continue;
      }
      const chars = Array.from(para);
      for (let i = 0; i < chars.length; i += charsPerCol) {
        cols.push(chars.slice(i, i + charsPerCol));
      }
    }
    return cols;
  }

  function exportCanvasPng(canvas, filename) {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
    }, 'image/png');
  }

  function renderLetterPoster(letter, options = {}) {
    const paperKey = options.paper || letter.paper || 'xuan';
    const palette = PAPER_PALETTES[paperKey] || PAPER_PALETTES.xuan;
    const isVertical = Boolean(options.vertical);
    const scale = 2;

    if (isVertical) {
      return renderVerticalLetterPoster(letter, palette, paperKey, scale);
    }

    const canvasW = 860;
    const margin = 48;
    const paperW = canvasW - margin * 2;
    const padX = 64;
    const padTop = 70;
    const padBottom = 64;
    const contentW = paperW - padX * 2;
    const lineHeight = 36;

    // 先测算正文与附言高度
    const measureCanvas = document.createElement('canvas');
    const mctx = measureCanvas.getContext('2d');
    mctx.font = `400 18.5px ${SERIF_FONT}`;
    const bodyLines = wrapHorizontalText(mctx, letter.body, contentW);

    const postscripts = Array.isArray(letter.postscripts) ? letter.postscripts : [];
    const psBlocks = postscripts.map((ps) => {
      mctx.font = `400 15.5px ${SERIF_FONT}`;
      return {
        date: ps.date || '',
        lines: wrapHorizontalText(mctx, ps.text || '', contentW - 18)
      };
    });

    const bodyHeight = Math.max(220, bodyLines.length * lineHeight);
    const psHeight = psBlocks.length
      ? 26 + psBlocks.reduce((acc, b) => acc + 28 + b.lines.length * 26 + 14, 0)
      : 0;
    const paperH = padTop + 56 + bodyHeight + 92 + psHeight + padBottom;
    const canvasH = paperH + margin * 2;

    const canvas = document.createElement('canvas');
    canvas.width = canvasW * scale;
    canvas.height = canvasH * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    // 书桌背景
    ctx.fillStyle = palette.desk;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // 信纸投影与本体
    ctx.save();
    ctx.shadowColor = paperKey === 'night' ? 'rgba(0, 0, 0, 0.45)' : 'rgba(35, 31, 27, 0.1)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = palette.paper;
    ctx.fillRect(margin, margin, paperW, paperH);
    ctx.restore();

    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = 1;
    ctx.strokeRect(margin + 0.5, margin + 0.5, paperW - 1, paperH - 1);

    drawPaperGrain(ctx, margin, margin, paperW, paperH, paperKey === 'night');
    drawFoldCreases(ctx, margin, margin, paperW, paperH, palette);

    // 顶部收件人
    const textX = margin + padX;
    let cursorY = margin + padTop;

    ctx.fillStyle = palette.ink;
    ctx.font = `600 21px ${SERIF_FONT}`;
    ctx.fillText(`致 ${letter.to || '未署名'}：`, textX, cursorY);

    // 右上邮戳
    drawPostmark(ctx, margin + paperW - 86, margin + 84, 42, letter.writtenDate, palette.stamp, 'UNSENT POST');

    // 正文与横格线
    cursorY += 50;
    ctx.font = `400 18.5px ${SERIF_FONT}`;
    const lineCount = Math.max(6, bodyLines.length);
    for (let i = 0; i < lineCount; i++) {
      const y = cursorY + i * lineHeight;
      ctx.strokeStyle = palette.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(textX, y + 10);
      ctx.lineTo(textX + contentW, y + 10);
      ctx.stroke();

      if (bodyLines[i]) {
        ctx.fillStyle = palette.ink;
        ctx.fillText(bodyLines[i], textX, y);
      }
    }

    // 落款与火漆
    cursorY += lineCount * lineHeight + 34;
    ctx.strokeStyle = palette.rule;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(textX, cursorY);
    ctx.lineTo(textX + contentW, cursorY);
    ctx.stroke();
    ctx.setLineDash([]);

    if (letter.seal) {
      drawWaxSeal(ctx, textX + 26, cursorY + 34, 22, letter.seal);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = palette.soft;
    if (letter.from) {
      ctx.font = `400 17px ${SERIF_FONT}`;
      ctx.fillText(letter.from, textX + contentW, cursorY + 30);
    }
    const weatherWord = letter.weather && WEATHER_LABELS[letter.weather] ? ` · ${WEATHER_LABELS[letter.weather]}` : '';
    ctx.fillStyle = palette.faint;
    ctx.font = `400 13.5px ${MONO_FONT}`;
    ctx.fillText(`${letter.writtenDate || ''}${weatherWord}`, textX + contentW, cursorY + (letter.from ? 54 : 36));
    ctx.textAlign = 'left';

    // 回看附言
    if (psBlocks.length) {
      cursorY += 86;
      for (const block of psBlocks) {
        ctx.fillStyle = palette.faint;
        ctx.font = `400 12.5px ${MONO_FONT}`;
        ctx.fillText(`P.S. ${block.date}`, textX, cursorY);
        cursorY += 24;
        ctx.fillStyle = palette.soft;
        ctx.font = `400 15.5px ${SERIF_FONT}`;
        for (const line of block.lines) {
          ctx.fillText(line, textX + 12, cursorY);
          cursorY += 26;
        }
        cursorY += 12;
      }
    }

    // 底部轻水印
    ctx.fillStyle = palette.faint;
    ctx.globalAlpha = 0.72;
    ctx.font = `400 11.5px ${MONO_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('unsent · 未寄出的信', canvasW / 2, canvasH - 18);

    const stamp = (letter.writtenDate || 'letter').replace(/-/g, '');
    exportCanvasPng(canvas, `unsent-letter-${stamp}.png`);
  }

  function renderVerticalLetterPoster(letter, palette, paperKey, scale) {
    const charsPerCol = 18;
    const colGap = 40;
    const charStep = 24;
    const bodyCols = wrapVerticalColumns(letter.body, charsPerCol);
    const totalCols = Math.max(8, bodyCols.length + 3); // 收件列 + 正文列 + 落款列
    const margin = 46;
    const padX = 56;
    const padY = 66;
    const paperW = Math.min(1360, Math.max(660, padX * 2 + totalCols * colGap + 40));
    const paperH = padY * 2 + charsPerCol * charStep + 34;
    const canvasW = paperW + margin * 2;
    const canvasH = paperH + margin * 2;

    const canvas = document.createElement('canvas');
    canvas.width = canvasW * scale;
    canvas.height = canvasH * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    ctx.fillStyle = palette.desk;
    ctx.fillRect(0, 0, canvasW, canvasH);

    ctx.save();
    ctx.shadowColor = paperKey === 'night' ? 'rgba(0, 0, 0, 0.45)' : 'rgba(35, 31, 27, 0.1)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = palette.paper;
    ctx.fillRect(margin, margin, paperW, paperH);
    ctx.restore();

    ctx.strokeStyle = palette.edge;
    ctx.strokeRect(margin + 0.5, margin + 0.5, paperW - 1, paperH - 1);
    drawPaperGrain(ctx, margin, margin, paperW, paperH, paperKey === 'night');

    // 竖排红线信笺框
    const boxX = margin + padX;
    const boxY = margin + padY;
    const boxW = paperW - padX * 2;
    const boxH = paperH - padY * 2;
    ctx.strokeStyle = palette.redRule;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    const visibleCols = Math.floor(boxW / colGap);
    for (let i = 1; i < visibleCols; i++) {
      const lx = boxX + boxW - i * colGap;
      ctx.beginPath();
      ctx.moveTo(lx, boxY);
      ctx.lineTo(lx, boxY + boxH);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 最右列：收件人
    let colIdx = 0;
    const drawVerticalCol = (chars, idx, startRow, font, color) => {
      const cx = boxX + boxW - idx * colGap - colGap / 2;
      if (cx < boxX + 10) return;
      ctx.font = font;
      ctx.fillStyle = color;
      chars.forEach((ch, rIdx) => {
        const cy = boxY + 24 + (startRow + rIdx) * charStep;
        if (cy < boxY + boxH - 10) {
          ctx.fillText(ch, cx, cy);
        }
      });
    };

    const toChars = Array.from(`${letter.to || '未署名'} 展`);
    drawVerticalCol(toChars, colIdx, 0, `600 19px ${SERIF_FONT}`, palette.ink);
    colIdx += 2;

    for (const col of bodyCols) {
      drawVerticalCol(col, colIdx, 1, `400 18.5px ${SERIF_FONT}`, palette.ink);
      colIdx += 1;
    }

    // 落款与日期列
    colIdx = Math.min(visibleCols - 1, colIdx + 1);
    const weatherWord = letter.weather && WEATHER_LABELS[letter.weather] ? ` ${WEATHER_LABELS[letter.weather]}` : '';
    const signText = `${letter.from || ''} ${(letter.writtenDate || '').replace(/-/g, '.')}${weatherWord}`.trim();
    const signChars = Array.from(signText);
    const startRow = Math.max(2, charsPerCol - signChars.length);
    drawVerticalCol(signChars, colIdx, startRow, `400 14.5px ${SERIF_FONT}`, palette.soft);

    // 左下邮戳或火漆
    if (letter.seal) {
      drawWaxSeal(ctx, boxX + 34, boxY + boxH - 36, 22, letter.seal);
    }
    drawPostmark(ctx, boxX + 46, boxY + 46, 36, letter.writtenDate, palette.stamp, 'UNSENT');

    ctx.fillStyle = palette.faint;
    ctx.globalAlpha = 0.72;
    ctx.font = `400 11.5px ${MONO_FONT}`;
    ctx.fillText('unsent · 未寄出的信', canvasW / 2, canvasH - 18);

    const stamp = (letter.writtenDate || 'letter').replace(/-/g, '');
    exportCanvasPng(canvas, `unsent-vertical-${stamp}.png`);
  }

  // 导出不剧透正文的“封口信封预览图”
  function renderEnvelopePoster(letter, options = {}) {
    const paperKey = options.paper || letter.paper || 'xuan';
    const palette = PAPER_PALETTES[paperKey] || PAPER_PALETTES.xuan;
    const scale = 2;
    const canvasW = 860;
    const canvasH = 560;
    const padX = 70;
    const padY = 64;
    const envW = canvasW - padX * 2;
    const envH = canvasH - padY * 2;

    const canvas = document.createElement('canvas');
    canvas.width = canvasW * scale;
    canvas.height = canvasH * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    ctx.fillStyle = palette.desk;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // 信封本体
    ctx.save();
    ctx.shadowColor = paperKey === 'night' ? 'rgba(0,0,0,0.48)' : 'rgba(35, 31, 27, 0.12)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = palette.paper;
    ctx.fillRect(padX, padY, envW, envH);
    ctx.restore();

    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(padX + 0.5, padY + 0.5, envW - 1, envH - 1);
    drawPaperGrain(ctx, padX, padY, envW, envH, paperKey === 'night');

    // 信封翻盖 V 形折线
    const midX = padX + envW / 2;
    const flapY = padY + envH * 0.44;
    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padX, padY);
    ctx.lineTo(midX, flapY);
    ctx.lineTo(padX + envW, padY);
    ctx.stroke();

    // 底部斜折浅线
    ctx.strokeStyle = palette.rule;
    ctx.beginPath();
    ctx.moveTo(padX, padY + envH);
    ctx.lineTo(midX - 50, flapY - 12);
    ctx.moveTo(padX + envW, padY + envH);
    ctx.lineTo(midX + 50, flapY - 12);
    ctx.stroke();

    // 邮戳与火漆印
    drawPostmark(ctx, padX + envW - 92, padY + 88, 42, letter.writtenDate, palette.stamp, 'SEALED');
    drawWaxSeal(ctx, midX, flapY, 30, letter.seal || { color: 'cinnabar', emblem: 'snow' });

    // 收件信息
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.ink;
    ctx.font = `600 24px ${SERIF_FONT}`;
    ctx.fillText(`致 ${letter.to || '未署名'}`, midX, padY + envH * 0.69);

    ctx.fillStyle = palette.faint;
    ctx.font = `400 13.5px ${MONO_FONT}`;
    const unlockLine = letter.unlockDate
      ? `写于 ${letter.writtenDate || ''} · 约定 ${letter.unlockDate} 拆封`
      : `写于 ${letter.writtenDate || ''} · 未寄出的信`;
    ctx.fillText(unlockLine, midX, padY + envH * 0.81);

    ctx.globalAlpha = 0.72;
    ctx.font = `400 11.5px ${MONO_FONT}`;
    ctx.fillText('unsent · 本地封装，不经过服务器', canvasW / 2, canvasH - 22);

    const stamp = (letter.writtenDate || 'envelope').replace(/-/g, '');
    exportCanvasPng(canvas, `unsent-envelope-${stamp}.png`);
  }

  window.UnsentPoster = {
    PAPER_PALETTES,
    WAX_COLORS,
    WEATHER_LABELS,
    renderLetterPoster,
    renderEnvelopePoster
  };
})();
