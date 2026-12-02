// Boot, mouse input and the frame loop. Screenshot presets for the
// maker: ?shot=farm shows day 3 with beds at every growth stage and the
// can in hand, ?shot=pest shows a beetle on a ripe tomato, ?shot=over
// shows the season-over screen.
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const game = new Game(11);

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
}
canvas.addEventListener("mousemove", (e) => { game.mouse = toGame(e); });
canvas.addEventListener("mousedown", (e) => {
  Sound.unlock();
  const p = toGame(e);
  game.mouse = p;
  game.click(p.x, p.y);
});
window.addEventListener("keydown", (e) => {
  if (e.key === "1") game.selected = "pea";
  if (e.key === "2") game.selected = "tomato";
  if (e.key === "3") game.selected = "pumpkin";
  if (e.key === "Enter" && game.mode !== "play") { Sound.unlock(); game.start(); }
});

function plantAt(i, type, stage, water) {
  game.beds[i].crop = { type, stage, growth: 0.3, water };
}
function preset(kind) {
  game.start();
  if (kind === "farm") {
    game.day = 3;
    game.coins = 268;
    game.earned = 320;
    game.basket = { pea: 4, tomato: 2, pumpkin: 0 };
    game.harvested = 6;
    plantAt(0, "tomato", 4, 0.8);
    plantAt(1, "pea", 2, 0.3);
    plantAt(2, "pumpkin", 1, 0.9);
    plantAt(3, "pea", 4, 0.7);
    plantAt(5, "tomato", 3, 0.25);
    plantAt(6, "pea", 0, 0.7);
    plantAt(8, "pumpkin", 2, 0.55);
    plantAt(9, "tomato", 1, 0.85);
    game.mouse = { x: 218 + 1 * 182 + 84, y: 118 + 0 * 122 + 54 };
    game.dayT = 34;
  } else if (kind === "pest") {
    game.day = 5;
    game.coins = 412;
    game.earned = 690;
    game.basket = { pea: 6, tomato: 5, pumpkin: 1 };
    game.harvested = 12;
    plantAt(0, "pumpkin", 4, 0.8);
    plantAt(1, "tomato", 4, 0.75);
    plantAt(2, "pea", 3, 0.5);
    plantAt(4, "tomato", 2, 0.3);
    plantAt(7, "pea", 4, 0.9);
    plantAt(10, "pumpkin", 3, 0.6);
    game.beds[1].pest = true;
    game.beds[1].pestT = 5;
    game.mouse = { x: 218 + 1 * 182 + 120, y: 118 + 0 * 122 + 20 };
    game.dayT = 51;
    game.say("A beetle! Click it before it eats the tomato!");
    game.toastT = 99;
  } else if (kind === "over") {
    game.earned = 812;
    game.best = 812;
    game.harvested = 23;
    game.basket = { pea: 11, tomato: 8, pumpkin: 4 };
    game.coins = 356;
    game.day = 8;
    game.mode = "over";
  }
}

const shot = params.get("shot");
if (shot) {
  preset(shot);
  game.draw(ctx);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt);
    game.draw(ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
