/**
 * 視覺繪圖模組 (HTML5 Canvas & Inline SVG)
 * 零外部圖片依賴，提供扁平化幾何 SVG 圖示與即時互動飲品杯身 Canvas 繪圖
 */
(function (ns) {
  'use strict';

  var SVG_ICONS = {
    cup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1.4 13a1.5 1.5 0 0 1-1.5 1.3H8.9a1.5 1.5 0 0 1-1.5-1.3L6 7Z"/><path d="M4.5 7h15"/><path d="M12 7V3l3-1"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 5c-7 0-12 4-12 11 0 1.5.4 2.7 1 3.7C14 19.3 19 14.5 19 5Z"/><path d="M7 19c2-4 5-7 9-10"/></svg>',
    snowflake: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"/><path d="M4.9 6l14.2 12"/><path d="M19.1 6L4.9 18"/><path d="M9 3.5 12 6l3-2.5"/><path d="M9 20.5 12 18l3 2.5"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/><path d="M3 4h2.6l2.2 11.2a1.4 1.4 0 0 0 1.4 1.1h8.6a1.4 1.4 0 0 0 1.4-1.1L20.5 8H6.2"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 0 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 0 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 0 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.2a1.6 1.6 0 0 0-1.5 1Z"/></svg>',
    history: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>',
    milk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8l2 4v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V8l2-4Z"/><path d="M6 8h12"/><path d="M9 13h6"/></svg>',
    popsicle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 15V8a4 4 0 0 1 8 0v7a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1Z"/><path d="M12 16v5"/></svg>'
  };

  function getSvgIcon(name, className) {
    var svg = SVG_ICONS[name] || SVG_ICONS.cup;
    if (!className) return svg;
    return svg.replace('<svg ', '<svg class="' + className + '" ');
  }

  function getCategoryIconName(category) {
    if (category === '無咖啡因') return 'leaf';
    if (category === '牧場鮮奶冰') return 'popsicle';
    if (category === '綠光牧場鮮奶' || category === '牧場鮮奶茶') return 'milk';
    if (category === '手作特調') return 'snowflake';
    return 'cup';
  }

  /**
   * 根據飲品名稱與分類推算扁平化液體主色
   */
  function resolveDrinkColor(drink) {
    var n = drink.name;
    if (n.indexOf('抹茶') !== -1) return { body: '#63A355', top: '#83BF74' };
    if (n.indexOf('芒果') !== -1 || n.indexOf('柳丁') !== -1) return { body: '#F4B400', top: '#FFD54F' };
    if (n.indexOf('柚') !== -1 || n.indexOf('檸檬') !== -1 || n.indexOf('青檸') !== -1) return { body: '#E5C646', top: '#F5DF76' };
    if (n.indexOf('芋頭') !== -1) return { body: '#C6B3D9', top: '#DCCEEB' };
    if (n.indexOf('洛神') !== -1) return { body: '#C84B5B', top: '#DE707E' };
    if (n.indexOf('蜜桃') !== -1) return { body: '#F09A6A', top: '#F7BA96' };
    if (n.indexOf('黑糖') !== -1 || n.indexOf('冬瓜') !== -1) return { body: '#B87333', top: '#D19356' };
    if (n.indexOf('拿鐵') !== -1 || n.indexOf('鮮奶') !== -1 || n.indexOf('凍奶') !== -1) return { body: '#E6CFA8', top: '#F5E7CE' };
    if (n.indexOf('綠茶') !== -1 || n.indexOf('青茶') !== -1 || n.indexOf('白甘蔗') !== -1 || n.indexOf('青梅') !== -1) {
      return { body: '#89B85C', top: '#A8CF82' };
    }
    if (n.indexOf('養樂多') !== -1) return { body: '#E8DCB5', top: '#F5EDD0' };
    return { body: '#C97B3A', top: '#DF9B61' };
  }

  /**
   * 頁首扁平化品牌插畫 Canvas
   */
  function drawBrandLogo(canvas) {
    if (!canvas || !canvas.getContext) return;
    var dpr = window.devicePixelRatio || 1;
    var size = 52;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';

    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    // 黃色圓底
    ctx.fillStyle = '#FFD54F';
    ctx.beginPath();
    ctx.arc(26, 26, 24, 0, Math.PI * 2);
    ctx.fill();

    // 外框
    ctx.strokeStyle = '#1F6E43';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 扁平飲料杯身
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(16, 17);
    ctx.lineTo(36, 17);
    ctx.lineTo(33, 40);
    ctx.lineTo(19, 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 茶湯層
    ctx.fillStyle = '#2E8B57';
    ctx.beginPath();
    ctx.moveTo(17.2, 24);
    ctx.lineTo(34.8, 24);
    ctx.lineTo(32.8, 39);
    ctx.lineTo(19.2, 39);
    ctx.closePath();
    ctx.fill();

    // 吸管
    ctx.strokeStyle = '#1F6E43';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(26, 17);
    ctx.lineTo(29, 9);
    ctx.lineTo(35, 8);
    ctx.stroke();

    // 兩顆珍珠
    ctx.fillStyle = '#1B3B2B';
    ctx.beginPath();
    ctx.arc(23, 35, 2.1, 0, Math.PI * 2);
    ctx.arc(29, 35, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * 客製化視窗即時飲品視覺化 Canvas
   */
  function CupPreviewCanvas(canvas) {
    this.canvas = canvas;
  }

  CupPreviewCanvas.prototype.render = function (drink, state) {
    if (!this.canvas || !this.canvas.getContext || !drink) return;
    var dpr = window.devicePixelRatio || 1;
    var w = 156;
    var h = 186;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';

    var ctx = this.canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // 背景扁平圓形襯底
    ctx.fillStyle = '#EBF5EE';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 + 6, 66, 0, Math.PI * 2);
    ctx.fill();

    var colors = resolveDrinkColor(drink);

    // 冰棒特別繪圖
    if (drink.category === '牧場鮮奶冰') {
      this._drawPopsicle(ctx, w, h, colors);
      return;
    }

    // 家庭號鮮奶盒特別繪圖
    if (drink.name.indexOf('家庭號') !== -1) {
      this._drawMilkCarton(ctx, w, h);
      return;
    }

    // M / L 杯身比例
    var isMedium = state.size === 'M';
    var cupTopY = isMedium ? 62 : 48;
    var cupBottomY = 160;
    var topHalf = isMedium ? 33 : 37;
    var botHalf = isMedium ? 24 : 26;
    var cx = w / 2;

    // 吸管
    ctx.strokeStyle = '#F4B400';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 8, cupTopY + 12);
    ctx.lineTo(cx + 18, cupTopY - 26);
    ctx.stroke();

    // 熱／溫飲蒸氣
    if (state.ice === '溫' || state.ice === '熱') {
      ctx.strokeStyle = '#2E8B57';
      ctx.lineWidth = 2.2;
      for (var s = -1; s <= 1; s++) {
        var sx = cx - 16 + s * 14;
        ctx.beginPath();
        ctx.moveTo(sx, cupTopY - 8);
        ctx.quadraticCurveTo(sx - 5, cupTopY - 18, sx + 2, cupTopY - 26);
        ctx.stroke();
      }
    }

    // 杯身路徑與剪裁
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - topHalf, cupTopY);
    ctx.lineTo(cx + topHalf, cupTopY);
    ctx.lineTo(cx + botHalf, cupBottomY);
    ctx.lineTo(cx - botHalf, cupBottomY);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.clip();

    // 液體填充
    var liquidTop = cupTopY + 12;
    ctx.fillStyle = colors.body;
    ctx.fillRect(cx - topHalf - 4, liquidTop, topHalf * 2 + 8, cupBottomY - liquidTop + 2);

    // 頂部奶蓋/表面層
    ctx.fillStyle = colors.top;
    ctx.fillRect(cx - topHalf - 4, liquidTop, topHalf * 2 + 8, 8);

    // 冰塊渲染
    var iceCount = 0;
    if (state.ice === '正常') iceCount = 5;
    else if (state.ice === '少冰') iceCount = 3;
    else if (state.ice === '微冰') iceCount = 2;

    for (var i = 0; i < iceCount; i++) {
      var ix = cx - 18 + (i % 3) * 14 + (i > 2 ? 6 : 0);
      var iy = liquidTop + 10 + Math.floor(i / 3) * 15;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.fillRect(ix, iy, 11, 11);
      ctx.strokeRect(ix, iy, 11, 11);
    }

    // 加料渲染
    this._drawToppings(ctx, cx, cupBottomY, state.toppings || []);
    ctx.restore();

    // 杯身扁平外框
    ctx.strokeStyle = '#1F6E43';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - topHalf, cupTopY);
    ctx.lineTo(cx + topHalf, cupTopY);
    ctx.lineTo(cx + botHalf, cupBottomY);
    ctx.lineTo(cx - botHalf, cupBottomY);
    ctx.closePath();
    ctx.stroke();

    // 杯蓋封膜線
    ctx.fillStyle = '#1F6E43';
    ctx.fillRect(cx - topHalf - 4, cupTopY - 5, topHalf * 2 + 8, 7);

    // 尺寸標籤丸
    ctx.fillStyle = '#FFD54F';
    ctx.fillRect(cx - 12, cupBottomY - 28, 24, 16);
    ctx.fillStyle = '#1B3B2B';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.size || 'L', cx, cupBottomY - 20);
  };

  CupPreviewCanvas.prototype._drawToppings = function (ctx, cx, bottomY, toppings) {
    if (!toppings.length) return;
    for (var tIdx = 0; tIdx < toppings.length; tIdx++) {
      var name = toppings[tIdx].name;
      var baseY = bottomY - 10 - tIdx * 10;
      if (name === '珍珠' || name === '脆啵啵球') {
        ctx.fillStyle = name === '脆啵啵球' ? '#FFD54F' : '#2C221E';
        for (var k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.arc(cx + k * 9, baseY - (Math.abs(k) % 2) * 4, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = name === '仙草凍' ? '#2A2D28' : (name === '綠茶凍' ? '#4F8F4A' : '#D98A2B');
        for (var c = -2; c <= 1; c++) {
          ctx.fillRect(cx + c * 11, baseY - 6, 8, 8);
        }
      }
    }
  };

  CupPreviewCanvas.prototype._drawPopsicle = function (ctx, w, h, colors) {
    var cx = w / 2;
    // 木棒
    ctx.fillStyle = '#D9A76A';
    ctx.fillRect(cx - 7, 130, 14, 36);
    // 冰棒本體（圓角矩形路徑，確保跨瀏覽器相容）
    var x = cx - 32;
    var y = 46;
    var bw = 64;
    var bh = 90;
    var rTop = 26;
    var rBot = 8;
    ctx.fillStyle = colors.body;
    ctx.strokeStyle = '#1F6E43';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + rTop, y);
    ctx.lineTo(x + bw - rTop, y);
    ctx.quadraticCurveTo(x + bw, y, x + bw, y + rTop);
    ctx.lineTo(x + bw, y + bh - rBot);
    ctx.quadraticCurveTo(x + bw, y + bh, x + bw - rBot, y + bh);
    ctx.lineTo(x + rBot, y + bh);
    ctx.quadraticCurveTo(x, y + bh, x, y + bh - rBot);
    ctx.lineTo(x, y + rTop);
    ctx.quadraticCurveTo(x, y, x + rTop, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 亮面色塊
    ctx.fillStyle = colors.top;
    ctx.fillRect(cx - 20, 62, 10, 56);
  };

  CupPreviewCanvas.prototype._drawMilkCarton = function (ctx, w, h) {
    var cx = w / 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1F6E43';
    ctx.lineWidth = 3;
    // 盒身
    ctx.fillRect(cx - 30, 64, 60, 96);
    ctx.strokeRect(cx - 30, 64, 60, 96);
    // 屋頂折線
    ctx.fillStyle = '#2E8B57';
    ctx.beginPath();
    ctx.moveTo(cx - 30, 64);
    ctx.lineTo(cx, 38);
    ctx.lineTo(cx + 30, 64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 黃色腰帶
    ctx.fillStyle = '#FFD54F';
    ctx.fillRect(cx - 28, 96, 56, 28);
    ctx.fillStyle = '#1B3B2B';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('100% 鮮乳', cx, 114);
  };

  /**
   * 訂單成功扁平彩紙 Canvas 動畫
   */
  function playCelebration(canvas) {
    if (!canvas || !canvas.getContext) return;
    var w = canvas.parentElement ? canvas.parentElement.clientWidth : 360;
    var h = 110;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    var palette = ['#1F6E43', '#2E8B57', '#F4B400', '#FFD54F', '#81C784'];
    var pieces = [];
    for (var i = 0; i < 36; i++) {
      pieces.push({
        x: Math.random() * w,
        y: -10 - Math.random() * 50,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 1.6 + Math.random() * 2.4,
        size: 5 + Math.random() * 5,
        color: palette[i % palette.length],
        rot: Math.random() * Math.PI
      });
    }

    var frame = 0;
    function tick() {
      frame++;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < pieces.length; i++) {
        var p = pieces[i];
        p.x += p.vx;
        p.y += p.vy;
        p.rot += 0.08;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
      if (frame < 85) {
        window.requestAnimationFrame(tick);
      }
    }
    window.requestAnimationFrame(tick);
  }

  ns.Graphics = {
    getSvgIcon: getSvgIcon,
    getCategoryIconName: getCategoryIconName,
    drawBrandLogo: drawBrandLogo,
    CupPreviewCanvas: CupPreviewCanvas,
    playCelebration: playCelebration
  };
})(window.TeaOrder = window.TeaOrder || {});
