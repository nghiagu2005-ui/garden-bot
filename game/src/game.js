// SUNPATCH FARM: a seven-day sprout sprint. Plant seeds with coins, keep
// the beds watered so crops grow through five stages, harvest the ripe
// ones for coins, and shoo the beetles before they eat a crop. The
// season ends after day 7; the score is every coin the farm ever earned.
const W = 960;
const H = 540;
const DAY_SECONDS = 80;
const SEASON_DAYS = 7;

const CROPS = {
  pea: { name: "Pea", cost: 5, grow: 13, value: 14, color: "#a5e063" },
  tomato: { name: "Tomato", cost: 12, grow: 24, value: 33, color: "#ff5142" },
  pumpkin: { name: "Pumpkin", cost: 30, grow: 42, value: 88, color: "#f39c2c" },
};
const SEED_KEYS = ["pea", "tomato", "pumpkin"];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Bed geometry: a 4 by 3 grid right of the seed shelf.
const BED_X = 218;
const BED_Y = 118;
const BED_W = 168;
const BED_H = 108;
const BED_GAP = 14;

class Game {
  constructor(seed) {
    this.rng = mulberry32(seed || 11);
    this.reset();
  }

  reset() {
    this.mode = "title"; // title | play | over
    this.coins = 40;
    this.earned = 0;
    this.harvested = 0;
    this.basket = { pea: 0, tomato: 0, pumpkin: 0 };
    this.day = 1;
    this.dayT = 0;
    this.water = 6;
    this.waterMax = 6;
    this.refillT = 0;
    this.selected = "pea";
    this.beds = [];
    for (let i = 0; i < 12; i++) this.beds.push({ crop: null, pest: false, pestT: 0 });
    this.pestT = 9;
    this.toast = "";
    this.toastT = 0;
    this.mouse = { x: W / 2, y: H / 2 };
    this.time = 0;
    this.best = this.best || 0;
  }

  start() {
    this.reset();
    this.mode = "play";
    Sound.dawn();
  }

  bedRect(i) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    return { x: BED_X + col * (BED_W + BED_GAP), y: BED_Y + row * (BED_H + BED_GAP), w: BED_W, h: BED_H };
  }

  click(x, y) {
    if (this.mode !== "play") { this.start(); return; }
    // Seed shelf: three packets on the left.
    for (let k = 0; k < 3; k++) {
      if (x > 24 && x < 188 && y > 140 + k * 92 && y < 140 + k * 92 + 80) {
        this.selected = SEED_KEYS[k];
        Sound.coin();
        return;
      }
    }
    for (let i = 0; i < 12; i++) {
      const r = this.bedRect(i);
      if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) continue;
      const bed = this.beds[i];
      if (bed.pest) {
        bed.pest = false;
        bed.pestT = 0;
        this.say("Beetle shooed!");
        Sound.shoo();
        return;
      }
      if (!bed.crop) {
        const c = CROPS[this.selected];
        if (this.coins < c.cost) { this.say("Not enough coins for " + c.name); return; }
        this.coins -= c.cost;
        bed.crop = { type: this.selected, stage: 0, growth: 0, water: 0.7 };
        Sound.plant();
        return;
      }
      const c = bed.crop;
      if (c.stage >= 4) {
        const v = CROPS[c.type].value;
        this.coins += v;
        this.earned += v;
        this.harvested += 1;
        this.basket[c.type] += 1;
        bed.crop = null;
        this.say("+" + v + " coins");
        Sound.harvest();
        return;
      }
      if (c.water < 0.45 && this.water >= 1) {
        this.water -= 1;
        c.water = 1;
        Sound.water();
        return;
      }
      if (c.water < 0.45) this.say("The can is empty — it refills over time");
      return;
    }
  }

  say(text) {
    this.toast = text;
    this.toastT = 1.6;
  }

  update(dt) {
    this.time += dt;
    if (this.mode !== "play") return;
    if (this.toastT > 0) this.toastT -= dt;
    this.dayT += dt;
    this.refillT += dt;
    if (this.refillT > 2.5 && this.water < this.waterMax) {
      this.water += 1;
      this.refillT = 0;
    }
    if (this.dayT >= DAY_SECONDS) {
      this.dayT = 0;
      this.day += 1;
      this.water = this.waterMax;
      if (this.day > SEASON_DAYS) {
        this.mode = "over";
        this.best = Math.max(this.best, this.earned);
        Sound.over();
        return;
      }
      this.say("Day " + this.day + " — the can is full again");
      Sound.dawn();
    }
    // Pests arrive from day 2.
    if (this.day >= 2) {
      this.pestT -= dt;
      if (this.pestT <= 0) {
        this.pestT = 11 + this.rng() * 8;
        const growing = this.beds.map((b, i) => (b.crop && !b.pest ? i : -1)).filter((i) => i >= 0);
        if (growing.length) {
          const pick = growing[Math.floor(this.rng() * growing.length)];
          this.beds[pick].pest = true;
          this.beds[pick].pestT = 7;
        }
      }
    }
    for (const bed of this.beds) {
      if (bed.pest) {
        bed.pestT -= dt;
        if (bed.pestT <= 0) {
          bed.pest = false;
          bed.crop = null;
          this.say("A beetle ate a crop!");
          Sound.wilt();
        }
      }
      const c = bed.crop;
      if (!c) continue;
      c.water = Math.max(0, c.water - dt * 0.016);
      if (c.water > 0.05 && c.stage < 4) {
        c.growth += dt / CROPS[c.type].grow;
        while (c.growth >= 1 && c.stage < 4) {
          c.growth -= 1;
          c.stage += 1;
          if (c.stage === 4) Sound.coin();
        }
      }
    }
  }

  draw(ctx) {
    ctx.fillStyle = "#1d3016";
    ctx.fillRect(0, 0, W, H);
    // Sun arc for the day, travelling the sky strip above the beds.
    const sunA = (this.dayT / DAY_SECONDS) * Math.PI;
    const sunX = 250 + (this.dayT / DAY_SECONDS) * (W - 320);
    const sunY = 96 - Math.sin(sunA) * 26;
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.arc(sunX, sunY, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#87b96a";
    ctx.fillRect(0, H - 26, W, 26);
    this.drawHud(ctx);
    this.drawShelf(ctx);
    for (let i = 0; i < 12; i++) {
      const r = this.bedRect(i);
      const bed = this.beds[i];
      Sprites.bed(ctx, r.x, r.y, r.w, r.h, bed.crop ? bed.crop.water > 0.45 : false);
      if (bed.crop) {
        Sprites.crop(ctx, bed, r.x + r.w / 2, r.y + r.h / 2 + 8);
        if (bed.crop.water < 0.45 && bed.crop.stage < 4) {
          ctx.fillStyle = "#7fc4e8";
          ctx.font = "bold 17px 'Segoe UI', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("💧 dry", r.x + r.w / 2, r.y + 20);
        }
        if (bed.crop.stage >= 4) {
          ctx.fillStyle = "#ffe95e";
          ctx.font = "bold 15px 'Segoe UI', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("HARVEST!", r.x + r.w / 2, r.y + 20);
        }
      }
      if (bed.pest) Sprites.beetle(ctx, r.x + r.w - 26, r.y + 24, this.time * 6);
    }
    if (this.toastT > 0) {
      ctx.fillStyle = "rgba(10,16,8,0.8)";
      ctx.beginPath(); ctx.roundRect(W / 2 - 170, 64, 340, 34, 8); ctx.fill();
      ctx.fillStyle = "#ffe95e";
      ctx.font = "bold 17px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(this.toast, W / 2, 87);
    }
    if (this.mode === "play") {
      const hover = this.hoverBed();
      Sprites.can(ctx, this.mouse.x + 16, this.mouse.y + 20, hover && hover.crop && hover.crop.water < 0.45 ? 0.5 : 0.08);
    }
    if (this.mode === "title") this.drawTitle(ctx);
    if (this.mode === "over") this.drawOver(ctx);
  }

  hoverBed() {
    for (let i = 0; i < 12; i++) {
      const r = this.bedRect(i);
      if (this.mouse.x >= r.x && this.mouse.x <= r.x + r.w && this.mouse.y >= r.y && this.mouse.y <= r.y + r.h) return this.beds[i];
    }
    return null;
  }

  drawHud(ctx) {
    ctx.fillStyle = "rgba(8,14,6,0.88)";
    ctx.fillRect(0, 0, W, 46);
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffe95e";
    ctx.font = "bold 22px 'Segoe UI', sans-serif";
    ctx.fillText("COINS " + this.coins, 18, 31);
    ctx.fillStyle = "#9db98d";
    ctx.font = "15px 'Segoe UI', sans-serif";
    ctx.fillText("earned " + this.earned, 170, 31);
    // Season calendar: seven day pips in the middle.
    ctx.textAlign = "center";
    ctx.fillStyle = "#e8f6ff";
    ctx.font = "bold 19px 'Segoe UI', sans-serif";
    ctx.fillText("DAY " + Math.min(this.day, SEASON_DAYS) + " / " + SEASON_DAYS, W / 2, 24);
    for (let d = 0; d < SEASON_DAYS; d++) {
      ctx.fillStyle = d < this.day - 1 ? "#57a639" : d === this.day - 1 ? "#ffd94d" : "#3a4a33";
      ctx.beginPath();
      ctx.arc(W / 2 - 48 + d * 16, 38, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = "right";
    ctx.fillStyle = "#7fc4e8";
    ctx.font = "bold 20px 'Segoe UI', sans-serif";
    ctx.fillText("💧 × " + this.water, W - 18, 31);
    ctx.fillStyle = "#5f7396";
    ctx.font = "13px 'Segoe UI', sans-serif";
    ctx.fillText("WATER", W - 76, 31);
  }

  drawShelf(ctx) {
    ctx.fillStyle = "rgba(8,14,6,0.55)";
    ctx.beginPath(); ctx.roundRect(14, 104, 184, 408, 10); ctx.fill();
    ctx.fillStyle = "#e8f6ff";
    ctx.font = "bold 16px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("SEED SHELF", 26, 130);
    for (let k = 0; k < 3; k++) {
      const key = SEED_KEYS[k];
      const c = CROPS[key];
      const y = 140 + k * 92;
      ctx.fillStyle = this.selected === key ? "rgba(255,217,77,0.22)" : "rgba(255,255,255,0.05)";
      ctx.strokeStyle = this.selected === key ? "#ffd94d" : "rgba(255,255,255,0.12)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(24, y, 164, 80, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.color;
      ctx.beginPath(); ctx.arc(52, y + 34, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e8f6ff";
      ctx.font = "bold 17px 'Segoe UI', sans-serif";
      ctx.fillText(c.name, 74, y + 30);
      ctx.fillStyle = "#9db98d";
      ctx.font = "14px 'Segoe UI', sans-serif";
      ctx.fillText("cost " + c.cost + " · sells " + c.value, 74, y + 52);
      ctx.fillText("key " + (k + 1), 26, y + 72);
    }
    ctx.fillStyle = "#e8f6ff";
    ctx.font = "bold 16px 'Segoe UI', sans-serif";
    ctx.fillText("HARVEST BASKET", 26, 428);
    ctx.fillStyle = "#9db98d";
    ctx.font = "15px 'Segoe UI', sans-serif";
    ctx.fillText("Pea × " + this.basket.pea, 26, 454);
    ctx.fillText("Tomato × " + this.basket.tomato, 26, 476);
    ctx.fillText("Pumpkin × " + this.basket.pumpkin, 26, 498);
  }

  drawTitle(ctx) {
    ctx.fillStyle = "rgba(6,10,4,0.6)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#a5e063";
    ctx.font = "bold 68px 'Segoe UI', sans-serif";
    ctx.fillText("SUNPATCH FARM", W / 2, 180);
    ctx.fillStyle = "#e8f6ff";
    ctx.font = "23px 'Segoe UI', sans-serif";
    ctx.fillText("Seven days, twelve beds, one watering can.", W / 2, 238);
    ctx.fillText("Plant, water, harvest — and mind the beetles.", W / 2, 272);
    ctx.fillStyle = "#ffd94d";
    ctx.font = "bold 25px 'Segoe UI', sans-serif";
    ctx.fillText("CLICK OR PRESS ENTER TO START THE SEASON", W / 2, 350);
  }

  drawOver(ctx) {
    ctx.fillStyle = "rgba(6,10,4,0.74)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#a5e063";
    ctx.font = "bold 58px 'Segoe UI', sans-serif";
    ctx.fillText("SEASON OVER", W / 2, 190);
    ctx.fillStyle = "#e8f6ff";
    ctx.font = "29px 'Segoe UI', sans-serif";
    ctx.fillText("COINS EARNED  " + this.earned, W / 2, 256);
    ctx.fillStyle = "#ffd94d";
    ctx.font = "22px 'Segoe UI', sans-serif";
    ctx.fillText("CROPS HARVESTED  " + this.harvested + "   ·   BEST SEASON  " + this.best, W / 2, 296);
    ctx.fillStyle = "#7fc4e8";
    ctx.font = "bold 23px 'Segoe UI', sans-serif";
    ctx.fillText("CLICK OR PRESS ENTER FOR A NEW SEASON", W / 2, 368);
  }
}
