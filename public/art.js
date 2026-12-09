/* ==========================================================================
   HỒ SƠ 01 · MÂM CƠM GIỖ CUỐI CÙNG — PURE JAVASCRIPT CANVAS2D BRUSH ENGINE
   100% vẽ bằng cọ lập trình Canvas2D (không dùng ảnh raster, không SVG, không AI ảnh).
   5 loại cọ:
     1. Flat Hog-Bristle Gouache Brush (cọ lông heo tạo vệt màu hữu cơ)
     2. Curved Sable Ink Brush (cọ lông chồn vẽ đường nét & nếp vải)
     3. Wet Sumi Ink Glaze (lớp loang mực tạo chiều sâu ánh sáng)
     4. Palette Knife Impasto (dao bay vẽ ánh đèn vàng & phản chiếu mưa)
     5. Dry Crimson Wax Pencil (chì sáp đỏ khoanh dấu pháp y & niêm phong)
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

  // 1. Cọ lông heo bản dẹt (Flat Hog-Bristle Gouache)
  function bristleStroke(ctx, x0, y0, x1, y1, opts) {
    var o = opts || {};
    var rng = o.rng || mulberry32(101);
    var color = o.color || '#2c241d';
    var width = o.width || 16;
    var alpha = o.alpha != null ? o.alpha : 0.65;
    var bristles = o.bristles || Math.max(6, Math.min(24, Math.round(width * 0.85)));
    var wobble = o.wobble != null ? o.wobble : 1.6;

    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len;
    var ny = dx / len;
    var steps = Math.max(5, Math.min(22, Math.round(len / 14)));

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Lớp nền ẩm dưới vệt cọ
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = rgba(color, alpha * 0.24);
    ctx.lineWidth = width * 0.94;
    ctx.stroke();

    // Từng sợi lông cọ song song với độ hao mực tự nhiên
    for (var i = 0; i < bristles; i++) {
      var frac = (i / Math.max(1, bristles - 1)) - 0.5;
      var offset = frac * width + (rng() - 0.5) * 1.4;
      var tone = (rng() - 0.5) * 26;
      var fade = 0.55 + rng() * 0.45;
      var startSkip = rng() * 0.08;
      var endCut = 0.9 + rng() * 0.12;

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
      ctx.globalAlpha = Math.max(0.06, alpha * fade * (1 - Math.abs(frac) * 0.45));
      ctx.lineWidth = Math.max(0.75, (width / bristles) * (0.95 + rng() * 0.65));
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Cọ lông chồn vẽ đường cong (Curved Sable Brush)
  function brushCurve(ctx, pts, opts) {
    if (!pts || pts.length < 2) return;
    var o = opts || {};
    var rng = o.rng || mulberry32(202);
    var color = o.color || '#1c1814';
    var width = o.width || 6;
    var alpha = o.alpha != null ? o.alpha : 0.7;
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
      ctx.strokeStyle = shiftHex(color, (rng() - 0.5) * 20);
      ctx.globalAlpha = alpha * (0.45 + rng() * 0.45);
      ctx.lineWidth = Math.max(0.7, width * (0.35 + rng() * 0.55));
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Lớp loang mực Sumi (Wet Ink Glaze)
  function inkWash(ctx, x, y, rx, ry, color, alpha, rot, rng) {
    var r = rng || mulberry32(303);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    for (var i = 0; i < 4; i++) {
      var sx = rx * (0.75 + r() * 0.4);
      var sy = ry * (0.75 + r() * 0.4);
      var ox = (r() - 0.5) * rx * 0.28;
      var oy = (r() - 0.5) * ry * 0.28;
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

  // 4. Dao bay Impasto (Palette Knife Edge)
  function knifeEdge(ctx, x0, y0, x1, y1, color, w, alpha, rng) {
    var r = rng || mulberry32(404);
    ctx.save();
    ctx.lineCap = 'butt';
    for (var i = 0; i < 3; i++) {
      var jx = (r() - 0.5) * w * 0.4;
      var jy = (r() - 0.5) * w * 0.4;
      ctx.beginPath();
      ctx.moveTo(x0 + jx, y0 + jy);
      ctx.lineTo(x1 + jx, y1 + jy);
      ctx.strokeStyle = shiftHex(color, i === 0 ? 18 : -10);
      ctx.globalAlpha = (alpha != null ? alpha : 0.85) * (i === 0 ? 0.9 : 0.42);
      ctx.lineWidth = Math.max(1, w * (i === 0 ? 0.65 : 1.15));
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Chì sáp đỏ khô (Dry Crimson Wax Pencil)
  function waxPencil(ctx, x0, y0, x1, y1, color, w, alpha, rng) {
    var r = rng || mulberry32(505);
    var dist = Math.hypot(x1 - x0, y1 - y0);
    var dots = Math.max(10, Math.round(dist * 1.15));
    ctx.save();
    ctx.fillStyle = color || '#b82d26';
    for (var i = 0; i <= dots; i++) {
      var t = i / dots;
      var px = x0 + (x1 - x0) * t + (r() - 0.5) * w * 0.85;
      var py = y0 + (y1 - y0) * t + (r() - 0.5) * w * 0.85;
      if (r() < 0.78) {
        ctx.globalAlpha = (alpha != null ? alpha : 0.72) * (0.35 + r() * 0.65);
        ctx.fillRect(px, py, 1.1 + r() * w * 0.55, 1.1 + r() * w * 0.45);
      }
    }
    ctx.restore();
  }

  function waxCircle(ctx, cx, cy, rx, ry, color, rng) {
    var r = rng || mulberry32(509);
    var segs = 28;
    for (var pass = 0; pass < 2; pass++) {
      var px0 = cx + Math.cos(0) * rx;
      var py0 = cy + Math.sin(0) * ry;
      for (var i = 1; i <= segs + 3; i++) {
        var ang = (i / segs) * Math.PI * 2 + pass * 0.2;
        var rad = 0.94 + r() * 0.14;
        var px1 = cx + Math.cos(ang) * rx * rad;
        var py1 = cy + Math.sin(ang) * ry * rad;
        waxPencil(ctx, px0, py0, px1, py1, color || '#c6352c', 2.4, 0.78, r);
        px0 = px1;
        py0 = py1;
      }
    }
  }

  // Vân giấy 300gsm / thớ gỗ tối
  function paperTooth(ctx, w, h, lightMode, rng) {
    var r = rng || mulberry32(606);
    var specks = Math.min(2400, Math.round((w * h) / 260));
    ctx.save();
    for (var i = 0; i < specks; i++) {
      var x = r() * w;
      var y = r() * h;
      var bright = r() > 0.5;
      ctx.fillStyle = lightMode
        ? (bright ? 'rgba(255,250,238,0.22)' : 'rgba(62,48,32,0.065)')
        : (bright ? 'rgba(235,214,182,0.045)' : 'rgba(0,0,0,0.14)');
      ctx.fillRect(x, y, 1 + r() * 2.2, 1 + r() * 1.4);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     1. TRANH CHÍNH 16:9: "MÂM CƠM GIỖ ĐÊM MƯA — KHE CỬA PHÒNG NGỦ TẦNG 2"
     ------------------------------------------------------------------------ */
  function paintHeroBase(canvas) {
    var w = canvas.width;
    var h = canvas.height;
    var ctx = canvas.getContext('2d');
    var rng = mulberry32(13042026);

    // Nền đêm mưa tông sơn dầu cổ điển (Deep Charcoal Indigo + Mahogany)
    ctx.fillStyle = '#0c0b0d';
    ctx.fillRect(0, 0, w, h);

    // Lớp cọ nền rộng tạo không khí tường phòng ngủ cổ Tân An Hòa
    for (var y = 0; y < h; y += 22) {
      var wallTone = y < h * 0.62 ? '#1c1816' : '#141110';
      bristleStroke(ctx, -20, y, w + 20, y + (rng() - 0.5) * 14, {
        color: wallTone,
        width: 34,
        alpha: 0.45,
        bristles: 14,
        rng: rng,
      });
    }

    // Cửa sổ chớp gỗ kiểu Pháp phía bên phải (trời đêm mưa xanh lam-xám)
    var wx = w * 0.56;
    var wy = h * 0.08;
    var ww = w * 0.25;
    var wh = h * 0.58;

    ctx.save();
    ctx.fillStyle = '#0e1720';
    ctx.fillRect(wx, wy, ww, wh);
    // Bầu trời mưa đêm vẽ bằng cọ gouache chéo
    for (var s = 0; s < 22; s++) {
      var sy = wy + (s / 22) * wh;
      bristleStroke(ctx, wx - 6, sy, wx + ww + 6, sy + 16, {
        color: s < 10 ? '#18293a' : (s < 16 ? '#203344' : '#13202a'),
        width: 22,
        alpha: 0.55,
        bristles: 12,
        rng: rng,
      });
    }
    // Ánh trăng loang mây ẩm qua kính mưa
    inkWash(ctx, wx + ww * 0.62, wy + wh * 0.26, ww * 0.34, wh * 0.2, '#5c7c93', 0.32, -0.2, rng);
    inkWash(ctx, wx + ww * 0.58, wy + wh * 0.24, ww * 0.16, wh * 0.11, '#a9c1cf', 0.22, 0.1, rng);

    // Bóng cây cau & tán thông ngoài sân trong sương mưa
    for (var b = 0; b < 7; b++) {
      var bx = wx + ww * (0.1 + b * 0.14);
      brushCurve(ctx, [
        [bx, wy + wh],
        [bx + (rng() - 0.5) * 24, wy + wh * 0.65],
        [bx + (rng() - 0.5) * 44, wy + wh * 0.35],
      ], { color: '#091118', width: 10 + rng() * 12, alpha: 0.72, strands: 6, rng: rng });
    }
    // Cành lá quét cọ mềm
    for (var lf = 0; lf < 14; lf++) {
      var lx = wx + rng() * ww;
      var ly = wy + wh * (0.42 + rng() * 0.45);
      bristleStroke(ctx, lx, ly, lx + (rng() - 0.5) * 65, ly + (rng() - 0.4) * 28, {
        color: '#0b151c',
        width: 8,
        alpha: 0.65,
        bristles: 7,
        rng: rng,
      });
    }

    // Song cửa sổ gỗ nâu sẫm
    var frameColor = '#281d15';
    bristleStroke(ctx, wx, wy, wx + ww, wy, { color: frameColor, width: 12, alpha: 0.95, rng: rng });
    bristleStroke(ctx, wx, wy + wh, wx + ww, wy + wh, { color: frameColor, width: 14, alpha: 0.95, rng: rng });
    bristleStroke(ctx, wx, wy, wx, wy + wh, { color: frameColor, width: 12, alpha: 0.95, rng: rng });
    bristleStroke(ctx, wx + ww, wy, wx + ww, wy + wh, { color: frameColor, width: 12, alpha: 0.95, rng: rng });
    bristleStroke(ctx, wx + ww * 0.5, wy, wx + ww * 0.5, wy + wh, { color: frameColor, width: 8, alpha: 0.9, rng: rng });
    bristleStroke(ctx, wx, wy + wh * 0.52, wx + ww, wy + wh * 0.52, { color: frameColor, width: 7, alpha: 0.9, rng: rng });
    // Ánh phản chiếu đèn vàng trên mép gỗ khung cửa sổ
    knifeEdge(ctx, wx + 4, wy + 8, wx + 4, wy + wh - 8, '#c98842', 2.4, 0.45, rng);
    ctx.restore();

    // Quầng ánh sáng đèn ngủ tungsten ấm áp lan khắp nửa phải phòng
    var lampX = w * 0.46;
    var lampY = h * 0.43;
    inkWash(ctx, lampX, lampY + 25, w * 0.34, h * 0.38, '#a65d20', 0.28, 0.05, rng);
    inkWash(ctx, lampX, lampY + 12, w * 0.22, h * 0.25, '#d98f3a', 0.34, -0.04, rng);
    inkWash(ctx, lampX, lampY, w * 0.11, h * 0.13, '#f6c873', 0.42, 0.0, rng);

    // Giường gỗ cổ & chăn nhàu ở phía xa bên phải
    var bedY = h * 0.62;
    for (var bf = 0; bf < 12; bf++) {
      var by = bedY + bf * 14;
      bristleStroke(ctx, w * 0.54, by, w * 0.98, by - 12 + (rng() - 0.5) * 14, {
        color: bf < 5 ? '#5a4939' : (bf < 9 ? '#392d25' : '#211915'),
        width: 24,
        alpha: 0.72,
        bristles: 12,
        rng: rng,
      });
    }
    // Ánh đèn vàng hắt lên nếp chăn
    knifeEdge(ctx, w * 0.56, bedY + 14, w * 0.76, bedY + 4, '#d9a464', 4.5, 0.48, rng);
    knifeEdge(ctx, w * 0.60, bedY + 42, w * 0.82, bedY + 32, '#a77642', 3.4, 0.36, rng);

    // Tủ đầu giường gỗ gụ (trung tâm bố cục — nơi đặt hộp thuốc & tách trà)
    var tx = w * 0.34;
    var ty = h * 0.59;
    var tw = w * 0.26;
    var th = h * 0.38;
    // Mặt bàn gỗ
    for (var p = 0; p < 8; p++) {
      bristleStroke(ctx, tx - 14, ty + p * 7, tx + tw + 14, ty + p * 7, {
        color: p < 3 ? '#5a3a22' : '#332014',
        width: 11,
        alpha: 0.9,
        bristles: 10,
        rng: rng,
      });
    }
    // Thân tủ tối
    for (var tb = 0; tb < 14; tb++) {
      bristleStroke(ctx, tx, ty + 48 + tb * 16, tx + tw, ty + 48 + tb * 16, {
        color: tb % 2 === 0 ? '#23160f' : '#19100b',
        width: 20,
        alpha: 0.92,
        bristles: 10,
        rng: rng,
      });
    }
    // Phản quang ấm mặt bàn gỗ
    knifeEdge(ctx, tx - 6, ty + 4, tx + tw + 6, ty + 4, '#e5a452', 3.2, 0.68, rng);

    // Đèn ngủ chao vải cổ điển
    bristleStroke(ctx, lampX, lampY + 32, lampX, ty + 14, { color: '#3b2618', width: 11, alpha: 0.95, rng: rng });
    bristleStroke(ctx, lampX - 24, ty + 14, lampX + 24, ty + 14, { color: '#4f3520', width: 10, alpha: 0.95, rng: rng });
    // Chao đèn phát sáng ấm
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lampX - 42, lampY - 34);
    ctx.lineTo(lampX + 42, lampY - 34);
    ctx.lineTo(lampX + 64, lampY + 34);
    ctx.lineTo(lampX - 64, lampY + 34);
    ctx.closePath();
    ctx.fillStyle = '#e7a94e';
    ctx.fill();
    for (var sh = 0; sh < 10; sh++) {
      var sx = lampX - 54 + sh * 12;
      bristleStroke(ctx, sx, lampY - 32, sx + (sx - lampX) * 0.28, lampY + 34, {
        color: sh > 2 && sh < 7 ? '#fde29e' : '#c67d2c',
        width: 12,
        alpha: 0.65,
        bristles: 7,
        rng: rng,
      });
    }
    knifeEdge(ctx, lampX - 62, lampY + 34, lampX + 62, lampY + 34, '#fff1c9', 3.2, 0.9, rng);
    ctx.restore();

    // Hộp chia thuốc 7 ngày trên tủ (vật chứng trung tâm!)
    var px = tx + tw * 0.14;
    var py = ty + 16;
    var pw = tw * 0.42;
    var ph = 24;
    bristleStroke(ctx, px, py + 8, px + pw, py + 8, { color: '#dfd6c2', width: ph, alpha: 0.88, bristles: 10, rng: rng });
    for (var c = 1; c < 7; c++) {
      var cx = px + (c / 7) * pw;
      bristleStroke(ctx, cx, py - 4, cx, py + 20, { color: '#6b5e4c', width: 2, alpha: 0.75, bristles: 3, rng: rng });
    }
    // Nắp ngăn Chủ Nhật (CN) bật mở + vòng chì sáp đỏ pháp y
    bristleStroke(ctx, px + pw * 0.85, py - 14, px + pw + 6, py - 4, { color: '#f3ebd8', width: 7, alpha: 0.85, rng: rng });
    knifeEdge(ctx, px + 2, py - 3, px + pw - 2, py - 3, '#fff5de', 2, 0.72, rng);
    waxCircle(ctx, px + pw * 0.91, py + 6, 20, 15, '#d63e34', rng);

    // Tách trà gừng sứ men rạn bên phải tủ + vệt hơi mỏng
    var cupX = tx + tw * 0.74;
    var cupY = ty + 8;
    bristleStroke(ctx, cupX - 18, cupY + 18, cupX + 18, cupY + 18, { color: '#d6ccb8', width: 7, alpha: 0.85, rng: rng });
    bristleStroke(ctx, cupX - 13, cupY + 4, cupX + 13, cupY + 4, { color: '#ebe2cf', width: 22, alpha: 0.92, bristles: 9, rng: rng });
    bristleStroke(ctx, cupX - 11, cupY - 4, cupX + 11, cupY - 4, { color: '#8f5925', width: 6, alpha: 0.85, rng: rng });
    knifeEdge(ctx, cupX - 12, cupY - 5, cupX + 10, cupY - 5, '#fff8e8', 2.2, 0.75, rng);

    // Viên thuốc K8 rơi dưới sàn gỗ tối bên phải tủ (vật chứng V2!)
    var v2x = w * 0.61;
    var v2y = h * 0.88;
    inkWash(ctx, v2x, v2y, 26, 12, '#000000', 0.45, 0, rng);
    ctx.save();
    ctx.fillStyle = '#efe5cf';
    ctx.beginPath();
    ctx.ellipse(v2x, v2y, 6.5, 4.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    waxCircle(ctx, v2x, v2y, 17, 13, '#d63e34', rng);

    // Cánh cửa gỗ lim mở hé ở tiền cảnh bên trái (khung nhìn rình rập kiểu DOSSIER!)
    var doorW = w * 0.29;
    ctx.fillStyle = '#090706';
    ctx.fillRect(0, 0, doorW, h);
    for (var dw = 0; dw < 16; dw++) {
      var dx = (dw / 16) * doorW;
      bristleStroke(ctx, dx, -10, dx + (rng() - 0.5) * 6, h + 10, {
        color: dw > 12 ? '#23160f' : '#120c09',
        width: 24,
        alpha: 0.82,
        bristles: 10,
        rng: rng,
      });
    }
    // Mép cánh cửa hắt ánh đèn vàng tungsten rực sắc
    knifeEdge(ctx, doorW - 2, 0, doorW - 2, h, '#e8a54f', 5, 0.88, rng);
    knifeEdge(ctx, doorW - 8, 0, doorW - 8, h, '#874f1e', 7, 0.55, rng);

    // Khung cửa đối diện bên mép phải (tạo chiều sâu góc nhìn khe cửa)
    for (var rw = 0; rw < 6; rw++) {
      var rx = w * 0.91 + rw * 18;
      bristleStroke(ctx, rx, -10, rx, h + 10, {
        color: '#0d0908',
        width: 24,
        alpha: 0.86,
        bristles: 8,
        rng: rng,
      });
    }

    // Chữ viết tay chú thích pháp y nhỏ ở góc dưới bên phải
    ctx.save();
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(232, 165, 79, 0.78)';
    ctx.fillText('V2 · VIÊN K8 DƯỚI GẦM GIƯỜNG', v2x + 24, v2y + 4);
    ctx.fillStyle = 'rgba(238, 224, 198, 0.52)';
    ctx.fillText('HS-01 // PHÒNG NGỦ TẦNG 2 · 22:15', w * 0.34, h * 0.94);
    ctx.restore();

    paperTooth(ctx, w, h, false, rng);
  }

  function startHeroLoop(canvas) {
    if (!canvas || !canvas.getContext) return;
    canvas.width = 1280;
    canvas.height = 720;

    // Vẽ tranh nền 1 lần vào offscreen buffer để vòng lặp mưa cực nhẹ CPU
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

    var rng = mulberry32(9911);
    var drops = [];
    for (var i = 0; i < 42; i++) {
      drops.push({
        x: canvas.width * (0.56 + rng() * 0.25),
        y: canvas.height * (0.08 + rng() * 0.58),
        len: 12 + rng() * 24,
        vy: 1.4 + rng() * 2.4,
        a: 0.16 + rng() * 0.24,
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
      t += 0.03;
      ctx.drawImage(off, 0, 0);

      // Nhịp thở ánh đèn ngủ tungsten rất nhẹ
      var glow = 0.045 + Math.sin(t * 1.4) * 0.025 + Math.sin(t * 3.7) * 0.01;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(235, 165, 72,' + glow.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(canvas.width * 0.46, canvas.height * 0.45, canvas.width * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Vệt mưa lướt nhẹ trên ô cửa sổ kính bên phải
      ctx.save();
      ctx.beginPath();
      ctx.rect(canvas.width * 0.565, canvas.height * 0.09, canvas.width * 0.24, canvas.height * 0.56);
      ctx.clip();
      ctx.strokeStyle = 'rgba(182, 212, 232, 0.34)';
      ctx.lineWidth = 1.25;
      for (var i = 0; i < drops.length; i++) {
        var d = drops[i];
        d.y += d.vy;
        d.x -= d.vy * 0.16;
        if (d.y > canvas.height * 0.66) {
          d.y = canvas.height * 0.08;
          d.x = canvas.width * (0.565 + ((i * 37) % 100) / 410);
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
     2. 4 TRANH PHÁP Y & HIỆN TRƯỜNG TRONG TÀI LIỆU HỒ SƠ (480×260)
     ------------------------------------------------------------------------ */
  function paintEvidencePlate(canvas, kind) {
    if (!canvas || !canvas.getContext) return;
    canvas.width = 560;
    canvas.height = 280;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    var rng = mulberry32(kind === 'scene' ? 701 : kind === 'pills' ? 702 : kind === 'cctv' ? 703 : 704);

    if (kind === 'scene') {
      // Hiện trường tủ đầu giường & viên thuốc V2 rơi dưới sàn
      ctx.fillStyle = '#181310';
      ctx.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 16) {
        bristleStroke(ctx, -10, y, w + 10, y + (rng() - 0.5) * 8, {
          color: y < h * 0.56 ? '#2b2018' : '#1b1410',
          width: 22,
          alpha: 0.65,
          bristles: 10,
          rng: rng,
        });
      }
      inkWash(ctx, w * 0.34, h * 0.36, w * 0.32, h * 0.32, '#c88437', 0.36, 0, rng);
      // Chân giường gỗ
      bristleStroke(ctx, w * 0.78, 0, w * 0.78, h, { color: '#140d09', width: 44, alpha: 0.95, rng: rng });
      knifeEdge(ctx, w * 0.74, 0, w * 0.74, h, '#996534', 3, 0.45, rng);
      // Tách trà gừng & hộp thuốc góc trên trái
      bristleStroke(ctx, w * 0.14, h * 0.34, w * 0.34, h * 0.34, { color: '#ded4bf', width: 22, alpha: 0.88, rng: rng });
      bristleStroke(ctx, w * 0.42, h * 0.32, w * 0.52, h * 0.32, { color: '#efe6d4', width: 28, alpha: 0.9, rng: rng });
      bristleStroke(ctx, w * 0.43, h * 0.25, w * 0.51, h * 0.25, { color: '#8f5925', width: 8, alpha: 0.88, rng: rng });
      // Viên K8 dưới gầm giường + thước đo pháp y
      ctx.fillStyle = '#f2e8d4';
      ctx.beginPath();
      ctx.ellipse(w * 0.56, h * 0.74, 13, 8, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6f5c48';
      ctx.font = '700 9px "IBM Plex Mono", monospace';
      ctx.fillText('K8', w * 0.56 - 6, h * 0.74 + 3);
      waxCircle(ctx, w * 0.56, h * 0.74, 34, 24, '#c9342a', rng);
      // Thẻ đánh số vật chứng V2 màu vàng
      ctx.fillStyle = '#e2b749';
      ctx.fillRect(w * 0.65, h * 0.62, 42, 34);
      ctx.fillStyle = '#14110e';
      ctx.font = '700 18px "IBM Plex Mono", monospace';
      ctx.fillText('V2', w * 0.65 + 9, h * 0.62 + 24);
      ctx.fillStyle = 'rgba(240,226,200,0.75)';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillText('ẢNH HIỆN TRƯỜNG · VẬT CHỨNG V2 (MÃ K8)', 18, h - 16);
      paperTooth(ctx, w, h, false, rng);
      return;
    }

    if (kind === 'pills') {
      // Cận cảnh hộp chia thuốc 7 ngày + hóa đơn nhà thuốc
      ctx.fillStyle = '#e7dcc5';
      ctx.fillRect(0, 0, w, h);
      for (var py = 0; py < h; py += 18) {
        bristleStroke(ctx, 0, py, w, py + (rng() - 0.5) * 6, {
          color: '#dfd2b7',
          width: 24,
          alpha: 0.45,
          bristles: 9,
          rng: rng,
        });
      }
      // Hộp chia thuốc 7 ngăn vẽ sơn dầu
      var bx = 34;
      var by = 52;
      var bw = w - 68;
      var bh = 116;
      inkWash(ctx, w * 0.5, by + bh * 0.58, bw * 0.52, bh * 0.52, '#2d2218', 0.24, 0, rng);
      bristleStroke(ctx, bx, by + bh * 0.5, bx + bw, by + bh * 0.5, {
        color: '#f6f1e4',
        width: bh,
        alpha: 0.92,
        bristles: 18,
        rng: rng,
      });
      var days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
      var cellW = bw / 7;
      for (var d = 0; d < 7; d++) {
        var cx = bx + d * cellW;
        bristleStroke(ctx, cx, by, cx, by + bh, { color: '#7e715d', width: 2.5, alpha: 0.78, bristles: 4, rng: rng });
        ctx.fillStyle = d === 6 ? '#b82d26' : '#4a4134';
        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.fillText(days[d], cx + cellW * 0.34, by + 22);

        var pillX = cx + cellW * 0.5;
        var pillY = by + bh * 0.64;
        if (d < 6) {
          // Viên H5 tròn trắng đúng toa
          ctx.fillStyle = '#fcfaf4';
          ctx.beginPath();
          ctx.arc(pillX, pillY, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#9a8e7a';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = '#6c6253';
          ctx.font = '600 10px "IBM Plex Mono", monospace';
          ctx.fillText('H5', pillX - 7, pillY + 4);
        } else {
          // Ngăn CN: viên K8 hình bầu dục sẫm màu hơn bị đánh tráo!
          ctx.fillStyle = '#e7d5b5';
          ctx.beginPath();
          ctx.ellipse(pillX, pillY, 19, 11, -0.24, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#b82d26';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#991e18';
          ctx.font = '700 11px "IBM Plex Mono", monospace';
          ctx.fillText('K8', pillX - 8, pillY + 4);
          waxCircle(ctx, pillX, pillY, 27, 22, '#c6352c', rng);
        }
      }
      bristleStroke(ctx, bx + bw, by, bx + bw, by + bh, { color: '#7e715d', width: 2.5, alpha: 0.78, bristles: 4, rng: rng });
      bristleStroke(ctx, bx, by, bx + bw, by, { color: '#6b5f4c', width: 3, alpha: 0.85, bristles: 4, rng: rng });
      bristleStroke(ctx, bx, by + bh, bx + bw, by + bh, { color: '#6b5f4c', width: 3, alpha: 0.85, bristles: 4, rng: rng });

      // Góc hóa đơn nhà thuốc Gia Hưng bên dưới
      bristleStroke(ctx, 42, 206, 518, 206, { color: '#1b2733', width: 2, alpha: 0.35, bristles: 3, rng: rng });
      ctx.fillStyle = '#221d17';
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillText('TOA GỐC: H5 (T2–CN)  |  HÓA ĐƠN 03/04: K8 · CÔNG TY TNHH GIA HƯNG', 36, 232);
      waxPencil(ctx, 294, 240, 520, 240, '#b82d26', 2.4, 0.82, rng);
      paperTooth(ctx, w, h, true, rng);
      return;
    }

    if (kind === 'cctv') {
      // Khung hình camera hành lang tầng 2 đơn sắc xanh rêu cổ điển
      ctx.fillStyle = '#0c120f';
      ctx.fillRect(0, 0, w, h);
      for (var cy = 0; cy < h; cy += 12) {
        bristleStroke(ctx, -10, cy, w + 10, cy, {
          color: cy < h * 0.65 ? '#18241d' : '#111a15',
          width: 16,
          alpha: 0.55,
          bristles: 8,
          rng: rng,
        });
      }
      // Phối cảnh hành lang & cửa phòng ông Phúc bên phải
      bristleStroke(ctx, 0, 24, w * 0.52, h * 0.34, { color: '#2b3e33', width: 5, alpha: 0.7, rng: rng });
      bristleStroke(ctx, 0, h - 10, w * 0.52, h * 0.72, { color: '#2b3e33', width: 5, alpha: 0.7, rng: rng });
      bristleStroke(ctx, w * 0.58, 28, w * 0.58, h * 0.82, { color: '#395243', width: 7, alpha: 0.78, rng: rng });
      bristleStroke(ctx, w * 0.78, 12, w * 0.78, h * 0.88, { color: '#395243', width: 7, alpha: 0.78, rng: rng });
      // Luồng sáng hắt từ khe cửa phòng
      inkWash(ctx, w * 0.66, h * 0.5, 58, 92, '#739981', 0.32, 0, rng);

      // Dáng người mặc áo bà ba bước vào cửa phòng (vẽ cọ chiaroscuro)
      var sx = w * 0.63;
      var sy = h * 0.54;
      inkWash(ctx, sx, sy - 42, 16, 20, '#070c09', 0.92, 0, rng); // đầu
      brushCurve(ctx, [[sx - 24, sy + 64], [sx - 22, sy - 14], [sx + 20, sy - 14], [sx + 26, sy + 64]], {
        color: '#2c4738',
        width: 24,
        alpha: 0.9,
        strands: 8,
        rng: rng,
      });
      knifeEdge(ctx, sx + 14, sy - 48, sx + 22, sy + 52, '#9ec4ab', 2.4, 0.55, rng);

      // Scanlines & mốc thời gian CAM-02
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (var sl = 0; sl < h; sl += 4) ctx.fillRect(0, sl, w, 1.5);
      ctx.fillStyle = '#c8e8d3';
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.fillText('● REC  CAM-02 · HÀNH LANG TẦNG 2', 18, 28);
      ctx.fillText('13/04  14:04:12  →  14:16:20  (12P 08S)', 18, h - 18);
      waxCircle(ctx, sx, sy, 48, 72, '#d84539', rng);
      paperTooth(ctx, w, h, false, rng);
      return;
    }

    // kind === 'will' — Dự thảo di chúc & con dấu sáp đỏ
    ctx.fillStyle = '#eee4cf';
    ctx.fillRect(0, 0, w, h);
    for (var wy = 0; wy < h; wy += 20) {
      bristleStroke(ctx, 0, wy, w, wy + (rng() - 0.5) * 6, {
        color: '#e5d8bd',
        width: 26,
        alpha: 0.45,
        bristles: 8,
        rng: rng,
      });
    }
    // Dòng văn bản pháp lý cổ điển
    ctx.fillStyle = '#251f18';
    ctx.font = '700 15px "Lora", Georgia, serif';
    ctx.fillText('DỰ THẢO DI CHÚC · CÔNG CHỨNG 09:00 NGÀY 14/04', 28, 46);
    waxPencil(ctx, 28, 54, 430, 54, '#b82d26', 2.5, 0.8, rng);

    var lines = [
      'Điều 1 [THAY ĐỔI]: Thu hồi quyền điều hành Đại lý Phúc Thịnh.',
      'Lý do: 09 khoản chuyển 1,8 tỷ sang Công ty TNHH Gia Hưng.',
      'Điều 2: Chia 40% cổ phần đại lý cho Hồ Thị Mai.',
      'Điều 4: Tặng riêng 200 triệu cho chị Trương Thị Lan.',
    ];
    ctx.font = '500 12.5px "IBM Plex Mono", monospace';
    for (var li = 0; li < lines.length; li++) {
      ctx.fillStyle = li === 1 ? '#8c221b' : '#322b22';
      ctx.fillText(lines[li], 28, 92 + li * 30);
    }
    waxPencil(ctx, 28, 128, 468, 128, '#c6352c', 2.1, 0.72, rng);

    // Con dấu sáp đỏ vẽ cọ ở góc dưới phải
    var sealX = w - 82;
    var sealY = h - 64;
    inkWash(ctx, sealX, sealY, 38, 36, '#8f1f19', 0.92, 0.2, rng);
    inkWash(ctx, sealX - 3, sealY - 3, 28, 26, '#c6362c', 0.72, -0.3, rng);
    waxCircle(ctx, sealX, sealY, 24, 24, '#f2c5b6', rng);
    ctx.fillStyle = '#f9ebd8';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText('14/04', sealX - 18, sealY + 4);
    paperTooth(ctx, w, h, true, rng);
  }

  /* ------------------------------------------------------------------------
     3. 4 CHÂN DUNG NGHI PHẠM VẼ CỌ CHIAROSCURO (200×230)
     ------------------------------------------------------------------------ */
  function paintPortrait(canvas, suspectId) {
    if (!canvas || !canvas.getContext) return;
    canvas.width = 220;
    canvas.height = 250;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;

    var palettes = {
      lan: {
        seed: 811, bg: '#181c17', wash: '#394734', rim: '#cfa05c',
        coat: '#2e4736', skin: '#cfa987', hair: '#25211e', accent: '#7a8a78',
        style: 'bun',
      },
      quoc_anh: {
        seed: 822, bg: '#13171f', wash: '#28364a', rim: '#d9a45b',
        coat: '#1c2430', skin: '#caa17e', hair: '#161414', accent: '#e5dfd2',
        style: 'short',
      },
      hanh: {
        seed: 833, bg: '#1a1113', wash: '#4a1d22', rim: '#e49a52',
        coat: '#28161a', skin: '#d8b496', hair: '#181113', accent: '#b82d26',
        style: 'bob',
      },
      mai: {
        seed: 844, bg: '#1c1512', wash: '#523426', rim: '#e9b86b',
        coat: '#6b2926', skin: '#d9b595', hair: '#211815', accent: '#d89b4a',
        style: 'long',
      },
    };
    var p = palettes[suspectId] || palettes.lan;
    var rng = mulberry32(p.seed);

    // Nền tranh sơn dầu tối
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);
    for (var y = 0; y < h; y += 16) {
      bristleStroke(ctx, -10, y, w + 10, y + (rng() - 0.5) * 10, {
        color: p.wash,
        width: 24,
        alpha: 0.34,
        bristles: 10,
        rng: rng,
      });
    }
    // Quầng sáng đèn phòng thẩm vấn sau vai
    inkWash(ctx, w * 0.66, h * 0.34, 72, 86, p.rim, 0.28, -0.2, rng);

    var cx = w * 0.5;
    var headY = h * 0.38;

    // Vai và trang phục vẽ bằng vệt cọ mạnh
    for (var sh = 0; sh < 12; sh++) {
      var sy = h * 0.64 + sh * 10;
      bristleStroke(ctx, cx - 86, sy + 12, cx + 86, sy - 4, {
        color: p.coat,
        width: 20,
        alpha: 0.9,
        bristles: 10,
        rng: rng,
      });
    }
    // Cổ áo đặc trưng từng nhân vật
    if (suspectId === 'quoc_anh') {
      bristleStroke(ctx, cx - 22, h * 0.64, cx, h * 0.82, { color: p.accent, width: 14, alpha: 0.9, rng: rng });
      bristleStroke(ctx, cx + 22, h * 0.64, cx, h * 0.82, { color: p.accent, width: 14, alpha: 0.9, rng: rng });
    } else if (suspectId === 'hanh') {
      knifeEdge(ctx, cx - 28, h * 0.66, cx - 6, h * 0.9, p.accent, 4, 0.72, rng);
      knifeEdge(ctx, cx + 28, h * 0.66, cx + 6, h * 0.9, p.accent, 4, 0.72, rng);
    }

    // Cổ & khuôn mặt chiaroscuro (một nửa trong bóng râm, một nửa hắt đèn vàng)
    bristleStroke(ctx, cx, headY + 26, cx, h * 0.68, { color: '#7d5b44', width: 28, alpha: 0.92, bristles: 8, rng: rng });
    inkWash(ctx, cx, headY, 34, 42, p.skin, 0.95, 0, rng);
    // Bóng nửa trái khuôn mặt tạo cảm giác trinh thám noir
    inkWash(ctx, cx - 15, headY + 4, 24, 38, '#231712', 0.62, 0.08, rng);
    // Ánh đèn tungsten hắt má phải & sống mũi
    knifeEdge(ctx, cx + 18, headY - 22, cx + 22, headY + 22, p.rim, 4.2, 0.72, rng);
    knifeEdge(ctx, cx + 3, headY - 8, cx + 4, headY + 12, '#efd0a8', 2.4, 0.6, rng);

    // Ánh mắt & nét chân mày vẽ bằng cọ mực tinh tế
    brushCurve(ctx, [[cx - 18, headY - 8], [cx - 7, headY - 10]], { color: '#1b130f', width: 3.2, alpha: 0.86, strands: 3, rng: rng });
    brushCurve(ctx, [[cx + 5, headY - 10], [cx + 18, headY - 8]], { color: '#1b130f', width: 3.2, alpha: 0.86, strands: 3, rng: rng });
    bristleStroke(ctx, cx - 15, headY - 1, cx - 8, headY - 1, { color: '#140f0c', width: 3.4, alpha: 0.82, bristles: 4, rng: rng });
    bristleStroke(ctx, cx + 7, headY - 1, cx + 15, headY - 1, { color: '#140f0c', width: 3.4, alpha: 0.82, bristles: 4, rng: rng });
    // Miệng biểu cảm kín đáo
    brushCurve(ctx, [[cx - 9, headY + 22], [cx, headY + 21], [cx + 10, headY + 22]], {
      color: suspectId === 'hanh' ? '#8c2a2a' : '#5e3b2e',
      width: 2.8,
      alpha: 0.78,
      strands: 3,
      rng: rng,
    });

    // Tóc đặc trưng từng nhân vật vẽ bằng cọ lông chồn
    if (p.style === 'bun') {
      inkWash(ctx, cx, headY - 38, 16, 14, p.hair, 0.94, 0, rng);
      brushCurve(ctx, [[cx - 34, headY + 6], [cx - 32, headY - 32], [cx, headY - 40], [cx + 32, headY - 32], [cx + 34, headY + 6]], {
        color: p.hair, width: 16, alpha: 0.92, strands: 7, rng: rng,
      });
      knifeEdge(ctx, cx - 22, headY - 28, cx + 12, headY - 34, '#9a9488', 2, 0.55, rng);
    } else if (p.style === 'short') {
      brushCurve(ctx, [[cx - 34, headY - 6], [cx - 30, headY - 38], [cx + 6, headY - 44], [cx + 34, headY - 26], [cx + 32, headY - 4]], {
        color: p.hair, width: 18, alpha: 0.95, strands: 8, rng: rng,
      });
    } else if (p.style === 'bob') {
      brushCurve(ctx, [[cx - 42, headY + 36], [cx - 38, headY - 28], [cx, headY - 42], [cx + 38, headY - 28], [cx + 42, headY + 36]], {
        color: p.hair, width: 20, alpha: 0.95, strands: 8, rng: rng,
      });
      knifeEdge(ctx, cx + 32, headY - 24, cx + 38, headY + 26, p.rim, 2.6, 0.65, rng);
    } else {
      brushCurve(ctx, [[cx - 44, headY + 64], [cx - 38, headY - 24], [cx, headY - 42], [cx + 38, headY - 24], [cx + 44, headY + 64]], {
        color: p.hair, width: 20, alpha: 0.92, strands: 8, rng: rng,
      });
    }

    // Khung viền cọ tối xung quanh bức chân dung
    ctx.strokeStyle = 'rgba(240, 228, 204, 0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    paperTooth(ctx, w, h, false, rng);
  }

  /* ------------------------------------------------------------------------
     4. CON DẤU SÁP ĐỎ THƯƠNG HIỆU (LOGO 100% CANVAS2D — KHÔNG SVG)
     ------------------------------------------------------------------------ */
  function paintBrandSeal(canvas) {
    if (!canvas || !canvas.getContext) return;
    canvas.width = 72;
    canvas.height = 72;
    var ctx = canvas.getContext('2d');
    var rng = mulberry32(4141);
    ctx.clearRect(0, 0, 72, 72);
    inkWash(ctx, 36, 36, 30, 29, '#7d1914', 0.95, 0.1, rng);
    inkWash(ctx, 35, 35, 24, 24, '#c43228', 0.85, -0.2, rng);
    waxCircle(ctx, 36, 36, 22, 22, '#f2c8b8', rng);
    knifeEdge(ctx, 20, 22, 34, 15, '#ffdfd2', 2, 0.55, rng);
    ctx.fillStyle = '#fbf0dc';
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('01', 36, 37);
  }

  /* ------------------------------------------------------------------------
     5. BẢNG BẦN DÂY ĐỎ (CORKBOARD & DÂY SỢI ĐỎ VẼ CỌ)
     ------------------------------------------------------------------------ */
  function paintCorkboard(canvas, pins, links, selectedId) {
    if (!canvas || !canvas.getContext) return;
    var w = canvas.width || 960;
    var h = canvas.height || 460;
    var ctx = canvas.getContext('2d');
    var rng = mulberry32(5513);

    // Nền bảng bần gỗ sẫm vẽ bằng cọ lông heo
    ctx.fillStyle = '#1b1511';
    ctx.fillRect(0, 0, w, h);
    for (var y = 0; y < h; y += 22) {
      bristleStroke(ctx, -16, y, w + 16, y + (rng() - 0.5) * 10, {
        color: y % 44 === 0 ? '#261d17' : '#1f1813',
        width: 28,
        alpha: 0.55,
        bristles: 12,
        rng: rng,
      });
    }
    // Vệt ánh đèn chiếu chéo trên bảng điều tra
    inkWash(ctx, w * 0.5, h * 0.42, w * 0.44, h * 0.45, '#614429', 0.22, 0, rng);
    paperTooth(ctx, w, h, false, rng);

    // Tạo bản đồ tọa độ pixel từ phần trăm của mỗi thẻ
    var pos = {};
    for (var i = 0; i < pins.length; i++) {
      pos[pins[i].id] = {
        x: (pins[i].x / 100) * w,
        y: (pins[i].y / 100) * h,
      };
    }

    // Vẽ từng sợi dây đỏ đã nối với độ võng vật lý tự nhiên
    for (var k = 0; k < links.length; k++) {
      var pair = links[k].pair || [];
      var a = pos[pair[0]];
      var b = pos[pair[1]];
      if (!a || !b) continue;
      var mx = (a.x + b.x) * 0.5;
      var my = (a.y + b.y) * 0.5 + 22;

      // Bóng đổ sợi dây trên bảng
      brushCurve(ctx, [[a.x + 2, a.y + 6], [mx + 2, my + 8], [b.x + 2, b.y + 6]], {
        color: '#050303', width: 5, alpha: 0.48, strands: 3, rng: rng,
      });
      // Sợi chỉ đỏ bện bằng cọ
      brushCurve(ctx, [[a.x, a.y], [mx, my], [b.x, b.y]], {
        color: '#cf342b', width: 4.2, alpha: 0.94, strands: 5, rng: rng,
      });
      knifeEdge(ctx, a.x, a.y, mx, my, '#f28074', 1.2, 0.45, rng);
    }

    // Nếu người chơi đang chọn 1 thẻ, vẽ quầng vòng sáp đỏ đánh dấu
    if (selectedId && pos[selectedId]) {
      waxCircle(ctx, pos[selectedId].x, pos[selectedId].y, 26, 26, '#e89d47', rng);
    }

    // Vẽ đầu đinh ghim đồng thau trên mỗi điểm neo
    for (var j = 0; j < pins.length; j++) {
      var pt = pos[pins[j].id];
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.arc(pt.x + 2, pt.y + 3, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pins[j].id === selectedId ? '#f2b258' : '#c9342a';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde2c4';
      ctx.beginPath();
      ctx.arc(pt.x - 2, pt.y - 2, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     6. PHỦ VÂN CỌ LÊN TOÀN BỘ GIAO DIỆN (NÚT, GIẤY HỒ SƠ, KHUNG, ĐƯỜNG KẺ)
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

    // 1. Nền bàn điều tra tối sơn dầu (Desk grain)
    root.setProperty('--tex-desk', makeDataUrl(240, 240, function (ctx, w, h) {
      var rng = mulberry32(9001);
      ctx.fillStyle = '#0d0c0b';
      ctx.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 18) {
        bristleStroke(ctx, -10, y, w + 10, y + (rng() - 0.5) * 6, {
          color: '#171412', width: 24, alpha: 0.48, bristles: 10, rng: rng,
        });
      }
      paperTooth(ctx, w, h, false, rng);
    }));

    // 2. Nền bảng điều khiển tối (Panel brushed charcoal)
    root.setProperty('--tex-panel', makeDataUrl(220, 180, function (ctx, w, h) {
      var rng = mulberry32(9002);
      ctx.fillStyle = '#151311';
      ctx.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 20) {
        bristleStroke(ctx, -8, y, w + 8, y + (rng() - 0.5) * 5, {
          color: '#1f1b18', width: 22, alpha: 0.44, bristles: 9, rng: rng,
        });
      }
      paperTooth(ctx, w, h, false, rng);
    }));

    // 3. Nền giấy hồ sơ lưu trữ kem ngà (Archival Manila Paper)
    root.setProperty('--tex-paper', makeDataUrl(260, 260, function (ctx, w, h) {
      var rng = mulberry32(9003);
      ctx.fillStyle = '#efe6d3';
      ctx.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 22) {
        bristleStroke(ctx, -10, y, w + 10, y + (rng() - 0.5) * 4, {
          color: '#e5d8be', width: 26, alpha: 0.42, bristles: 10, rng: rng,
        });
      }
      inkWash(ctx, w * 0.8, h * 0.2, 70, 50, '#d7c39f', 0.16, 0.3, rng);
      paperTooth(ctx, w, h, true, rng);
    }));

    // 4. Nút bấm chính sơn đỏ thẫm (Crimson Brush CTA)
    root.setProperty('--tex-btn-red', makeDataUrl(220, 64, function (ctx, w, h) {
      var rng = mulberry32(9004);
      ctx.fillStyle = '#a82822';
      ctx.fillRect(0, 0, w, h);
      for (var y = 6; y < h; y += 14) {
        bristleStroke(ctx, -6, y, w + 6, y + (rng() - 0.5) * 4, {
          color: y < h * 0.5 ? '#c8372e' : '#8f201b',
          width: 22, alpha: 0.72, bristles: 12, rng: rng,
        });
      }
      knifeEdge(ctx, 4, 3, w - 4, 3, '#eb7c6c', 2, 0.35, rng);
    }));

    // 5. Nút phụ mực trầm (Ink Brush Button)
    root.setProperty('--tex-btn-ink', makeDataUrl(220, 64, function (ctx, w, h) {
      var rng = mulberry32(9005);
      ctx.fillStyle = '#1b1815';
      ctx.fillRect(0, 0, w, h);
      for (var y = 8; y < h; y += 16) {
        bristleStroke(ctx, -6, y, w + 6, y + (rng() - 0.5) * 4, {
          color: '#29241f', width: 20, alpha: 0.65, bristles: 10, rng: rng,
        });
      }
      knifeEdge(ctx, 4, 2, w - 4, 2, '#d89b4a', 1.4, 0.28, rng);
    }));

    // 6. Đường phân cách quét cọ mực & chì đỏ
    root.setProperty('--tex-divider', makeDataUrl(360, 12, function (ctx, w, h) {
      var rng = mulberry32(9006);
      ctx.clearRect(0, 0, w, h);
      bristleStroke(ctx, 0, 6, w, 6, { color: '#5b4b3b', width: 3.4, alpha: 0.55, bristles: 6, rng: rng });
      waxPencil(ctx, 0, 6, w * 0.28, 6, '#c9342a', 2, 0.75, rng);
    }));

    // 7. Con dấu khung đỏ (Archival Stamp Texture)
    root.setProperty('--tex-stamp', makeDataUrl(180, 48, function (ctx, w, h) {
      var rng = mulberry32(9007);
      ctx.clearRect(0, 0, w, h);
      waxPencil(ctx, 4, 4, w - 4, 4, '#b82d26', 2.2, 0.82, rng);
      waxPencil(ctx, 4, h - 4, w - 4, h - 4, '#b82d26', 2.2, 0.82, rng);
      waxPencil(ctx, 4, 4, 4, h - 4, '#b82d26', 2.2, 0.82, rng);
      waxPencil(ctx, w - 4, 4, w - 4, h - 4, '#b82d26', 2.2, 0.82, rng);
    }));
  }

  global.DossierArt = {
    startHeroLoop: startHeroLoop,
    paintHeroBase: paintHeroBase,
    paintEvidencePlate: paintEvidencePlate,
    paintPortrait: paintPortrait,
    paintBrandSeal: paintBrandSeal,
    paintCorkboard: paintCorkboard,
    installBrushTextures: installBrushTextures,
  };
})(typeof window !== 'undefined' ? window : globalThis);
