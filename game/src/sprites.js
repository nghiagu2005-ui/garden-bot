// Canvas drawing for the farm: soil beds, crops at five growth stages,
// the watering can the player carries, and the crop beetle.
const Sprites = (() => {
  function bed(ctx, x, y, w, h, wet) {
    ctx.fillStyle = wet ? "#4a3220" : "#6e5136";
    ctx.strokeStyle = "#2e2013";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = wet ? "rgba(0,0,0,0.25)" : "rgba(0,0,0,0.15)";
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 8, y + (h / 4) * i);
      ctx.lineTo(x + w - 8, y + (h / 4) * i);
      ctx.stroke();
    }
  }

  function leaves(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + d * 6 * s, y - 4 * s, 7 * s, 3.4 * s, d * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function crop(ctx, bed, cx, cy) {
    const c = bed.crop;
    if (!c) return;
    const st = c.stage;
    if (st === 0) {
      ctx.fillStyle = "#d9c9a3";
      for (const [dx, dy] of [[-12, 4], [0, 8], [12, 3]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }
    ctx.strokeStyle = "#3f7a2e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.quadraticCurveTo(cx + 2, cy, cx, cy - 8 * st);
    ctx.stroke();
    if (st === 1) { leaves(ctx, cx, cy - 6, 0.8, "#57a639"); return; }
    leaves(ctx, cx, cy - 8 * st * 0.7, 1 + st * 0.25, "#4c9433");
    leaves(ctx, cx - 8, cy - 4 * st * 0.7, 0.8 + st * 0.2, "#57a639");
    leaves(ctx, cx + 8, cy - 5 * st * 0.7, 0.8 + st * 0.2, "#57a639");
    if (st === 3) {
      ctx.fillStyle = c.type === "pumpkin" ? "#e8912d" : c.type === "tomato" ? "#e2483a" : "#8fd14f";
      ctx.beginPath(); ctx.arc(cx, cy - 16, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    if (st === 4) {
      const fruit = c.type === "pumpkin" ? "#f39c2c" : c.type === "tomato" ? "#ff5142" : "#a5e063";
      ctx.save();
      ctx.shadowColor = "#ffe95e";
      ctx.shadowBlur = 14;
      ctx.fillStyle = fruit;
      const r = c.type === "pumpkin" ? 13 : 8;
      for (const [dx, dy] of [[-9, -12], [8, -18], [0, -6]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r * 0.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function can(ctx, x, y, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.fillStyle = "#3f8fbf";
    ctx.strokeStyle = "#25607f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-4, -14, 26, 20, 4);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(22, -8);
    ctx.lineTo(38, -16);
    ctx.lineTo(40, -11);
    ctx.lineTo(24, -2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(40, -14, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#7fc4e8";
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#25607f";
    ctx.beginPath();
    ctx.arc(9, -16, 8, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }

  function beetle(ctx, x, y, wiggle) {
    ctx.save();
    ctx.translate(x, y + Math.sin(wiggle) * 1.5);
    ctx.fillStyle = "#26221f";
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c0392b";
    ctx.beginPath(); ctx.ellipse(0, -1, 7.5, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#14100e";
    ctx.beginPath(); ctx.arc(0, -1, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-4, 1, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, 1, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#14100e";
    ctx.lineWidth = 1.6;
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(d * 8, 2); ctx.lineTo(d * 13, 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(d * 8, -2); ctx.lineTo(d * 13, -6); ctx.stroke();
    }
    ctx.restore();
  }

  return { bed, crop, can, beetle };
})();
