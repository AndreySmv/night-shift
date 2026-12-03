"use strict";

const Timeline = (() => {
  const duration = 30;
  const step = 0.5;
  const tracks = [
    { name: "Свет", start: 7, initial: 12, min: 2, color: "#775539" },
    { name: "Двери", start: 9, initial: 4, min: 1, color: "#86505a" },
    { name: "Стоянка", start: 5, initial: 14, min: 3, color: "#33626b" }
  ];
  const initial = Object.freeze(tracks.map(track => track.initial));
  const arrival = 16.8;
  const transfer = (values, target, donor, delta) => {
    if (target === donor) return [...values];
    const min = i => tracks[i].min;
    const room = i => duration - tracks[i].start - values[i];
    const low = -Math.min(values[target] - min(target), room(donor));
    const high = Math.min(values[donor] - min(donor), room(target));
    const shift = Math.min(high, Math.max(low, Math.round(delta / step) * step));
    return values.map((value, i) => value + (i === target ? shift : i === donor ? -shift : 0));
  };
  const events = values => {
    const departure = tracks[2].start + values[2];
    const lightOff = tracks[0].start + values[0];
    const doorEnd = Math.min(tracks[1].start + values[1], departure);
    return { departure, lightOff, doorEnd, saved: doorEnd >= arrival + 0.5 };
  };
  const clueVisible = (time, original, saved, found) =>
    original && saved && !found && time >= 15.7 && time <= 17.4;
  return { duration, step, tracks, initial, arrival, transfer, events, clueVisible };
})();

if (typeof module !== "undefined") module.exports = Timeline;
