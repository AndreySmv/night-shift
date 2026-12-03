"use strict";

function station(canvas) {
  const c = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const rect = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  const poly = (color, ...p) => {
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath(); c.fillStyle = color; c.fill();
  };
  const line = (color, width, ...p) => {
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.lineWidth = width; c.strokeStyle = color; c.stroke();
  };
  const ellipse = (color, x, y, rx, ry) => {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = color; c.fill();
  };
  const text = (color, font, value, x, y) => { c.font = font; c.fillStyle = color; c.fillText(value, x, y); };
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  let seed = 193;
  const rand = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  const rain = Array.from({ length: 155 }, () => [rand(), rand(), rand()]);
  const paper = document.createElement("canvas");
  paper.width = W; paper.height = H;
  const pc = paper.getContext("2d");
  const grain = pc.createImageData(W, H);
  for (let i = 0; i < grain.data.length; i += 4) {
    const pale = rand() > .5 ? 220 : 15;
    grain.data.set([pale, pale, pale, rand() * 33], i);
  }
  pc.putImageData(grain, 0, 0);

  function train(t, event) {
    const offset = -1060 * (1 - smooth(t / 5)) + 1250 * smooth((t - event.departure) / 5);
    c.save(); c.translate(offset, 0);
    poly("#0c171e", -130, 142, -92, 116, 885, 116, 926, 135, 944, 161, 950, 249, -130, 249);
    poly("#315464", -130, 143, -90, 124, 883, 124, 919, 139, 932, 164, 939, 234, -130, 234);
    poly("#467183", -130, 143, -90, 124, 883, 124, 919, 139);
    rect("#284553", -130, 213, 1064, 24);
    rect("#b56d60", -130, 203, 1064, 5);
    rect("#0a141c", -130, 235, 1068, 15);
    for (const x of [70, 282, 572, 772]) {
      rect("#15262e", x - 4, 148, 112, 52);
      rect("#9e7654", x, 152, 104, 44);
      rect("#ddb17c", x, 152, 104, 4);
      poly("#cb9c6d", x + 24, 152, x + 39, 152, x + 12, 196, x, 196);
      rect("#655b50", x + 53, 152, 3, 44);
      if (x !== 282) {
        ellipse("#534a45", x + 77, 176, 7, 9);
        poly("#534a45", x + 63, 195, x + 68, 182, x + 85, 182, x + 93, 195);
      }
    }
    for (const x of [210, 424, 694]) {
      rect("#172b35", x - 4, 143, 82, 99);
      rect("#4a6871", x, 146, 74, 91);
      rect("#9d7758", x + 6, 153, 27, 38);
      rect("#9d7758", x + 41, 153, 27, 38);
      rect("#263d46", x + 35, 147, 4, 90);
    }
    const open = smooth((t - 9) / .45) * smooth((event.doorEnd - t) / .35);
    if (open > 0) {
      const gap = 74 * open;
      rect("#25323a", 461 - gap / 2, 146, gap, 91);
      rect("#a8825c", 461 - gap / 2, 146, gap, 5);
      rect("#ce9c69", 461 - gap / 2, 223, gap, 14);
    }
    rect(open > .3 ? "#ebc580" : "#df7567", 451, 134, 20, 3);
    text("#b6c0b9", "10px monospace", "07—04", 802, 225);
    ellipse("#e9ac7e", 923, 210, 5, 6);
    c.restore();
  }

  function person(x, y, phase, facing, courier, shadow, falling = 0) {
    if (shadow) poly("#10191bbd", x - 10, y + 3, x + 7, y - 2, x + 56, y + 14, x + 69, y + 23, x + 54, y + 25);
    c.save(); c.translate(x, y); c.scale(facing, 1); c.rotate(falling);
    const stride = Math.sin(phase) * (courier ? 10 : 2);
    line("#111b22", 7, -4, -22, stride - 4, -10, -stride - 4, -2);
    line("#26343c", 7, 4, -21, 5 - stride, -10, 5 + stride, -2);
    line("#9d8b75", 2, stride - 7, -1, stride - 1, -1);
    poly(courier ? "#bd6956" : "#486475", -10, -46, 8, -49, 13, -35, 8, -20, -9, -21, -13, -35);
    line(courier ? "#e09371" : "#819299", 4, -8, -42, -12, -32, -4 + stride * .7, -29);
    if (courier) {
      poly("#8d8261", 6, -40, 16, -35, 17, -23, 3, -23, 2, -34);
      line("#e6bc8b", 2, -4, -45, 10, -27);
    }
    ellipse("#b18b73", 1, -54, 7, 8);
    poly(courier ? "#6d3e37" : "#1d3844", -7, -54, -5, -63, 5, -64, 10, -56, -10, -54);
    c.restore();
  }

  return function draw(t, event) {
    rect("#16232e", 0, 0, W, H);
    rect("#273946", 0, 68, W, 79);
    for (let x = -30; x < W; x += 74) {
      rect("#1c2a35", x, 77, 53, 58);
      rect("#354752", x, 78, 51, 2);
    }
    poly("#0e1921", 0, 0, W, 0, W, 59, 0, 80);
    line("#3b4e56", 4, 0, 76, W, 56);
    line("#283941", 2, 0, 43, W, 33);
    for (const x of [23, 240, 714, 921]) {
      const y = 74 - x / 50;
      rect("#111e25", x, y, 22, 185 - y);
      rect("#40515a", x + 3, y, 3, 181 - y);
    }
    rect("#121e25", 342, 68, 242, 38);
    rect("#75807c", 342, 68, 242, 1);
    text("#e8d6a9", "700 20px system-ui", "С Е В Е Р Н А Я", 366, 94);
    text("#c37c69", "bold 11px monospace", "04", 553, 92);
    rect("#0b141a", 0, 216, W, 55);
    line("#607078", 2, 0, 251, W, 241);
    line("#3a4b54", 3, 0, 260, W, 249);
    train(t, event);

    poly("#253840", 0, 271, W, 243, W, H, 0, H);
    poly("#4c5150", 0, 270, W, 242, W, 249, 0, 279);
    line("#aa8961", 2, 0, 275, W, 247);
    for (let i = -500; i < 1450; i += 87) line("#182a32", 1, 480 + (i - 480) * .55, 257, i, 400);
    for (const y of [286, 309, 339, 382]) line("#1a2c34", 1, 0, y + 8, W, y - 10);
    for (let i = 0; i < 19; i++) {
      const [x, y, s] = rain[i];
      ellipse("#42596055", x * W, 284 + y * 111, 6 + s * 30, 1 + s * 2);
    }

    const bright = t >= 7 && t < event.lightOff && (t > 9 || Math.sin(t * 41) > -.5);
    if (bright) {
      poly("#d5a06516", 407, 60, 516, 60, 681, 329, 328, 346);
      poly("#e4b57520", 353, 266, 565, 252, 681, 329, 328, 346);
      line("#c7a67066", 2, 358, 312, 417, 309);
      line("#d9ac7577", 2, 544, 295, 602, 292);
    }
    rect("#162129", 407, 55, 109, 8);
    rect(bright ? "#ffdda0" : "#4d534e", 411, 60, 101, 3);
    rect("#e7ba8450", 103, 78, 45, 2);
    rect("#e7ba8450", 810, 64, 45, 2);
    person(398, 306, t * 1.4, 1, false, bright);
    if (t >= 3 && t < (event.saved ? Timeline.arrival + .5 : 18.5)) {
      const run = clamp((t - 3) / (Timeline.arrival - 3));
      const after = clamp((t - Timeline.arrival) / .5);
      const fail = clamp((t - 17.4) / 1.1);
      const x = 1015 - run * 550 + (event.saved ? -after * 4 : -fail * 25);
      const y = 320 - run * 38 - (event.saved ? after * 43 : -fail * 15);
      c.globalAlpha = event.saved ? 1 - smooth(after) : 1 - smooth(fail);
      person(x, y, run * 112, -1, true, bright && (t < 15.7 || t > 17.4), event.saved ? 0 : fail * 1.2);
      c.globalAlpha = 1;
    }
    poly("#15242c", 0, 352, 24, 353, 44, H, 0, H);
    rect("#112027", 18, 346, 9, 54);
    rect("#52656a", 19, 347, 2, 44);
    line("#53676d", 3, 0, 353, 77, 347, 125, 350);
    line("#122129", 5, 0, 357, 77, 351, 125, 354);
    c.beginPath();
    for (const [x, y, z] of rain) {
      const xx = (x * (W + 45) - t * (26 + z * 37) % (W + 45) + W + 45) % (W + 45);
      const yy = (y * H + t * (140 + z * 160)) % H;
      c.moveTo(xx, yy); c.lineTo(xx - 2 - z * 4, yy + 7 + z * 11);
    }
    c.strokeStyle = "#b5d2d42b"; c.lineWidth = 1; c.stroke();
    const vignette = c.createRadialGradient(W / 2, H * .48, 125, W / 2, H * .48, 545);
    vignette.addColorStop(0, "#0b151a00"); vignette.addColorStop(1, "#0710168c");
    rect(vignette, 0, 0, W, H);
    c.drawImage(paper, 0, 0);
  };
}
