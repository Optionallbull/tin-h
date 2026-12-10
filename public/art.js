/* ==========================================================================
   HỒ SƠ 01 · AWWWARDS DARK-NOIR JAVASCRIPT CANVAS2D ART ENGINE
   Cảm hứng thị giác: Missing (SBS) × The Witnesses × ACO (predominantly #050506)
   Động cơ 5 cọ lập trình thuần JavaScript:
     1. Flat Hog-Bristle Gouache (cọ lông heo tạo mảng sơn dầu trầm)
     2. Curved Sable Ink Brush (cọ lông chồn tạo đường nét chiaroscuro)
     3. Wet Sumi Ink Glaze (lớp mực loang tạo chiều sâu bóng tối)
     4. Palette Knife Impasto (dao bay vẽ ánh đèn tungsten & phản quang teal)
     5. Dry Forensic Wax Pencil (chì sáp đỏ/teal đánh dấu vật chứng)
   ========================================================================== */
(function (global) {
  'use strict';

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgba(hex, a) {
    var c = hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')';
  }

  function shiftHex(hex, delta) {
    var c = hexToRgb(hex);
    var r = Math.max(0, Math.min(255, Math.round(c[0] + delta)));
    var g = Math.max(0, Math.min(255, Math.round(c[1] + delta)));
    var b = Math.max(0, Math.min(255, Math.round(c[2] + delta)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* ------------------------------------------------------------------------
     BỘ 5 LOẠI CỌ VẼ HỮU CƠ
     ------------------------------------------------------------------------ */
  function bristleStroke(ctx, x0, y0, x1, y1, opts) {
    var o = opts || {};
    var rng = o.rng || mulberry32(101);
    var color = o.color || '#181a1f';
    var width = o.width || 16;
    var alpha = o.alpha != null ? o.alpha : 0.65;
    var bristles = o.bristles || Math.max(6, Math.min(22, Math.round(width * 0.85)));
    var wobble = o.wobble != null ? o.wobble : 1.5;

    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len;
    var ny = dx / len;
    var steps = Math.max(5, Math.min(20, Math.round(len / 16)));

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = rgba(color, alpha * 0.22);
    ctx.lineWidth = width * 0.94;
    ctx.stroke();

    for (var i = 0; i < bristles; i++) {
      var frac = (i / Math.max(1, bristles - 1)) - 0.5;
      var offset = frac * width + (rng() - 0.5) * 1.4;
      var tone = (rng() - 0.5) * 24;
      var fade = 0.52 + rng() * 0.48;
      var startSkip = rng() * 0.08;
      var endCut = 0.9 + rng() * 0.1;

      ctx.beginPath();
      for (var s = 0; s <= steps; s++) {
        var t = startSkip + (endCut - startSkip) * (s / steps);
        var curve = Math.sin(t * Math.PI) * (rng() - 0.5) * wobble;
        var px = x0 + dx * t + nx * (offset + curve);
        var py = y0 + dy * t + ny * (offset + curve);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = shiftHex(color, tone);
      ctx.globalAlpha = Math.max(0.05, alpha * fade * (1 - Math.abs(frac) * 0.45));
      ctx.lineWidth = Math.max(0.7, (width / bristles) * (0.95 + rng() * 0.6));
      ctx.stroke();
    }
    ctx.restore();
  }

  function brushCurve(ctx, pts, opts) {
    if (!pts || pts.length < 2) return;
    var o = opts || {};
    var rng = o.rng || mulberry32(202);
    var color = o.color || '#101214';
    var width = o.width || 6;
    var alpha = o.alpha != null ? o.alpha : 0.72;
    var strands = o.strands || 5;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var k = 0; k < strands; k++) {
      var ox = (rng() - 0.5) * width * 0.55;
      var oy = (rng() - 0.5) * width * 0.55;
      ctx.beginPath();
      ctx.moveTo(pts[0][0] + ox, pts[0][1] + oy);
      for (var i = 1; i < pts.length - 1; i++) {
        var mx = (pts[i][0] + pts[i + 1][0]) * 0.5 + ox;
        var my = (pts[i][1] + pts[i + 1][1]) * 0.5 + oy;
        ctx.quadraticCurveTo(pts[i][0] + ox, pts[i][1] + oy, mx, my);
      }
      var last = pts[pts.length - 1];
      ctx.lineTo(last[0] + ox, last[1] + oy);
      ctx.strokeStyle = shiftHex(color, (rng() - 0.5) * 18);
      ctx.globalAlpha = alpha * (0.42 + rng() * 0.48);
      ctx.lineWidth = Math.max(0.7, width * (0.35 + rng() * 0.55));
      ctx.stroke();
    }
    ctx.restore();
  }

  function inkWash(ctx, x, y, rx, ry, color, alpha, rot, rng) {
    var r = rng || mulberry32(303);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    for (var i = 0; i < 4; i++) {
      var sx = rx * (0.76 + r() * 0.38);
      var sy = ry * (0.76 + r() * 0.38);
      var ox = (r() - 0.5) * rx * 0.24;
      var oy = (r() - 0.5) * ry * 0.24;
      ctx.beginPath();
      for (var a = 0; a < 12; a++) {
        var ang = (a / 12) * Math.PI * 2;
        var rad = 0.85 + r() * 0.3;
        var px = ox + Math.cos(ang) * sx * rad;
        var py = oy + Math.sin(ang) * sy * rad;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = rgba(color, alpha * (0.28 + r() * 0.22));
      ctx.fill();
    }
    ctx.restore();
  }

  function knifeEdge(ctx, x0, y0, x1, y1, color, w, alpha, rng) {
    var r = rng || mulberry32(404);
    ctx.save();
    ctx.lineCap = 'butt';
    for (var i = 0; i < 3; i++) {
      var jx = (r() - 0.5) * w * 0.38;
      var jy = (r() - 0.5) * w * 0.38;
      ctx.beginPath();
      ctx.moveTo(x0 + jx, y0 + jy);
      ctx.lineTo(x1 + jx, y1 + jy);
      ctx.strokeStyle = shiftHex(color, i === 0 ? 18 : -10);
      ctx.globalAlpha = (alpha != null ? alpha : 0.85) * (i === 0 ? 0.92 : 0.4);
      ctx.lineWidth = Math.max(0.9, w * (i === 0 ? 0.65 : 1.15));
      ctx.stroke();
    }
    ctx.restore();
  }

  function waxPencil(ctx, x0, y0, x1, y1, color, w, alpha, rng) {
    var r = rng || mulberry32(505);
    var dist = Math.hypot(x1 - x0, y1 - y0);
    var dots = Math.max(10, Math.round(dist * 1.1));
    ctx.save();
    ctx.fillStyle = color || '#d43b32';
    for (var i = 0; i <= dots; i++) {
      var t = i / dots;
      var px = x0 + (x1 - x0) * t + (r() - 0.5) * w * 0.85;
      var py = y0 + (y1 - y0) * t + (r() - 0.5) * w * 0.85;
      if (r() < 0.78) {
        ctx.globalAlpha = (alpha != null ? alpha : 0.75) * (0.35 + r() * 0.65);
        ctx.fillRect(px, py, 1.1 + r() * w * 0.55, 1.1 + r() * w * 0.45);
      }
    }
    ctx.restore();
  }

  function waxCircle(ctx, cx, cy, rx, ry, color, rng) {
    var r = rng || mulberry32(509);
    var segs = 28;
    for (var pass = 0; pass < 2; pass++) {
      var px0 = cx + rx;
      var py0 = cy;
      for (var i = 1; i <= segs + 3; i++) {
        var ang = (i / segs) * Math.PI * 2 + pass * 0.2;
        var rad = 0.94 + r() * 0.14;
        var px1 = cx + Math.cos(ang) * rx * rad;
        var py1 = cy + Math.sin(ang) * ry * rad;
        waxPencil(ctx, px0, py0, px1, py1, color || '#d43b32', 2.2, 0.78, r);
        px0 = px1;
        py0 = py1;
      }
    }
  }

  function filmGrain(ctx, w, h, rng) {
    var r = rng || mulberry32(606);
    var specks = Math.min(2600, Math.round((w * h) / 240));
    ctx.save();
    for (var i = 0; i < specks; i++) {
      var x = r() * w;
      var y = r() * h;
      ctx.fillStyle = r() > 0.55 ? 'rgba(235,244,242,0.04)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, y, 1 + r() * 1.8, 1 + r() * 1.4);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     1. TRANH BÌA 16:9 AWWWARDS NOIR: "KHE CỬA ĐÊM MƯA — PHÒNG NGỦ TẦNG 2"
     ------------------------------------------------------------------------ */
  function paintHeroBase(canvas) {
    var w = canvas.width;
    var h = canvas.height;
    var ctx = canvas.getContext('2d');
    var rng = mulberry32(13042027);

    // Nền đen sâu điện ảnh (#050506)
    ctx.fillStyle = '#050506';
    ctx.fillRect(0, 0, w, h);

    // Tường gỗ tối & sương đêm vẽ bằng cọ lông heo bản lớn
    for (var y = 0; y < h; y += 22) {
      bristleStroke(ctx, -20, y, w + 20, y + (rng() - 0.5) * 12, {
        color: y < h * 0.6 ? '#0d1014' : '#08090c',
        width: 34, alpha: 0.5, bristles: 14, rng: rng,
      });
    }

    // Cửa sổ chớp Pháp nhìn ra màn mưa lạnh ánh teal-blue (Missing aesthetic)
    var wx = w * 0.58;
    var wy = h * 0.08;
    var ww = w * 0.25;
    var wh = h * 0.58;

    ctx.fillStyle = '#071316';
    ctx.fillRect(wx, wy, ww, wh);
    for (var s = 0; s < 22; s++) {
      var sy = wy + (s / 22) * wh;
      bristleStroke(ctx, wx - 6, sy, wx + ww + 6, sy + 18, {
        color: s < 10 ? '#0f272c' : (s < 16 ? '#173a40' : '#0b1d22'),
        width: 22, alpha: 0.58, bristles: 12, rng: rng,
      });
    }
    // Ánh trăng teal mờ qua kính ướt
    inkWash(ctx, wx + ww * 0.62, wy + wh * 0.26, ww * 0.36, wh * 0.22, '#49c5b6', 0.24, -0.2, rng);
    inkWash(ctx, wx + ww * 0.58, wy + wh * 0.24, ww * 0.14, wh * 0.1, '#a9efe6', 0.18, 0.1, rng);

    // Bóng cây ngoài sân
    for (var b = 0; b < 6; b++) {
      var bx = wx + ww * (0.12 + b * 0.16);
      brushCurve(ctx, [
        [bx, wy + wh],
        [bx + (rng() - 0.5) * 26, wy + wh * 0.64],
        [bx + (rng() - 0.5) * 42, wy + wh * 0.32],
      ], { color: '#040a0c', width: 10 + rng() * 12, alpha: 0.78, strands: 6, rng: rng });
    }

    // Song cửa gỗ đen
    var fc = '#151210';
    bristleStroke(ctx, wx, wy, wx + ww, wy, { color: fc, width: 12, alpha: 0.96, rng: rng });
    bristleStroke(ctx, wx, wy + wh, wx + ww, wy + wh, { color: fc, width: 14, alpha: 0.96, rng: rng });
    bristleStroke(ctx, wx, wy, wx, wy + wh, { color: fc, width: 12, alpha: 0.96, rng: rng });
    bristleStroke(ctx, wx + ww, wy, wx + ww, wy + wh, { color: fc, width: 12, alpha: 0.96, rng: rng });
    bristleStroke(ctx, wx + ww * 0.5, wy, wx + ww * 0.5, wy + wh, { color: fc, width: 8, alpha: 0.92, rng: rng });
    bristleStroke(ctx, wx, wy + wh * 0.52, wx + ww, wy + wh * 0.52, { color: fc, width: 7, alpha: 0.92, rng: rng });
    knifeEdge(ctx, wx + 4, wy + 8, wx + 4, wy + wh - 8, '#49c5b6', 2, 0.36, rng);

    // Quầng sáng đèn ngủ tungsten cô độc ở giữa phòng tối
    var lampX = w * 0.49;
    var lampY = h * 0.44;
    inkWash(ctx, lampX, lampY + 24, w * 0.3, h * 0.36, '#8f4d18', 0.25, 0.04, rng);
    inkWash(ctx, lampX, lampY + 12, w * 0.19, h * 0.23, '#d48634', 0.32, -0.03, rng);
    inkWash(ctx, lampX, lampY, w * 0.09, h * 0.11, '#f7cb78', 0.38, 0, rng);

    // Giường & chăn tối màu bên phải
    var bedY = h * 0.64;
    for (var bf = 0; bf < 11; bf++) {
      var by = bedY + bf * 14;
      bristleStroke(ctx, w * 0.56, by, w * 0.98, by - 12 + (rng() - 0.5) * 12, {
        color: bf < 4 ? '#352c25' : (bf < 8 ? '#1d1815' : '#0e0c0b'),
        width: 24, alpha: 0.78, bristles: 12, rng: rng,
      });
    }
    knifeEdge(ctx, w * 0.58, bedY + 14, w * 0.78, bedY + 4, '#c79355', 3.6, 0.44, rng);

    // Tủ đầu giường gỗ mun + hộp thuốc 7 ngày + tách trà gừng
    var tx = w * 0.37;
    var ty = h * 0.60;
    var tw = w * 0.24;
    for (var p = 0; p < 7; p++) {
      bristleStroke(ctx, tx - 12, ty + p * 7, tx + tw + 12, ty + p * 7, {
        color: p < 3 ? '#3b2516' : '#1b110b',
        width: 11, alpha: 0.92, bristles: 10, rng: rng,
      });
    }
    for (var tb = 0; tb < 14; tb++) {
      bristleStroke(ctx, tx, ty + 46 + tb * 16, tx + tw, ty + 46 + tb * 16, {
        color: tb % 2 === 0 ? '#140d09' : '#0b0806',
        width: 20, alpha: 0.94, bristles: 10, rng: rng,
      });
    }
    knifeEdge(ctx, tx - 6, ty + 3, tx + tw + 6, ty + 3, '#e5a452', 2.8, 0.62, rng);

    // Đèn ngủ chao vải
    bristleStroke(ctx, lampX, lampY + 30, lampX, ty + 14, { color: '#271910', width: 10, alpha: 0.95, rng: rng });
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lampX - 38, lampY - 32);
    ctx.lineTo(lampX + 38, lampY - 32);
    ctx.lineTo(lampX + 58, lampY + 32);
    ctx.lineTo(lampX - 58, lampY + 32);
    ctx.closePath();
    ctx.fillStyle = '#d99842';
    ctx.fill();
    for (var sh = 0; sh < 9; sh++) {
      var sx = lampX - 48 + sh * 12;
      bristleStroke(ctx, sx, lampY - 30, sx + (sx - lampX) * 0.25, lampY + 32, {
        color: sh > 2 && sh < 6 ? '#fce09b' : '#b87024',
        width: 11, alpha: 0.65, bristles: 7, rng: rng,
      });
    }
    knifeEdge(ctx, lampX - 56, lampY + 32, lampX + 56, lampY + 32, '#fff0c6', 3, 0.88, rng);
    ctx.restore();

    // Hộp thuốc 7 ngăn + khoanh sáp đỏ ngăn Chủ Nhật
    var px = tx + tw * 0.12;
    var py = ty + 15;
    var pw = tw * 0.44;
    bristleStroke(ctx, px, py + 7, px + pw, py + 7, { color: '#d7cfc0', width: 22, alpha: 0.86, bristles: 10, rng: rng });
    for (var c = 1; c < 7; c++) {
      var cx = px + (c / 7) * pw;
      bristleStroke(ctx, cx, py - 4, cx, py + 18, { color: '#4d4438', width: 2, alpha: 0.75, bristles: 3, rng: rng });
    }
    bristleStroke(ctx, px + pw * 0.84, py - 14, px + pw + 6, py - 3, { color: '#ede5d5', width: 6, alpha: 0.82, rng: rng });
    waxCircle(ctx, px + pw * 0.91, py + 6, 18, 14, '#d43b32', rng);

    // Tách trà gừng
    var cupX = tx + tw * 0.76;
    var cupY = ty + 8;
    bristleStroke(ctx, cupX - 13, cupY + 4, cupX + 13, cupY + 4, { color: '#dfd6c4', width: 20, alpha: 0.9, bristles: 8, rng: rng });
    knifeEdge(ctx, cupX - 11, cupY - 4, cupX + 9, cupY - 4, '#fff6e4', 2, 0.7, rng);

    // Viên K8 rơi dưới sàn + vòng đánh dấu teal pháp y
    var v2x = w * 0.62;
    var v2y = h * 0.87;
    ctx.fillStyle = '#eee4d0';
    ctx.beginPath();
    ctx.ellipse(v2x, v2y, 6, 3.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    waxCircle(ctx, v2x, v2y, 17, 13, '#49c5b6', rng);

    // Cánh cửa gỗ mở hé tiền cảnh bên trái (chiếm 32% để chữ editorial nổi cực sắc!)
    var doorW = w * 0.32;
    ctx.fillStyle = '#050506';
    ctx.fillRect(0, 0, doorW, h);
    for (var dw = 0; dw < 16; dw++) {
      var dx = (dw / 16) * doorW;
      bristleStroke(ctx, dx, -10, dx + (rng() - 0.5) * 5, h + 10, {
        color: dw > 12 ? '#16100c' : '#08080a',
        width: 24, alpha: 0.85, bristles: 10, rng: rng,
      });
    }
    knifeEdge(ctx, doorW - 2, 0, doorW - 2, h, '#e2a04c', 4.2, 0.82, rng);
    knifeEdge(ctx, doorW - 7, 0, doorW - 7, h, '#693d18', 6, 0.45, rng);

    // Góc phải tối sâu tạo khung rạp chiếu phim
    for (var rw = 0; rw < 6; rw++) {
      bristleStroke(ctx, w * 0.92 + rw * 18, -10, w * 0.92 + rw * 18, h + 10, {
        color: '#050506', width: 26, alpha: 0.9, bristles: 8, rng: rng,
      });
    }

    // Dòng tọa độ pháp y kiểu Missing (Awwwards)
    ctx.save();
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(73, 197, 182, 0.78)';
    ctx.fillText('V2 · VIÊN K8 RƠI DƯỚI CHÂN GIƯỜNG', v2x + 24, v2y + 4);
    ctx.fillStyle = 'rgba(243, 241, 236, 0.4)';
    ctx.fillText('CASE 01 // 10.7769° N · 22:15 · TÂN AN HÒA', w * 0.36, h * 0.95);
    ctx.restore();

    filmGrain(ctx, w, h, rng);
  }

  function startHeroLoop(canvas) {
    if (!canvas || !canvas.getContext) return;
    canvas.width = 1280;
    canvas.height = 720;

    var off = document.createElement('canvas');
    off.width = canvas.width;
    off.height = canvas.height;
    paintHeroBase(off);

    var ctx = canvas.getContext('2d');
    ctx.drawImage(off, 0, 0);

    var reduced = typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof requestAnimationFrame !== 'function') return;

    var pointer = { x: 0.62, y: 0.46, active: false };
    var parent = canvas.parentElement;
    if (parent && parent.addEventListener) {
      parent.addEventListener('pointermove', function (ev) {
        var r = canvas.getBoundingClientRect();
        if (!r.width || !r.height) return;
        pointer.x = (ev.clientX - r.left) / r.width;
        pointer.y = (ev.clientY - r.top) / r.height;
        pointer.active = true;
      });
      parent.addEventListener('pointerleave', function () { pointer.active = false; });
    }

    var rng = mulberry32(9912);
    var drops = [];
    for (var i = 0; i < 46; i++) {
      drops.push({
        x: canvas.width * (0.58 + rng() * 0.25),
        y: canvas.height * (0.08 + rng() * 0.58),
        len: 14 + rng() * 24,
        vy: 1.5 + rng() * 2.5,
        a: 0.16 + rng() * 0.26,
      });
    }

    var rafId = 0;
    var visible = true;
    var t = 0;
    if (typeof IntersectionObserver !== 'undefined') {
      var obs = new IntersectionObserver(function (entries) {
        visible = entries[0] && entries[0].isIntersecting;
      });
      obs.observe(canvas);
    }

    function tick() {
      rafId = requestAnimationFrame(tick);
      if (!visible) return;
      t += 0.028;
      ctx.drawImage(off, 0, 0);

      // Nhịp thở ánh đèn ngủ ấm
      var glow = 0.04 + Math.sin(t * 1.4) * 0.02 + Math.sin(t * 3.5) * 0.01;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(226, 158, 66,' + glow.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(canvas.width * 0.49, canvas.height * 0.45, canvas.width * 0.22, 0, Math.PI * 2);
      ctx.fill();

      // Luồng đèn pin pháp y theo con trỏ chuột (tinh tế kiểu Missing)
      if (pointer.active) {
        var gx = pointer.x * canvas.width;
        var gy = pointer.y * canvas.height;
        var grad = ctx.createRadialGradient(gx, gy, 8, gx, gy, 190);
        grad.addColorStop(0, 'rgba(73, 197, 182, 0.12)');
        grad.addColorStop(1, 'rgba(73, 197, 182, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(gx, gy, 190, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Vệt mưa lạnh trên kính cửa sổ
      ctx.save();
      ctx.beginPath();
      ctx.rect(canvas.width * 0.585, canvas.height * 0.09, canvas.width * 0.24, canvas.height * 0.56);
      ctx.clip();
      ctx.strokeStyle = 'rgba(135, 224, 214, 0.34)';
      ctx.lineWidth = 1.2;
      for (var i = 0; i < drops.length; i++) {
        var d = drops[i];
        d.y += d.vy;
        d.x -= d.vy * 0.16;
        if (d.y > canvas.height * 0.66) {
          d.y = canvas.height * 0.08;
          d.x = canvas.width * (0.585 + ((i * 37) % 100) / 410);
        }
        ctx.globalAlpha = d.a;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.16, d.y + d.len);
        ctx.stroke();
      }
      ctx.restore();
    }
    rafId = requestAnimationFrame(tick);
    return function stop() { cancelAnimationFrame(rafId); };
  }

  /* ------------------------------------------------------------------------
     2. 5 TRANH PHÁP Y & GIÁM SÁT DARK-NOIR (560×260) — THUẦN DARK MODE
     ------------------------------------------------------------------------ */
  function paintEvidencePlate(canvas, kind) {
    if (!canvas || !canvas.getContext) return;
    canvas.width = 560;
    canvas.height = 260;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    var seedMap = { scene: 711, pills: 712, cctv: 713, alley: 714, will: 715 };
    var rng = mulberry32(seedMap[kind] || 711);

    // Tất cả đều nền obsidian dark mode để không phá vỡ thẩm mỹ tối
    ctx.fillStyle = '#07080a';
    ctx.fillRect(0, 0, w, h);

    if (kind === 'scene') {
      for (var y = 0; y < h; y += 16) {
        bristleStroke(ctx, -10, y, w + 10, y + (rng() - 0.5) * 6, {
          color: y < h * 0.55 ? '#171310' : '#0f0d0b', width: 22, alpha: 0.65, bristles: 10, rng: rng,
        });
      }
      inkWash(ctx, w * 0.52, h * 0.68, w * 0.28, h * 0.24, '#49c5b6', 0.2, -0.15, rng);
      bristleStroke(ctx, w * 0.74, 0, w * 0.74, h, { color: '#0d0907', width: 44, alpha: 0.95, rng: rng });
      knifeEdge(ctx, w * 0.7, 0, w * 0.7, h, '#8c6945', 2.4, 0.5, rng);
      // Viên K8 dưới chân giường + mốc đồng
      ctx.fillStyle = '#efe7d6';
      ctx.beginPath();
      ctx.ellipse(w * 0.52, h * 0.68, 13, 7.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
      waxCircle(ctx, w * 0.52, h * 0.68, 32, 22, '#49c5b6', rng);
      ctx.fillStyle = '#d43b32';
      ctx.fillRect(w * 0.61, h * 0.56, 38, 28);
      ctx.fillStyle = '#fff';
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillText('V2', w * 0.61 + 9, h * 0.56 + 19);
      ctx.fillStyle = 'rgba(243,241,236,0.68)';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillText('HIỆN TRƯỜNG PHÒNG NGỦ · VẬT CHỨNG V2 (MÃ K8)', 18, h - 16);
      filmGrain(ctx, w, h, rng);
      return;
    }

    if (kind === 'pills') {
      // Hộp chia thuốc 7 ngày trên nền đá đen mờ
      for (var py = 0; py < h; py += 18) {
        bristleStroke(ctx, 0, py, w, py + (rng() - 0.5) * 5, {
          color: '#111418', width: 24, alpha: 0.55, bristles: 9, rng: rng,
        });
      }
      var bx = 36, by = 48, bw = w - 72, bh = 112;
      bristleStroke(ctx, bx, by + bh * 0.5, bx + bw, by + bh * 0.5, {
        color: '#1c2126', width: bh, alpha: 0.92, bristles: 16, rng: rng,
      });
      var days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
      var cellW = bw / 7;
      for (var d = 0; d < 7; d++) {
        var cx = bx + d * cellW;
        bristleStroke(ctx, cx, by, cx, by + bh, { color: '#3b444d', width: 2, alpha: 0.8, bristles: 3, rng: rng });
        ctx.fillStyle = d === 6 ? '#e2584c' : '#8d969e';
        ctx.font = '600 12px "JetBrains Mono", monospace';
        ctx.fillText(days[d], cx + cellW * 0.34, by + 22);
        var pillX = cx + cellW * 0.5, pillY = by + bh * 0.64;
        if (d < 6) {
          ctx.fillStyle = '#e8e5dc';
          ctx.beginPath();
          ctx.arc(pillX, pillY, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2c2f33';
          ctx.font = '600 9.5px "JetBrains Mono", monospace';
          ctx.fillText('H5', pillX - 6, pillY + 3.5);
        } else {
          ctx.fillStyle = '#d9be8f';
          ctx.beginPath();
          ctx.ellipse(pillX, pillY, 18, 10, -0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2b130f';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillText('K8', pillX - 7, pillY + 3.5);
          waxCircle(ctx, pillX, pillY, 26, 20, '#d43b32', rng);
        }
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = '#49c5b6';
      ctx.font = '500 11.5px "JetBrains Mono", monospace';
      ctx.fillText('TOA GỐC: H5 (T2–CN)  //  HÓA ĐƠN MT-0304: K8 · GIA HƯNG', 36, h - 24);
      waxPencil(ctx, 290, h - 16, 520, h - 16, '#d43b32', 2, 0.75, rng);
      filmGrain(ctx, w, h, rng);
      return;
    }

    if (kind === 'cctv') {
      ctx.fillStyle = '#060d0c';
      ctx.fillRect(0, 0, w, h);
      for (var cy = 0; cy < h; cy += 12) {
        bristleStroke(ctx, -10, cy, w + 10, cy, { color: '#0f1e1c', width: 16, alpha: 0.55, bristles: 8, rng: rng });
      }
      bristleStroke(ctx, 0, 22, w * 0.52, h * 0.34, { color: '#1e3834', width: 4, alpha: 0.72, rng: rng });
      bristleStroke(ctx, 0, h - 8, w * 0.52, h * 0.72, { color: '#1e3834', width: 4, alpha: 0.72, rng: rng });
      bristleStroke(ctx, w * 0.58, 22, w * 0.58, h * 0.84, { color: '#2b4f49', width: 6, alpha: 0.78, rng: rng });
      bristleStroke(ctx, w * 0.78, 10, w * 0.78, h * 0.88, { color: '#2b4f49', width: 6, alpha: 0.78, rng: rng });
      inkWash(ctx, w * 0.67, h * 0.5, 56, 86, '#c88c42', 0.28, 0, rng);

      var sx = w * 0.62, sy = h * 0.54;
      inkWash(ctx, sx, sy - 38, 15, 19, '#040706', 0.94, 0, rng);
      brushCurve(ctx, [[sx - 22, sy + 58], [sx - 20, sy - 12], [sx + 18, sy - 12], [sx + 24, sy + 58]], {
        color: '#1b302a', width: 22, alpha: 0.92, strands: 8, rng: rng,
      });
      knifeEdge(ctx, sx + 14, sy - 42, sx + 20, sy + 50, '#49c5b6', 2, 0.58, rng);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      for (var sl = 0; sl < h; sl += 4) ctx.fillRect(0, sl, w, 1.5);
      ctx.fillStyle = '#49c5b6';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText('● REC  CAM-02 · HÀNH LANG TẦNG 2', 18, 26);
      ctx.fillText('13/04  14:04:12 → 14:16:20  (12P 08S)', 18, h - 16);
      waxCircle(ctx, sx, sy, 46, 66, '#d43b32', rng);
      filmGrain(ctx, w, h, rng);
      return;
    }

    if (kind === 'alley') {
      // Camera đầu ngõ đêm mưa (CAM-04 · 21:46 · Xe Quốc Anh đậu tắt đèn)
      ctx.fillStyle = '#050a0d';
      ctx.fillRect(0, 0, w, h);
      for (var ay = 0; ay < h; ay += 14) {
        bristleStroke(ctx, -10, ay, w + 10, ay + (rng() - 0.5) * 6, {
          color: ay < h * 0.5 ? '#0c191f' : '#081217', width: 18, alpha: 0.6, bristles: 9, rng: rng,
        });
      }
      // Hai dãy tường hẻm hút sâu vào giữa + vệt đèn đường vàng phản trên mặt đường ướt
      bristleStroke(ctx, 0, 0, w * 0.42, h * 0.44, { color: '#182b33', width: 8, alpha: 0.78, rng: rng });
      bristleStroke(ctx, w, 0, w * 0.58, h * 0.44, { color: '#182b33', width: 8, alpha: 0.78, rng: rng });
      inkWash(ctx, w * 0.5, h * 0.22, 26, 26, '#e5a753', 0.42, 0, rng);
      inkWash(ctx, w * 0.5, h * 0.76, 60, 42, '#c78a3c', 0.22, 0, rng);

      // Bóng xe sedan bạc đậu tắt đèn cách cổng 30m
      var cxCar = w * 0.5, cyCar = h * 0.52;
      bristleStroke(ctx, cxCar - 36, cyCar + 6, cxCar + 36, cyCar + 6, { color: '#26343c', width: 22, alpha: 0.92, bristles: 10, rng: rng });
      bristleStroke(ctx, cxCar - 24, cyCar - 8, cxCar + 24, cyCar - 8, { color: '#141e24', width: 12, alpha: 0.95, bristles: 8, rng: rng });
      knifeEdge(ctx, cxCar - 32, cyCar - 2, cxCar + 32, cyCar - 2, '#6ca7b3', 2, 0.55, rng);
      waxCircle(ctx, cxCar, cyCar, 54, 30, '#d43b32', rng);

      // Mưa rơi chéo
      ctx.strokeStyle = 'rgba(130, 212, 206, 0.26)';
      ctx.lineWidth = 1;
      for (var rd = 0; rd < 55; rd++) {
        var rx = rng() * w, ry = rng() * h;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 18);
        ctx.stroke();
      }
      ctx.fillStyle = '#49c5b6';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText('● REC  CAM-04 · ĐẦU NGÕ TÂN AN HÒA', 18, 26);
      ctx.fillText('13/04  21:46:09  //  BIỂN SỐ 51G-448.12 (TẮT ĐÈN)', 18, h - 16);
      filmGrain(ctx, w, h, rng);
      return;
    }

    // kind === 'will' — Hồ sơ mật tối trên mặt bàn gỗ mun + con dấu sáp đỏ
    for (var wy = 0; wy < h; wy += 18) {
      bristleStroke(ctx, 0, wy, w, wy + (rng() - 0.5) * 5, {
        color: '#121011', width: 24, alpha: 0.6, bristles: 8, rng: rng,
      });
    }
    inkWash(ctx, w * 0.45, h * 0.42, 220, 110, '#2a221c', 0.55, 0, rng);
    ctx.strokeStyle = 'rgba(243,241,236,0.16)';
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.fillStyle = '#f0ebe0';
    ctx.font = '600 14px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('DỰ THẢO DI CHÚC · CÔNG CHỨNG 09:00 NGÀY 14/04', 40, 56);
    waxPencil(ctx, 40, 64, 415, 64, '#d43b32', 2, 0.82, rng);

    var lines = [
      'Điều 1 [THAY ĐỔI]: Thu hồi quyền điều hành Đại lý Phúc Thịnh.',
      'Sao kê: 09 khoản chuyển 1,8 tỷ sang Công ty TNHH Gia Hưng.',
      'Điều 2: Chia 40% cổ phần cho Hồ Thị Mai.',
      'Email luật sư mở trộm: 14:10 ngày 02/04 (IP Văn phòng).',
    ];
    ctx.font = '500 11.5px "JetBrains Mono", monospace';
    for (var li = 0; li < lines.length; li++) {
      ctx.fillStyle = li === 1 ? '#eb6c63' : (li === 3 ? '#49c5b6' : '#c7c2b8');
      ctx.fillText(lines[li], 40, 98 + li * 28);
    }
    // Con dấu sáp đỏ
    var sealX = w - 82, sealY = h - 64;
    inkWash(ctx, sealX, sealY, 34, 34, '#8f1b16', 0.94, 0.2, rng);
    inkWash(ctx, sealX - 2, sealY - 2, 24, 24, '#d43b32', 0.8, -0.2, rng);
    waxCircle(ctx, sealX, sealY, 22, 22, '#f5c6bc', rng);
    ctx.fillStyle = '#fff3ea';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText('HS-01', sealX - 18, sealY + 4);
    filmGrain(ctx, w, h, rng);
  }

  /* ------------------------------------------------------------------------
     3. 4 CHÂN DUNG CHIAROSCURO THE WITNESSES (220×270 · NỀN #050506)
     ------------------------------------------------------------------------ */
  function paintPortrait(canvas, suspectId) {
    if (!canvas || !canvas.getContext) return;
    canvas.width = 220;
    canvas.height = 270;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;

    var palettes = {
      lan: {
        seed: 811, wash: '#1f2b22', rim: '#d9a45b', coat: '#1e3024',
        skin: '#c9a282', hair: '#151414', accent: '#687a6a', style: 'bun',
      },
      quoc_anh: {
        seed: 822, wash: '#14242b', rim: '#49c5b6', coat: '#14181e',
        skin: '#c49b7c', hair: '#0d0e10', accent: '#d9d6ce', style: 'short',
      },
      hanh: {
        seed: 833, wash: '#2d1115', rim: '#e0584c', coat: '#170f11',
        skin: '#d3ae91', hair: '#0f0c0d', accent: '#d43b32', style: 'bob',
      },
      mai: {
        seed: 844, wash: '#2b1b16', rim: '#e2a85f', coat: '#4a1d1f',
        skin: '#d4ae90', hair: '#14100f', accent: '#d99b4a', style: 'long',
      },
    };
    var p = palettes[suspectId] || palettes.lan;
    var rng = mulberry32(p.seed);

    ctx.fillStyle = '#050506';
    ctx.fillRect(0, 0, w, h);
    for (var y = 0; y < h; y += 18) {
      bristleStroke(ctx, -10, y, w + 10, y + (rng() - 0.5) * 8, {
        color: p.wash, width: 24, alpha: 0.28, bristles: 9, rng: rng,
      });
    }
    inkWash(ctx, w * 0.68, h * 0.34, 68, 86, p.rim, 0.24, -0.2, rng);

    var cx = w * 0.5;
    var headY = h * 0.38;

    for (var sh = 0; sh < 12; sh++) {
      var sy = h * 0.66 + sh * 10;
      bristleStroke(ctx, cx - 86, sy + 10, cx + 86, sy - 4, {
        color: p.coat, width: 20, alpha: 0.94, bristles: 10, rng: rng,
      });
    }
    if (suspectId === 'quoc_anh') {
      bristleStroke(ctx, cx - 22, h * 0.66, cx, h * 0.84, { color: p.accent, width: 13, alpha: 0.9, rng: rng });
      bristleStroke(ctx, cx + 22, h * 0.66, cx, h * 0.84, { color: p.accent, width: 13, alpha: 0.9, rng: rng });
    } else if (suspectId === 'hanh') {
      knifeEdge(ctx, cx - 26, h * 0.68, cx - 6, h * 0.92, p.accent, 3.2, 0.72, rng);
      knifeEdge(ctx, cx + 26, h * 0.68, cx + 6, h * 0.92, p.accent, 3.2, 0.72, rng);
    }

    bristleStroke(ctx, cx, headY + 26, cx, h * 0.7, { color: '#6b4d39', width: 26, alpha: 0.92, bristles: 8, rng: rng });
    inkWash(ctx, cx, headY, 33, 42, p.skin, 0.95, 0, rng);
    inkWash(ctx, cx - 16, headY + 4, 24, 40, '#090707', 0.74, 0.08, rng);
    knifeEdge(ctx, cx + 18, headY - 22, cx + 22, headY + 22, p.rim, 3.8, 0.74, rng);
    knifeEdge(ctx, cx + 3, headY - 8, cx + 4, headY + 12, '#ecd2b0', 2.2, 0.56, rng);

    brushCurve(ctx, [[cx - 17, headY - 8], [cx - 6, headY - 10]], { color: '#0d0908', width: 3, alpha: 0.88, strands: 3, rng: rng });
    brushCurve(ctx, [[cx + 5, headY - 10], [cx + 17, headY - 8]], { color: '#0d0908', width: 3, alpha: 0.88, strands: 3, rng: rng });
    bristleStroke(ctx, cx - 14, headY - 1, cx - 7, headY - 1, { color: '#0a0807', width: 3.2, alpha: 0.85, bristles: 4, rng: rng });
    bristleStroke(ctx, cx + 7, headY - 1, cx + 14, headY - 1, { color: '#0a0807', width: 3.2, alpha: 0.85, bristles: 4, rng: rng });
    brushCurve(ctx, [[cx - 9, headY + 22], [cx, headY + 21], [cx + 9, headY + 22]], {
      color: suspectId === 'hanh' ? '#8f2928' : '#533529', width: 2.6, alpha: 0.8, strands: 3, rng: rng,
    });

    if (p.style === 'bun') {
      inkWash(ctx, cx, headY - 38, 16, 14, p.hair, 0.95, 0, rng);
      brushCurve(ctx, [[cx - 34, headY + 6], [cx - 32, headY - 32], [cx, headY - 40], [cx + 32, headY - 32], [cx + 34, headY + 6]], {
        color: p.hair, width: 16, alpha: 0.94, strands: 7, rng: rng,
      });
      knifeEdge(ctx, cx - 18, headY - 28, cx + 12, headY - 34, '#8b8880', 1.8, 0.52, rng);
    } else if (p.style === 'short') {
      brushCurve(ctx, [[cx - 34, headY - 6], [cx - 30, headY - 38], [cx + 6, headY - 44], [cx + 34, headY - 26], [cx + 32, headY - 4]], {
        color: p.hair, width: 18, alpha: 0.96, strands: 8, rng: rng,
      });
    } else if (p.style === 'bob') {
      brushCurve(ctx, [[cx - 42, headY + 38], [cx - 38, headY - 28], [cx, headY - 42], [cx + 38, headY - 28], [cx + 42, headY + 38]], {
        color: p.hair, width: 20, alpha: 0.96, strands: 8, rng: rng,
      });
      knifeEdge(ctx, cx + 32, headY - 22, cx + 38, headY + 28, p.rim, 2.4, 0.65, rng);
    } else {
      brushCurve(ctx, [[cx - 44, headY + 68], [cx - 38, headY - 24], [cx, headY - 42], [cx + 38, headY - 24], [cx + 44, headY + 68]], {
        color: p.hair, width: 20, alpha: 0.94, strands: 8, rng: rng,
      });
    }

    // Dải đen mờ dần phía đáy chân dung để ghép chữ editorial mượt mà
    var fade = ctx.createLinearGradient(0, h * 0.7, 0, h);
    fade.addColorStop(0, 'rgba(5,5,6,0)');
    fade.addColorStop(1, 'rgba(5,5,6,0.92)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, h * 0.7, w, h * 0.3);

    filmGrain(ctx, w, h, rng);
  }

  /* ------------------------------------------------------------------------
     4. BIỂU TƯỢNG CON DẤU TỐI GIẢN AWWWARDS (CANVAS2D — KHÔNG SVG)
     ------------------------------------------------------------------------ */
  function paintBrandSeal(canvas) {
    if (!canvas || !canvas.getContext) return;
    canvas.width = 72;
    canvas.height = 72;
    var ctx = canvas.getContext('2d');
    var rng = mulberry32(4142);
    ctx.clearRect(0, 0, 72, 72);
    inkWash(ctx, 36, 36, 28, 28, '#16191e', 0.96, 0, rng);
    waxCircle(ctx, 36, 36, 26, 26, '#d43b32', rng);
    waxCircle(ctx, 36, 36, 18, 18, '#49c5b6', rng);
    ctx.fillStyle = '#f3f1ec';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('01', 36, 37);
  }

  /* ------------------------------------------------------------------------
     5. BẢNG DÂY ĐỎ OBSIDIAN (DARK ARCHITECTURAL BOARD + CHỈ ĐỎ VẼ CỌ)
     ------------------------------------------------------------------------ */
  function paintCorkboard(canvas, pins, links, selectedId, hoverPt) {
    if (!canvas || !canvas.getContext) return;
    var w = canvas.width || 960;
    var h = canvas.height || 460;
    var ctx = canvas.getContext('2d');
    var rng = mulberry32(5519);

    ctx.fillStyle = '#07080a';
    ctx.fillRect(0, 0, w, h);
    for (var y = 0; y < h; y += 26) {
      bristleStroke(ctx, -16, y, w + 16, y + (rng() - 0.5) * 6, {
        color: '#0e1115', width: 28, alpha: 0.48, bristles: 10, rng: rng,
      });
    }
    // Lưới tọa độ pháp y mờ chuẩn Awwwards Missing
    ctx.strokeStyle = 'rgba(73, 197, 182, 0.06)';
    ctx.lineWidth = 1;
    for (var gx = 40; gx < w; gx += 48) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (var gy = 40; gy < h; gy += 48) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }
    inkWash(ctx, w * 0.5, h * 0.45, w * 0.42, h * 0.42, '#172729', 0.28, 0, rng);
    filmGrain(ctx, w, h, rng);

    var pos = {};
    for (var i = 0; i < pins.length; i++) {
      pos[pins[i].id] = { x: (pins[i].x / 100) * w, y: (pins[i].y / 100) * h };
    }

    for (var k = 0; k < links.length; k++) {
      var pair = links[k].pair || [];
      var a = pos[pair[0]], b = pos[pair[1]];
      if (!a || !b) continue;
      var mx = (a.x + b.x) * 0.5;
      var my = (a.y + b.y) * 0.5 + 20;

      // Hào quang đỏ dịu dưới sợi dây
      brushCurve(ctx, [[a.x, a.y], [mx, my], [b.x, b.y]], {
        color: '#d43b32', width: 10, alpha: 0.22, strands: 3, rng: rng,
      });
      brushCurve(ctx, [[a.x, a.y], [mx, my], [b.x, b.y]], {
        color: '#e5473d', width: 3.6, alpha: 0.94, strands: 5, rng: rng,
      });
      knifeEdge(ctx, a.x, a.y, mx, my, '#ff9a8f', 1.1, 0.48, rng);
    }

    if (selectedId && pos[selectedId]) {
      var sp = pos[selectedId];
      waxCircle(ctx, sp.x, sp.y, 26, 26, '#49c5b6', rng);
      if (hoverPt && typeof hoverPt.x === 'number' && typeof hoverPt.y === 'number') {
        var dist = Math.hypot(hoverPt.x - sp.x, hoverPt.y - sp.y);
        var sag = Math.min(44, Math.max(12, dist * 0.14));
        var cx = (sp.x + hoverPt.x) * 0.5;
        var cy = (sp.y + hoverPt.y) * 0.5 + sag;
        ctx.save();
        ctx.strokeStyle = 'rgba(212, 59, 50, 0.32)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.quadraticCurveTo(cx, cy, hoverPt.x, hoverPt.y);
        ctx.stroke();

        ctx.strokeStyle = '#ff6a5e';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.quadraticCurveTo(cx, cy, hoverPt.x, hoverPt.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#49c5b6';
        ctx.beginPath();
        ctx.arc(hoverPt.x, hoverPt.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    for (var j = 0; j < pins.length; j++) {
      var pt = pos[pins[j].id];
      ctx.save();
      ctx.fillStyle = pins[j].id === selectedId ? '#49c5b6' : '#d43b32';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(pt.x - 1.5, pt.y - 1.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     6. VÂN CỌ DARK-MODE PHỦ KHẮP GIAO DIỆN
     ------------------------------------------------------------------------ */
  function makeDataUrl(w, h, drawFn) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    drawFn(c.getContext('2d'), w, h);
    return 'url("' + c.toDataURL('image/png') + '")';
  }

  function installBrushTextures() {
    if (typeof document === 'undefined') return;
    var root = document.documentElement.style;

    root.setProperty('--tex-void', makeDataUrl(240, 240, function (ctx, w, h) {
      var rng = mulberry32(9101);
      ctx.fillStyle = '#050506';
      ctx.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 22) {
        bristleStroke(ctx, -10, y, w + 10, y + (rng() - 0.5) * 5, {
          color: '#0c0d10', width: 24, alpha: 0.45, bristles: 9, rng: rng,
        });
      }
      filmGrain(ctx, w, h, rng);
    }));

    root.setProperty('--tex-panel', makeDataUrl(220, 180, function (ctx, w, h) {
      var rng = mulberry32(9102);
      ctx.fillStyle = '#0b0c0f';
      ctx.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 22) {
        bristleStroke(ctx, -8, y, w + 8, y + (rng() - 0.5) * 4, {
          color: '#12151a', width: 22, alpha: 0.4, bristles: 8, rng: rng,
        });
      }
      filmGrain(ctx, w, h, rng);
    }));

    root.setProperty('--tex-btn-red', makeDataUrl(220, 64, function (ctx, w, h) {
      var rng = mulberry32(9103);
      ctx.fillStyle = '#a82721';
      ctx.fillRect(0, 0, w, h);
      for (var y = 6; y < h; y += 14) {
        bristleStroke(ctx, -6, y, w + 6, y + (rng() - 0.5) * 4, {
          color: y < h * 0.5 ? '#cc362d' : '#8a1e19', width: 20, alpha: 0.7, bristles: 11, rng: rng,
        });
      }
      knifeEdge(ctx, 4, 2, w - 4, 2, '#f08377', 1.6, 0.35, rng);
    }));

    root.setProperty('--tex-btn-dark', makeDataUrl(220, 64, function (ctx, w, h) {
      var rng = mulberry32(9104);
      ctx.fillStyle = '#111318';
      ctx.fillRect(0, 0, w, h);
      for (var y = 8; y < h; y += 16) {
        bristleStroke(ctx, -6, y, w + 6, y + (rng() - 0.5) * 4, {
          color: '#1a1e25', width: 20, alpha: 0.6, bristles: 9, rng: rng,
        });
      }
      knifeEdge(ctx, 4, 2, w - 4, 2, '#49c5b6', 1.2, 0.3, rng);
    }));

    root.setProperty('--tex-divider', makeDataUrl(360, 10, function (ctx, w, h) {
      var rng = mulberry32(9105);
      ctx.clearRect(0, 0, w, h);
      bristleStroke(ctx, 0, 5, w, 5, { color: '#272c34', width: 2.4, alpha: 0.65, bristles: 5, rng: rng });
      waxPencil(ctx, 0, 5, w * 0.24, 5, '#49c5b6', 1.8, 0.72, rng);
    }));
  }

  /* ------------------------------------------------------------------------
     7. LỚP PHỦ CANVAS2D TRÊN ẢNH BÌA HERO (MƯA ĐỘNG + ĐÈN NGỦ + ĐÈN PIN)
     ------------------------------------------------------------------------ */
  function startHeroOverlay(canvas) {
    if (!canvas || !canvas.getContext) return;
    canvas.width = 1280;
    canvas.height = 720;
    var ctx = canvas.getContext('2d');

    var rng = mulberry32(9915);
    var drops = [];
    for (var i = 0; i < 64; i++) {
      drops.push({
        x: canvas.width * (0.52 + rng() * 0.34),
        y: canvas.height * (0.04 + rng() * 0.68),
        len: 14 + rng() * 28,
        vy: 1.8 + rng() * 2.8,
        a: 0.14 + rng() * 0.28,
      });
    }
    var motes = [];
    for (var m = 0; m < 28; m++) {
      motes.push({
        x: canvas.width * (0.35 + rng() * 0.6),
        y: canvas.height * (0.15 + rng() * 0.72),
        r: 0.9 + rng() * 1.9,
        vx: (rng() - 0.5) * 0.25,
        vy: -0.12 - rng() * 0.22,
        a: 0.15 + rng() * 0.35,
      });
    }

    var pointer = { x: 0.65, y: 0.48, active: false };
    var parent = canvas.parentElement;
    if (parent && parent.addEventListener) {
      parent.addEventListener('pointermove', function (ev) {
        var r = canvas.getBoundingClientRect();
        if (!r.width || !r.height) return;
        pointer.x = (ev.clientX - r.left) / r.width;
        pointer.y = (ev.clientY - r.top) / r.height;
        pointer.active = true;
      });
      parent.addEventListener('pointerleave', function () { pointer.active = false; });
    }

    var reduced = typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof requestAnimationFrame !== 'function') return;

    var visible = true;
    var t = 0;
    if (typeof IntersectionObserver !== 'undefined') {
      var obs = new IntersectionObserver(function (entries) {
        visible = entries[0] && entries[0].isIntersecting;
      });
      obs.observe(canvas);
    }

    var rafId = 0;
    function tick() {
      rafId = requestAnimationFrame(tick);
      if (!visible) return;
      t += 0.028;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Nhịp thở ánh đèn ngủ tungsten bên khung cửa sổ
      var glow = 0.08 + Math.sin(t * 1.3) * 0.035 + Math.sin(t * 3.8) * 0.015;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      var lampG = ctx.createRadialGradient(
        canvas.width * 0.72, canvas.height * 0.54, 10,
        canvas.width * 0.72, canvas.height * 0.54, canvas.width * 0.22
      );
      lampG.addColorStop(0, 'rgba(242, 178, 88,' + glow.toFixed(3) + ')');
      lampG.addColorStop(1, 'rgba(242, 178, 88, 0)');
      ctx.fillStyle = lampG;
      ctx.beginPath();
      ctx.arc(canvas.width * 0.72, canvas.height * 0.54, canvas.width * 0.22, 0, Math.PI * 2);
      ctx.fill();

      // Luồng đèn pin pháp y teal bám con trỏ
      if (pointer.active) {
        var gx = pointer.x * canvas.width;
        var gy = pointer.y * canvas.height;
        var fl = ctx.createRadialGradient(gx, gy, 8, gx, gy, 200);
        fl.addColorStop(0, 'rgba(73, 197, 182, 0.16)');
        fl.addColorStop(1, 'rgba(73, 197, 182, 0)');
        ctx.fillStyle = fl;
        ctx.beginPath();
        ctx.arc(gx, gy, 200, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Hạt bụi li ti lơ lửng trong luồng đèn
      ctx.save();
      for (var m = 0; m < motes.length; m++) {
        var mt = motes[m];
        mt.x += mt.vx + Math.sin(t + m) * 0.08;
        mt.y += mt.vy;
        if (mt.y < canvas.height * 0.1) { mt.y = canvas.height * 0.85; }
        ctx.fillStyle = 'rgba(248, 226, 186,' + (mt.a * (0.6 + 0.4 * Math.sin(t * 1.6 + m))).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mt.x, mt.y, mt.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mưa rơi chéo ngoài ô cửa kính
      ctx.strokeStyle = 'rgba(155, 224, 218, 0.34)';
      ctx.lineWidth = 1.15;
      for (var i = 0; i < drops.length; i++) {
        var d = drops[i];
        d.y += d.vy;
        d.x -= d.vy * 0.14;
        if (d.y > canvas.height * 0.7) {
          d.y = canvas.height * 0.05;
          d.x = canvas.width * (0.54 + ((i * 29) % 100) / 310);
        }
        ctx.globalAlpha = d.a;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.14, d.y + d.len);
        ctx.stroke();
      }
      ctx.restore();
    }
    rafId = requestAnimationFrame(tick);
    return function stop() { cancelAnimationFrame(rafId); };
  }

  /* ------------------------------------------------------------------------
     8. SÓNG ÂM HỘP THƯ THOẠI SIMULACRA (CANVAS2D AUDIO WAVEFORM)
     ------------------------------------------------------------------------ */
  function drawWaveform(canvas, progress, playing) {
    if (!canvas || !canvas.getContext) return;
    var w = canvas.width || 340;
    var h = canvas.height || 54;
    var ctx = canvas.getContext('2d');
    var rng = mulberry32(1820);

    ctx.fillStyle = '#04080a';
    ctx.fillRect(0, 0, w, h);

    var bars = 46;
    var gap = w / bars;
    var t = Date.now() * 0.008;
    for (var i = 0; i < bars; i++) {
      var frac = i / bars;
      var baseH = 0.18 + rng() * 0.72;
      var pulse = playing ? (0.72 + 0.32 * Math.sin(t + i * 0.55)) : 1;
      var bh = Math.max(4, baseH * pulse * (h - 14));
      var x = i * gap + 2;
      var y = (h - bh) * 0.5;
      ctx.fillStyle = frac <= progress ? '#49c5b6' : 'rgba(135, 165, 173, 0.28)';
      ctx.fillRect(x, y, Math.max(2, gap - 3), bh);
    }
    // Kim phát màu đỏ
    var px = Math.max(1, Math.min(w - 2, progress * w));
    ctx.fillStyle = '#d43b32';
    ctx.fillRect(px, 2, 2, h - 4);
  }

  /* ------------------------------------------------------------------------
     9. THẺ CHỨNG NHẬN PHÁ ÁN (XUẤT PNG 1200×630 BẰNG CANVAS2D)
     ------------------------------------------------------------------------ */
  function renderVictoryCard(canvas, rank, stats) {
    if (!canvas || !canvas.getContext) return;
    canvas.width = 1200;
    canvas.height = 630;
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    var rng = mulberry32(20260414);

    ctx.fillStyle = '#050506';
    ctx.fillRect(0, 0, w, h);
    for (var y = 0; y < h; y += 22) {
      bristleStroke(ctx, -12, y, w + 12, y + (rng() - 0.5) * 6, {
        color: '#0d1015', width: 28, alpha: 0.52, bristles: 11, rng: rng,
      });
    }
    inkWash(ctx, w * 0.82, h * 0.25, 260, 220, '#49c5b6', 0.16, 0, rng);
    inkWash(ctx, w * 0.18, h * 0.78, 240, 200, '#d43b32', 0.15, 0, rng);

    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, w - 72, h - 72);

    ctx.fillStyle = '#49c5b6';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('HỒ SƠ SỐ 01 // ĐÊM GIỖ THỨ 7 · ĐÃ GIẢI OAN SAU 7 NĂM', 76, 108);

    ctx.fillStyle = '#f5f2eb';
    ctx.font = '600 62px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Mâm Cơm Cho Người Chưa Đi', 76, 194);

    waxPencil(ctx, 76, 218, 720, 218, '#d43b32', 3, 0.85, rng);

    ctx.fillStyle = '#cfd4da';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Người đổi thuốc & đặt loa: Trương Thị Lan (bị khống chế vì bé Nhi)', 76, 282);
    ctx.fillText('Chủ mưu & bí mật tầng hầm: Nguyễn Thị Hạnh (Giám đốc Gia Hưng)', 76, 322);
    ctx.fillText('Hạng điều tra viên: HẠNG ' + rank + '  ·  ' + stats, 76, 378);
    ctx.fillStyle = '#9dd8d1';
    ctx.font = 'italic 21px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('“Ông nội ơi đừng khóc, An ngủ ngoan rồi.” — Quỹ Nhi Đồng Thiên An · 14/04', 76, 438);

    ctx.fillStyle = '#8f969e';
    ctx.font = '500 16px "JetBrains Mono", monospace';
    ctx.fillText('TIN HỌC LỚP 10–11 · PYTHON AST WORKER · GEMINI AI · CANVAS2D', 76, 548);

    // Con dấu sáp đỏ lớn ở góc phải
    var sx = w - 210, sy = h - 190;
    inkWash(ctx, sx, sy, 92, 92, '#7d1712', 0.96, 0.15, rng);
    inkWash(ctx, sx - 4, sy - 4, 72, 72, '#d43b32', 0.85, -0.2, rng);
    waxCircle(ctx, sx, sy, 68, 68, '#f5c7bc', rng);
    ctx.fillStyle = '#fff5ec';
    ctx.textAlign = 'center';
    ctx.font = '700 44px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('HẠNG ' + rank, sx, sy + 6);
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText('CASE CLOSED', sx, sy + 36);
    ctx.textAlign = 'left';

    filmGrain(ctx, w, h, rng);
  }

  /* ------------------------------------------------------------------------
     10. MÁY ĐO NHỊP TIM THẨM VẤN (LIVE POLYGRAPH ECG CANVAS2D)
     ------------------------------------------------------------------------ */
  function startPolygraph(canvas, getStateFn) {
    if (!canvas || !canvas.getContext) return function () {};
    var w = canvas.width || 260;
    var h = canvas.height || 44;
    var ctx = canvas.getContext('2d');
    var samples = new Array(w);
    for (var i = 0; i < w; i++) samples[i] = 0;
    var phase = 0;
    var rafId = 0;

    function ecgSample(p, jitter) {
      // Mô phỏng sóng P-QRS-T của điện tâm đồ thật
      var val = 0;
      if (p > 0.14 && p < 0.22) val = 0.16 * Math.sin(((p - 0.14) / 0.08) * Math.PI);
      else if (p >= 0.28 && p < 0.31) val = -0.22;
      else if (p >= 0.31 && p < 0.35) val = 0.96;
      else if (p >= 0.35 && p < 0.39) val = -0.36;
      else if (p >= 0.48 && p < 0.62) val = 0.24 * Math.sin(((p - 0.48) / 0.14) * Math.PI);
      return val + (Math.random() - 0.5) * jitter;
    }

    function tick() {
      rafId = requestAnimationFrame(tick);
      var st = (typeof getStateFn === 'function' ? getStateFn() : null) || { bpm: 72, pressure: 'calm' };
      var bpm = st.bpm || 72;
      var color = st.pressure === 'cracking' ? '#e5473d' : (st.pressure === 'tense' || st.pressure === 'defensive' ? '#e2a346' : '#49c5b6');
      var jitter = st.pressure === 'cracking' ? 0.14 : 0.03;

      // Tiến pha theo nhịp BPM thật (60fps)
      var step = (bpm / 60) / 60;
      for (var s = 0; s < 2; s++) {
        phase = (phase + step * 0.5) % 1;
        samples.shift();
        samples.push(ecgSample(phase, jitter));
      }

      ctx.fillStyle = '#050709';
      ctx.fillRect(0, 0, w, h);

      // Lưới đo mờ
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.54);
      ctx.lineTo(w, h * 0.54);
      ctx.stroke();

      // Đường sóng phát sáng
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.7;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (var x = 0; x < samples.length; x++) {
        var y = h * 0.56 - samples[x] * (h * 0.44);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Đầu bút phát sáng
      var lastY = h * 0.56 - samples[samples.length - 1] * (h * 0.44);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w - 2, lastY, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(tick);
    return function stop() { cancelAnimationFrame(rafId); };
  }

  /* ------------------------------------------------------------------------
     11. ĐỒ THỊ CÂY CÚ PHÁP PYTHON AST (CANVAS2D)
     ------------------------------------------------------------------------ */
  function drawAstTree(canvas, astNodes) {
    if (!canvas || !canvas.getContext || !astNodes || !astNodes.length) return;
    var w = canvas.width || 620;
    var h = canvas.height || 170;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#06080b';
    ctx.fillRect(0, 0, w, h);

    // Lưới chấm mờ
    ctx.fillStyle = 'rgba(73, 197, 182, 0.1)';
    for (var gx = 16; gx < w; gx += 28) {
      for (var gy = 16; gy < h; gy += 28) {
        ctx.fillRect(gx, gy, 1.2, 1.2);
      }
    }

    // Nhóm nút theo độ sâu để tính tọa độ đều
    var byDepth = {};
    var maxDepth = 0;
    for (var i = 0; i < astNodes.length; i++) {
      var d = astNodes[i].depth || 0;
      if (d > maxDepth) maxDepth = d;
      if (!byDepth[d]) byDepth[d] = [];
      byDepth[d].push(astNodes[i]);
    }

    var coords = {};
    var rowStep = (h - 46) / Math.max(1, maxDepth);
    for (var depth = 0; depth <= maxDepth; depth++) {
      var list = byDepth[depth] || [];
      var colStep = w / (list.length + 1);
      for (var j = 0; j < list.length; j++) {
        coords[list[j].id] = {
          x: colStep * (j + 1),
          y: 24 + depth * rowStep,
        };
      }
    }

    // Vẽ cạnh nối cha -> con
    ctx.strokeStyle = 'rgba(73, 197, 182, 0.38)';
    ctx.lineWidth = 1.4;
    for (var k = 0; k < astNodes.length; k++) {
      var n = astNodes[k];
      if (n.parent == null || !coords[n.parent] || !coords[n.id]) continue;
      var p = coords[n.parent];
      var c = coords[n.id];
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + 11);
      ctx.bezierCurveTo(p.x, (p.y + c.y) * 0.5, c.x, (p.y + c.y) * 0.5, c.x, c.y - 11);
      ctx.stroke();
    }

    // Vẽ từng hộp nút AST
    var colorMap = {
      op: '#e5473d',
      cmp: '#49c5b6',
      sub: '#e2a346',
      call: '#9d7ff5',
      var: '#79c0ff',
      val: '#a5d6ff',
      other: '#9ca3af',
    };
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var m = 0; m < astNodes.length; m++) {
      var nd = astNodes[m];
      var pt = coords[nd.id];
      if (!pt) continue;
      var text = String(nd.label || '');
      var tw = Math.max(44, Math.min(118, text.length * 6.8 + 16));
      var bh = 22;
      var col = colorMap[nd.kind] || '#49c5b6';

      ctx.fillStyle = '#0c1016';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.rect(pt.x - tw * 0.5, pt.y - bh * 0.5, tw, bh);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f3f1ec';
      ctx.fillText(text, pt.x, pt.y + 0.5);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  /* ------------------------------------------------------------------------
     12. HÌNH ẢNH JUMPSCARE KINH DỊ THẬT (ẢNH HÀNH LANG TỐI + VHS TEARING CANVAS2D)
     ------------------------------------------------------------------------ */
  var scarePhoto = null;
  var scarePhotoReady = false;
  if (typeof Image !== 'undefined') {
    scarePhoto = new Image();
    scarePhoto.onload = function () { scarePhotoReady = true; };
    scarePhoto.src = '/img/scare_corridor.jpg';
  }

  function renderJumpscareFrame(canvas, variant, progress, caption) {
    if (!canvas || !canvas.getContext) return;
    var w = canvas.width || 960;
    var h = canvas.height || 540;
    var ctx = canvas.getContext('2d');
    var t = Math.max(0, Math.min(1, progress || 0));
    var jitterX = (Math.random() - 0.5) * 44 * (1 - t * 0.35);
    var jitterY = (Math.random() - 0.5) * 34 * (1 - t * 0.35);
    var flash = Math.random() > 0.64;

    ctx.fillStyle = flash ? '#1b0203' : '#020203';
    ctx.fillRect(0, 0, w, h);

    if (scarePhoto && scarePhotoReady && scarePhoto.naturalWidth) {
      // Phóng mạnh lao thẳng vào khuôn mặt sau khe cửa hành lang tối
      var zoom = (variant === 'subliminal' ? 1.25 : 1.38) + t * 0.92;
      var dw = w * zoom;
      var dh = h * zoom;
      // Canh tâm ngay khuôn mặt giữa khe cửa (50%, 40%)
      var dx = w * 0.5 - dw * 0.50 + jitterX;
      var dy = h * 0.5 - dh * 0.40 + jitterY;

      ctx.save();
      ctx.drawImage(scarePhoto, dx, dy, dw, dh);

      // Xé dải VHS ngang (chromatic tearing) tạo cảm giác rợn gáy kiểu Simulacra/Shutter
      var slices = variant === 'glitch' ? 10 : 6;
      for (var sl = 0; sl < slices; sl++) {
        var sy = Math.floor(Math.random() * (scarePhoto.naturalHeight * 0.85));
        var sh = Math.floor(18 + Math.random() * 58);
        var shift = (Math.random() - 0.5) * 90;
        var outY = (sy / scarePhoto.naturalHeight) * dh + dy;
        var outH = (sh / scarePhoto.naturalHeight) * dh;
        ctx.globalAlpha = 0.85;
        ctx.drawImage(scarePhoto, 0, sy, scarePhoto.naturalWidth, sh, dx + shift, outY, dw, outH);
      }
      ctx.globalAlpha = 1;

      // Lớp phủ chớp đỏ / tương phản lạnh tối viền
      ctx.fillStyle = flash
        ? (variant === 'glitch' ? 'rgba(225, 22, 22, 0.34)' : 'rgba(255, 255, 255, 0.16)')
        : 'rgba(120, 8, 8, 0.22)';
      ctx.fillRect(0, 0, w, h);

      var vig = ctx.createRadialGradient(w * 0.5, h * 0.46, w * 0.12, w * 0.5, h * 0.5, w * 0.58);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.88)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else {
      // Dự phòng thuần Canvas2D khi ảnh chưa tải xong
      ctx.save();
      ctx.translate(w * 0.5 + jitterX, h * 0.5 + jitterY);
      ctx.scale(1 + t * 0.35, 1 + t * 0.35);
      ctx.fillStyle = flash ? '#d4cec4' : '#aeb0aa';
      ctx.beginPath();
      ctx.ellipse(0, -12, 118, 152, 0, 0, Math.PI * 2);
      ctx.fill();
      [-46, 46].forEach(function (ex) {
        ctx.fillStyle = '#010102';
        ctx.beginPath();
        ctx.ellipse(ex, -34, 28, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex, -34, 4.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#020102';
      ctx.beginPath();
      ctx.ellipse(0, 56, 38, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Vết rạn kính phòng thẩm vấn cho variant 'mirror'
    if (variant === 'mirror') {
      ctx.save();
      ctx.translate(w * 0.5 + jitterX * 0.25, h * 0.46 + jitterY * 0.25);
      ctx.strokeStyle = 'rgba(245, 250, 252, 0.82)';
      ctx.lineWidth = 2.2;
      for (var c = 0; c < 13; c++) {
        var ang = (c / 13) * Math.PI * 2 + 0.18;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * 145, Math.sin(ang) * 120);
        ctx.lineTo(Math.cos(ang + 0.14) * 440, Math.sin(ang + 0.14) * 320);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Dải nhiễu tĩnh xé màn hình
    for (var b = 0; b < 18; b++) {
      var by = Math.random() * h;
      var bh = 2 + Math.random() * 11;
      ctx.fillStyle = Math.random() > 0.42 ? 'rgba(229, 45, 38, 0.36)' : 'rgba(240, 245, 245, 0.22)';
      ctx.fillRect(0, by, w, bh);
    }

    if (caption) {
      ctx.save();
      ctx.fillStyle = '#ff382e';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 16;
      ctx.font = '700 32px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(caption, w * 0.5 + jitterX * 0.35, h - 54 + jitterY * 0.25);
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     VÒNG XOAY MẬT MÃ CAESAR BẰNG ĐỒNG CỔ (TIN HỌC 10 · ord / chr / % 26)
     ------------------------------------------------------------------------ */
  function drawCipherWheel(canvas, shift, solved) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var w = canvas.width, h = canvas.height;
    var cx = w * 0.5, cy = h * 0.5;
    var R = Math.min(w, h) * 0.44;
    var k = ((Number(shift) || 0) % 26 + 26) % 26;
    var alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    ctx.clearRect(0, 0, w, h);

    // Nền đen obsidian + quầng sáng UV/đồng cổ
    var bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, R * 1.18);
    bg.addColorStop(0, solved ? 'rgba(62, 207, 178, 0.20)' : 'rgba(210, 152, 72, 0.16)');
    bg.addColorStop(1, 'rgba(6, 7, 10, 0.96)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Vòng ngoài cố định (bản mã sáp đỏ)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = '#141114';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = solved ? '#3ecfb2' : '#c9934c';
    ctx.stroke();

    // Vòng trong xoay (bản giải mã)
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = '#0c0e13';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = solved ? 'rgba(62, 207, 178, 0.75)' : 'rgba(229, 77, 66, 0.65)';
    ctx.stroke();

    // Tâm chốt đồng
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = '#181414';
    ctx.fill();
    ctx.strokeStyle = 'rgba(236, 224, 205, 0.28)';
    ctx.stroke();

    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (var i = 0; i < 26; i++) {
      var ang = (i / 26) * Math.PI * 2 - Math.PI / 2;
      var chOut = alpha[i];
      var isKey = (chOut === 'F' || chOut === 'X' || chOut === 'D');

      // Vạch chia nhỏ
      ctx.strokeStyle = isKey ? 'rgba(229, 77, 66, 0.75)' : 'rgba(236, 224, 205, 0.16)';
      ctx.lineWidth = isKey ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * (R * 0.72), cy + Math.sin(ang) * (R * 0.72));
      ctx.lineTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R);
      ctx.stroke();

      // Chữ vòng ngoài (bản mã)
      var ox = cx + Math.cos(ang) * (R * 0.86);
      var oy = cy + Math.sin(ang) * (R * 0.86);
      ctx.fillStyle = isKey ? '#ff6a5c' : '#e6dac8';
      ctx.fillText(chOut, ox, oy);

      // Chữ vòng trong (đã dịch ngược k bước)
      var decIdx = (i - k + 26) % 26;
      var ix = cx + Math.cos(ang) * (R * 0.56);
      var iy = cy + Math.sin(ang) * (R * 0.56);
      ctx.fillStyle = solved ? '#49e6c6' : (isKey ? '#f2ba68' : '#8ea4b5');
      ctx.fillText(alpha[decIdx], ix, iy);
    }

    // Nhãn trung tâm hiển thị bước dịch k
    ctx.fillStyle = solved ? '#49e6c6' : '#f2ba68';
    ctx.font = '700 22px "IBM Plex Mono", monospace';
    ctx.fillText('k = ' + (Number(shift) || 0), cx, cy - 7);
    ctx.fillStyle = 'rgba(232, 223, 210, 0.72)';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillText(solved ? 'ĐÃ GIẢI MÃ' : 'MOD 26', cx, cy + 14);
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     DAO ĐỘNG KÝ PHÁP Y BĂNG GHI ÂM 21:15 (OSCILLOSCOPE + FFT SPECTRUM)
     ------------------------------------------------------------------------ */
  function drawAudioSpectrum(canvas, freqHz, denoise, clarity, phase) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var w = canvas.width, h = canvas.height;
    var cNorm = Math.max(0, Math.min(1, (Number(clarity) || 0) / 100));
    var f = Number(freqHz) || 400;
    var ph = Number(phase) || 0;

    ctx.fillStyle = '#07090d';
    ctx.fillRect(0, 0, w, h);

    // Lưới máy đo tần số
    ctx.strokeStyle = 'rgba(72, 212, 184, 0.10)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx < w; gx += 32) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (var gy = 0; gy < h; gy += 24) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Vùng dải thông Bandpass màu xanh ngọc ứng với thanh trượt tần số (200..2000Hz)
    var bandX = ((f - 200) / 1800) * w;
    var bandW = Math.max(36, 110 * (1 - (Number(denoise) || 20) / 145));
    ctx.fillStyle = cNorm >= 0.85 ? 'rgba(62, 207, 178, 0.16)' : 'rgba(229, 77, 66, 0.14)';
    ctx.fillRect(bandX - bandW * 0.5, 0, bandW, h);
    ctx.strokeStyle = cNorm >= 0.85 ? 'rgba(62, 207, 178, 0.65)' : 'rgba(242, 186, 104, 0.55)';
    ctx.beginPath();
    ctx.moveTo(bandX, 0); ctx.lineTo(bandX, h);
    ctx.stroke();

    // Cột phổ FFT phía dưới
    var bars = 36;
    var barW = w / bars;
    for (var i = 0; i < bars; i++) {
      var barFreq = 200 + (i / bars) * 1800;
      var voicePeak = Math.exp(-Math.pow(barFreq - 820, 2) / (2 * 130 * 130));
      var noiseAmt = (1 - cNorm * 0.85) * (0.25 + 0.65 * Math.abs(Math.sin(i * 3.7 + ph * 2.1)));
      var amp = Math.min(1, voicePeak * (0.35 + cNorm * 0.65) + noiseAmt * 0.55);
      var bh = amp * (h * 0.38);
      ctx.fillStyle = Math.abs(barFreq - 820) < 120
        ? 'rgba(62, 207, 178, 0.52)'
        : 'rgba(229, 77, 66, 0.28)';
      ctx.fillRect(i * barW + 2, h - bh, barW - 4, bh);
    }

    // Sóng âm thời gian thực (từ nhiễu đỏ hỗn loạn → sóng giọng nói xanh rõ nét)
    ctx.beginPath();
    ctx.lineWidth = 2;
    ctx.strokeStyle = cNorm >= 0.85 ? '#49e6c6' : (cNorm >= 0.55 ? '#f2ba68' : '#ff5548');
    var mid = h * 0.44;
    for (var x = 0; x <= w; x += 3) {
      var t = x / w;
      var voiceWave = Math.sin(t * 28 + ph) * 16 * Math.sin(t * Math.PI) +
                      Math.sin(t * 62 - ph * 1.4) * 7 * cNorm;
      // 3 xung gõ kính đều đặn từ loa Bluetooth khi độ rõ cao
      var knockPulse = (Math.abs(t - 0.25) < 0.025 || Math.abs(t - 0.5) < 0.025 || Math.abs(t - 0.75) < 0.025)
        ? Math.sin(t * 240) * 24 * cNorm
        : 0;
      var staticJitter = (Math.sin(x * 1.9 + ph * 7.3) + Math.cos(x * 0.7 - ph * 4.1)) * 15 * (1 - cNorm * 0.9);
      var y = mid + voiceWave + knockPulse + staticJitter;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Nhãn HUD góc
    ctx.fillStyle = 'rgba(236, 228, 214, 0.82)';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('BANDPASS: ' + Math.round(f) + ' Hz  |  DENOISE: ' + Math.round(denoise) + '%', 8, 15);
    ctx.textAlign = 'right';
    ctx.fillStyle = cNorm >= 0.85 ? '#49e6c6' : '#f2ba68';
    ctx.fillText('CLARITY: ' + Math.round(clarity) + '%', w - 8, 15);
  }

  /* ------------------------------------------------------------------------
     CẢNH HẦM KHO TẦNG TRỆT (CHÙM ĐÈN PIN CẮT BÓNG TỐI — CL1, CL2, CL3)
     ------------------------------------------------------------------------ */
  function renderCellarFlashlight(canvas, mx, my, foundIds, pulse) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var w = canvas.width, h = canvas.height;
    var fx = (mx == null ? w * 0.5 : mx);
    var fy = (my == null ? h * 0.52 : my);
    var found = foundIds || [];
    var t = Number(pulse) || 0;

    // 1. Nền tường hầm gạch ẩm mốc + sàn xi măng ngập nước
    var wallGrad = ctx.createLinearGradient(0, 0, 0, h);
    wallGrad.addColorStop(0, '#17191f');
    wallGrad.addColorStop(0.68, '#231f1d');
    wallGrad.addColorStop(1, '#12151a');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h);

    // Mạch gạch tường hầm cũ
    ctx.strokeStyle = 'rgba(10, 8, 8, 0.55)';
    ctx.lineWidth = 1.5;
    for (var row = 0; row < 10; row++) {
      var ry = row * 34;
      ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(w, ry); ctx.stroke();
      var off = (row % 2) * 38;
      for (var col = off; col < w; col += 76) {
        ctx.beginPath(); ctx.moveTo(col, ry); ctx.lineTo(col, ry + 34); ctx.stroke();
      }
    }

    // Sàn hầm ướt phản chiếu mờ
    ctx.fillStyle = '#14191e';
    ctx.fillRect(0, h * 0.76, w, h * 0.24);
    ctx.strokeStyle = 'rgba(110, 150, 165, 0.16)';
    ctx.beginPath(); ctx.moveTo(0, h * 0.76); ctx.lineTo(w, h * 0.76); ctx.stroke();

    // 2. Cánh cửa gỗ hầm kho (trái: 22%, 62% -> CL1: 7 vết cào nhỏ sát ổ khóa)
    ctx.fillStyle = '#2b2019';
    ctx.fillRect(w * 0.08, h * 0.14, w * 0.26, h * 0.63);
    ctx.strokeStyle = '#120d0a';
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.08, h * 0.14, w * 0.26, h * 0.63);
    // Ổ khóa đồng gỉ
    ctx.fillStyle = '#73593a';
    ctx.fillRect(w * 0.27, h * 0.50, 26, 14);
    // 7 vết cào móng tay nhỏ cỡ trẻ 9 tuổi
    ctx.strokeStyle = '#d9b89c';
    ctx.lineWidth = 1.4;
    for (var sc = 0; sc < 7; sc++) {
      var sx = w * 0.19 + sc * 6;
      var sy = h * 0.56 + (sc % 2) * 5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 4, sy + 26 + (sc % 3) * 5);
      ctx.stroke();
    }

    // 3. Kệ gỗ ẩm & hộp bút sáp đỏ đã mòn (giữa: 54%, 68% -> CL2)
    ctx.fillStyle = '#33251c';
    ctx.fillRect(w * 0.42, h * 0.59, w * 0.24, 14);
    ctx.fillRect(w * 0.44, h * 0.60, 10, h * 0.17);
    ctx.fillRect(w * 0.62, h * 0.60, 10, h * 0.17);
    // Hộp sáp đỏ
    ctx.fillStyle = '#a82722';
    ctx.fillRect(w * 0.50, h * 0.64, 52, 22);
    ctx.strokeStyle = '#f2c179';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(w * 0.50, h * 0.64, 52, 22);
    // Bút sáp đỏ lăn bên cạnh
    ctx.fillStyle = '#e53e36';
    ctx.fillRect(w * 0.57, h * 0.72, 26, 7);

    // 4. Bức tường giả nứt gạch & mẩu giấy học sinh gấp tư (phải: 81%, 52% -> CL3)
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(w * 0.76, h * 0.22);
    ctx.lineTo(w * 0.79, h * 0.44);
    ctx.lineTo(w * 0.83, h * 0.56);
    ctx.lineTo(w * 0.80, h * 0.72);
    ctx.stroke();
    // Mẩu giấy ố vàng nhét trong khe tường
    ctx.save();
    ctx.translate(w * 0.81, h * 0.52);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#e7d7b4';
    ctx.fillRect(-18, -13, 36, 26);
    ctx.strokeStyle = '#8b6f47';
    ctx.lineWidth = 1;
    ctx.strokeRect(-18, -13, 36, 26);
    ctx.strokeStyle = '#8e2420';
    ctx.beginPath(); ctx.moveTo(-11, -3); ctx.lineTo(11, -3); ctx.moveTo(-11, 4); ctx.lineTo(7, 4); ctx.stroke();
    ctx.restore();

    // Hạt bụi bay lơ lửng trong tia sáng
    ctx.fillStyle = 'rgba(248, 232, 198, 0.25)';
    for (var d = 0; d < 22; d++) {
      var dx = (d * 97 + Math.sin(t * 0.6 + d) * 18) % w;
      var dy = (d * 53 + Math.cos(t * 0.4 + d) * 14) % h;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Lớp bóng tối hầm kho đặc quánh, chỉ khoét sáng trong chùm đèn pin
    var flicker = 1 + Math.sin(t * 9.3) * 0.018;
    var beamR = Math.min(w, h) * 0.34 * flicker;
    var darkGrad = ctx.createRadialGradient(fx, fy, beamR * 0.14, fx, fy, beamR * 1.15);
    darkGrad.addColorStop(0, 'rgba(255, 240, 200, 0.05)');
    darkGrad.addColorStop(0.58, 'rgba(5, 6, 9, 0.72)');
    darkGrad.addColorStop(1, 'rgba(2, 3, 5, 0.975)');
    ctx.fillStyle = darkGrad;
    ctx.fillRect(0, 0, w, h);

    // Điểm sáng nhẹ quanh các vật chứng ĐÃ TÌM THẤY
    var spots = [
      { id: 'CL1', x: w * 0.22, y: h * 0.62, code: 'HẦM-01' },
      { id: 'CL2', x: w * 0.54, y: h * 0.68, code: 'HẦM-02' },
      { id: 'CL3', x: w * 0.81, y: h * 0.52, code: 'HẦM-03' },
    ];
    spots.forEach(function (sp) {
      var isFound = found.indexOf(sp.id) !== -1;
      var dist = Math.hypot(sp.x - fx, sp.y - fy);
      if (isFound || dist < beamR * 0.85) {
        ctx.save();
        ctx.strokeStyle = isFound ? '#49e6c6' : 'rgba(242, 186, 104, 0.85)';
        ctx.lineWidth = isFound ? 2 : 1.5;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, isFound ? 18 : 14 + Math.sin(t * 4) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = isFound ? '#49e6c6' : '#f2ba68';
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(isFound ? ('✓ ' + sp.code) : 'BẤM SOI', sp.x, sp.y - 24);
        ctx.restore();
      }
    });
  }

  /* ------------------------------------------------------------------------
     BÌNH MINH TÂN AN HÒA 03:14 → 05:30 (CANVAS2D CINEMATIC DAWN EPILOGUE)
     ------------------------------------------------------------------------ */
  function startDawnEpilogue(canvas) {
    if (!canvas || !canvas.getContext) return function () {};
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    var progress = 0;
    var rafId = 0;
    var drops = [];
    for (var i = 0; i < 42; i++) {
      drops.push({ x: Math.random() * w, y: Math.random() * h, spd: 3 + Math.random() * 4, len: 8 + Math.random() * 10 });
    }

    function lerp(a, b, p) { return Math.round(a + (b - a) * p); }
    function tick() {
      rafId = requestAnimationFrame(tick);
      progress = Math.min(1, progress + 0.0028);

      // Bầu trời chuyển dần từ đêm 03:14 đen tím sang bình minh vàng ấm 05:30
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgb(' + lerp(8, 34, progress) + ',' + lerp(10, 48, progress) + ',' + lerp(18, 86, progress) + ')');
      g.addColorStop(0.58, 'rgb(' + lerp(18, 178, progress) + ',' + lerp(14, 108, progress) + ',' + lerp(26, 82, progress) + ')');
      g.addColorStop(1, 'rgb(' + lerp(10, 244, progress) + ',' + lerp(12, 198, progress) + ',' + lerp(16, 132, progress) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Mặt trời hửng nắng phía chân trời
      var sunY = h * (1.05 - progress * 0.34);
      var sunG = ctx.createRadialGradient(w * 0.5, sunY, 6, w * 0.5, sunY, w * 0.42);
      sunG.addColorStop(0, 'rgba(255, 240, 195, ' + (progress * 0.85).toFixed(2) + ')');
      sunG.addColorStop(0.45, 'rgba(242, 176, 98, ' + (progress * 0.35).toFixed(2) + ')');
      sunG.addColorStop(1, 'rgba(242, 176, 98, 0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(0, 0, w, h);

      // Mái ngói căn nhà Tân An Hòa bóng tối phía dưới
      ctx.fillStyle = 'rgba(10, 11, 16, 0.88)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.78);
      ctx.lineTo(w * 0.22, h * 0.74);
      ctx.lineTo(w * 0.34, h * 0.62);
      ctx.lineTo(w * 0.48, h * 0.74);
      ctx.lineTo(w * 0.72, h * 0.72);
      ctx.lineTo(w * 0.86, h * 0.65);
      ctx.lineTo(w, h * 0.76);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Ánh đèn cửa sổ tầng 2 ấm áp
      ctx.fillStyle = 'rgba(255, 224, 152, ' + (0.45 + progress * 0.4).toFixed(2) + ')';
      ctx.fillRect(w * 0.33, h * 0.70, 14, 18);

      // Mưa tạnh dần theo tiến độ bình minh
      var rainAlpha = Math.max(0, (1 - progress) * 0.45);
      if (rainAlpha > 0.02) {
        ctx.strokeStyle = 'rgba(200, 220, 235, ' + rainAlpha.toFixed(2) + ')';
        ctx.lineWidth = 1;
        drops.forEach(function (d) {
          d.y += d.spd;
          d.x -= 0.7;
          if (d.y > h) { d.y = -10; d.x = Math.random() * w; }
          ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 2, d.y + d.len); ctx.stroke();
        });
      }

      // Đồng hồ bình minh 03:14 → 05:30
      var mins = Math.round(3 * 60 + 14 + progress * (2 * 60 + 16));
      var hh = String(Math.floor(mins / 60)).padStart(2, '0');
      var mm = String(mins % 60).padStart(2, '0');
      ctx.fillStyle = 'rgba(255, 248, 234, 0.9)';
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('14/04 · ' + hh + ':' + mm + (progress >= 0.99 ? ' · BÌNH MINH TÂN AN HÒA' : ''), w - 14, 24);
    }

    rafId = requestAnimationFrame(tick);
    return function stop() { cancelAnimationFrame(rafId); };
  }

  global.DossierArt = {
    startHeroLoop: startHeroLoop,
    startHeroOverlay: startHeroOverlay,
    paintHeroBase: paintHeroBase,
    paintEvidencePlate: paintEvidencePlate,
    paintPortrait: paintPortrait,
    paintBrandSeal: paintBrandSeal,
    paintCorkboard: paintCorkboard,
    drawWaveform: drawWaveform,
    renderVictoryCard: renderVictoryCard,
    startPolygraph: startPolygraph,
    drawAstTree: drawAstTree,
    renderJumpscareFrame: renderJumpscareFrame,
    drawCipherWheel: drawCipherWheel,
    drawAudioSpectrum: drawAudioSpectrum,
    renderCellarFlashlight: renderCellarFlashlight,
    startDawnEpilogue: startDawnEpilogue,
    installBrushTextures: installBrushTextures,
  };
})(typeof window !== 'undefined' ? window : globalThis);
