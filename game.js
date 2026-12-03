"use strict";

(() => {
  const { duration, tracks, initial, transfer, events, arrival, clueVisible } = Timeline;
  const $ = id => document.getElementById(id);
  const draw = station($("scene"));
  const scrub = $("scrub");
  let values = [...initial], time = 0, donor = 0, original = false;
  let saved = false, found = false, playing = false, last = 0, raf = 0;
  let drag = null, sound = null, listening = false;
  const display = t => t.toFixed(1).replace(".", ",");
  const note = message => { $("feedback").textContent = message; };
  const current = () => events(original ? initial : values);

  const rows = tracks.map((track, i) => {
    const row = document.createElement("div");
    row.className = "track";
    row.innerHTML = `<button type="button" class="track-name"></button>
      <div class="lane"><div class="clip"><span></span><button type="button" class="grip" tabindex="-1" aria-hidden="true">⋮</button></div><i class="needle"></i></div>
      <div class="adjust"><button type="button">−</button><button type="button">+</button></div>`;
    const [name, grip, minus, plus] = row.querySelectorAll("button");
    const lane = row.querySelector(".lane");
    const clip = row.querySelector(".clip");
    const length = clip.querySelector("span");
    const needle = row.querySelector(".needle");
    name.textContent = track.name;
    name.setAttribute("aria-label", `Назначить донором: ${track.name}`);
    for (const [button, delta] of [[minus, -.5], [plus, .5]]) {
      button.setAttribute("aria-label", `${track.name}: ${delta < 0 ? "убрать" : "добавить"} полсекунды`);
      button.addEventListener("click", () => change(i, delta));
    }
    name.addEventListener("click", () => { donor = i; renderTracks(); });
    clip.style.setProperty("--clip", track.color);
    clip.style.left = `${track.start / duration * 100}%`;
    grip.addEventListener("pointerdown", e => {
      if (e.button !== 0 || drag || original || donor === i) return;
      pause();
      drag = { start: e.clientX, before: [...values], pointer: e.pointerId, donor, time };
      grip.setPointerCapture(e.pointerId);
    });
    grip.addEventListener("pointermove", e => {
      if (drag?.pointer !== e.pointerId) return;
      const delta = (e.clientX - drag.start) * duration / lane.clientWidth;
      const next = transfer(drag.before, i, drag.donor, delta);
      if (next[i] === values[i]) return;
      values = next;
      seek(tracks[i].start + values[i]);
      renderTracks();
    });
    const endDrag = e => {
      if (drag?.pointer === e.pointerId) drag = null;
    };
    grip.addEventListener("pointerup", endDrag);
    grip.addEventListener("lostpointercapture", endDrag);
    grip.addEventListener("pointercancel", e => {
      if (drag?.pointer !== e.pointerId) return;
      values = drag.before;
      seek(drag.time);
      drag = null;
      renderTracks();
    });
    $("tracks").append(row);
    return { name, grip, minus, plus, clip, length, needle };
  });

  function renderTracks() {
    const active = original ? initial : values;
    rows.forEach(({ name, grip, minus, plus, clip, length }, i) => {
      name.disabled = original;
      name.setAttribute("aria-pressed", String(!original && donor === i));
      clip.style.width = `${active[i] / duration * 100}%`;
      length.textContent = display(active[i]);
      clip.title = `${tracks[i].name}: ${display(active[i])} с`;
      grip.disabled = original || donor === i;
      minus.disabled = original || transfer(values, i, donor, -.5)[i] === values[i];
      plus.disabled = original || transfer(values, i, donor, .5)[i] === values[i];
    });
    $("editor-guide").textContent = original
      ? "Исходная запись · дорожки заблокированы"
      : `Донор: ${tracks[donor].name}. Потяни край другой дорожки, чтобы обменять секунды.`;
    $("reset").disabled = original || values.every((v, i) => v === initial[i]);
    $("edit").setAttribute("aria-pressed", String(!original));
    $("original").setAttribute("aria-pressed", String(original));
    $("camera-mode").textContent = original ? "ИСХОДНИК" : "МОНТАЖ";
  }

  function renderFrame() {
    const event = current();
    draw(time, event);
    scrub.value = time;
    const seconds = time.toFixed(1).padStart(4, "0");
    $("frame").textContent = `00:${seconds}`;
    $("hotspot").hidden = !clueVisible(time, original, saved, found);
    rows.forEach(({ needle }) => { needle.style.left = `${time / duration * 100}%`; });
    updateAudio(event);
  }

  function seek(t) {
    time = Math.max(0, Math.min(duration, t));
    renderFrame();
  }

  function change(index, delta) {
    if (original) return;
    pause();
    values = transfer(values, index, donor, delta);
    seek(tracks[index].start + values[index]);
    renderTracks();
  }

  function report() {
    const event = current();
    if (original) {
      note(saved && !found
        ? "Найди курьера в исходнике перед дверями (около 16,5 с). Сравни пол под его ногами с полом под ногами пассажира."
        : "В исходнике двери закрываются раньше, чем курьер подбегает.");
    } else if (event.saved) {
      saved = true;
      $("rescue-card").classList.add("done");
      $("rescue-state").textContent = "Зафиксировано: курьер вошёл в вагон.";
      if (!found) {
        $("clue-state").textContent = "Сравни кадр около 16,5 с с исходником.";
        note("Курьер спасён. Но архив отметил странность в исходном кадре на 16,5 с. Переключись на «Исходник» и осмотри его.");
      }
    } else {
      note(event.departure < arrival + .5
        ? "Поезд трогается слишком рано. Оставь больше времени на стоянку."
        : "Двери закрываются слишком рано. Курьер добегает на 16,8 с: оставь ещё полсекунды на посадку.");
    }
  }

  function tick(now) {
    const previous = time;
    const next = time + (now - last) / 1000;
    last = now;
    seek(next);
    if (previous < 18.5 && time >= 18.5) report();
    if (time >= duration) pause();
    else raf = requestAnimationFrame(tick);
  }

  function pause() {
    cancelAnimationFrame(raf);
    playing = false;
    $("play").textContent = "▶ Смотреть";
    if (sound) updateAudio(current());
  }

  function toggle() {
    if (playing) return pause();
    if (time >= duration || time >= 18.5 && !original) seek(0);
    playing = true;
    $("play").textContent = "Ⅱ Пауза";
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function mode(value) {
    pause();
    original = value;
    renderTracks();
    renderFrame();
  }

  function updateAudio(event) {
    if (!sound) return;
    const { ctx, rainVolume, trainVolume, engine, bellVolume } = sound;
    const audible = listening && playing;
    const motion = time < 5 ? time / 5 : Math.max(0, 1 - Math.abs(time - event.departure - 1.8) / 2.7);
    rainVolume.gain.setTargetAtTime(audible ? .19 : 0, ctx.currentTime, .06);
    trainVolume.gain.setTargetAtTime(audible ? .016 + motion * .075 : 0, ctx.currentTime, .06);
    engine.frequency.setTargetAtTime(29 + motion * 44, ctx.currentTime, .08);
    const warning = time > event.doorEnd - .85 && time < event.doorEnd && Math.sin(time * 32) > 0;
    bellVolume.gain.setTargetAtTime(audible && warning ? .065 : 0, ctx.currentTime, .02);
  }

  async function toggleAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return note("Этот браузер не поддерживает звук. Играть можно без него.");
    try {
      if (!sound) {
        const ctx = new Audio();
        const gain = () => {
          const node = ctx.createGain();
          node.gain.value = 0;
          node.connect(ctx.destination);
          return node;
        };
        const oscillator = (type, frequency, volume) => {
          const node = ctx.createOscillator();
          node.type = type; node.frequency.value = frequency; node.connect(volume); node.start();
          return node;
        };
        const rain = ctx.createBufferSource();
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        rain.buffer = buffer; rain.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass"; filter.frequency.value = 1150;
        const rainVolume = gain(), trainVolume = gain(), bellVolume = gain();
        rain.connect(filter).connect(rainVolume); rain.start();
        const engine = oscillator("triangle", 35, trainVolume);
        oscillator("sine", 650, bellVolume);
        sound = { ctx, rainVolume, trainVolume, bellVolume, engine };
      }
      if (!listening) await sound.ctx.resume();
      listening = !listening;
      $("audio").textContent = `Звук: ${listening ? "вкл." : "выкл."}`;
      $("audio").setAttribute("aria-pressed", String(listening));
      updateAudio(current());
    } catch {
      note("Не удалось включить звук. Монтаж работает без него.");
    }
  }

  $("audio").addEventListener("click", toggleAudio);
  $("play").addEventListener("click", toggle);
  $("rewind").addEventListener("click", () => { pause(); seek(0); });
  $("edit").addEventListener("click", () => mode(false));
  $("original").addEventListener("click", () => mode(true));
  scrub.addEventListener("input", () => { pause(); seek(Number(scrub.value)); });
  $("reset").addEventListener("click", () => {
    pause(); values = [...initial]; donor = 0; seek(0); renderTracks();
    note("Вернул исходные длительности. Уже зафиксированные находки останутся в журнале.");
  });
  $("hint").addEventListener("click", () => {
    if (found) note("Дело закрыто. Можно вернуться к монтажу и попробовать другой способ спасения.");
    else if (saved) {
      mode(true);
      seek(16.5);
      $("hotspot").focus();
      note("Посмотри вниз: пассажир под лампой отбрасывает тень. А курьер?");
    } else note("Выбери «Свет» донором. Добавь к дверям 4,5 с, не трогая стоянку. Перемотай в начало и проверь монтаж.");
  });
  $("hotspot").addEventListener("click", () => {
    if (!clueVisible(time, original, saved, found)) return;
    pause();
    found = true;
    $("clue-card").classList.add("done");
    $("clue-state").textContent = "Зафиксировано: у курьера не было тени.";
    note("Дело закрыто. Курьер прошёл мимо горящей лампы, но тень осталась только у пассажира. Кого ты посадил в последний поезд?");
    renderFrame();
    $("hint").focus();
  });
  document.addEventListener("keydown", e => {
    if (e.target.closest("button, input") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === "Space") { e.preventDefault(); toggle(); }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault(); pause(); seek(time + (e.key === "ArrowLeft" ? -.1 : .1));
    }
  });
  renderTracks();
  renderFrame();
})();
