// Commercial-free internet radio for the guest rooms and wake-up alarms.
// Each room plays its own stream straight on its Bluesound speaker — no
// Spotify account involved, so rooms never clash with each other or with
// the owners' Spotify. All four tested on the Beach speaker, Nov 30 2026.

export type Station = { id: string; label: string; short: string; sub: string; url: string };

export const STATIONS: Station[] = [
  { id: "manao", label: "Mana'o Radio", short: "Mana'o", sub: "Maui community radio, 91.7 FM", url: "https://kmno.streamguys1.com/live" },
  { id: "rp", label: "Radio Paradise", short: "Paradise", sub: "Eclectic mix", url: "http://stream.radioparadise.com/mp3-192" },
  { id: "mellow", label: "Mellow", short: "Mellow", sub: "Radio Paradise Mellow mix", url: "http://stream.radioparadise.com/mellow-192" },
  { id: "groove", label: "Groove Salad", short: "Groove", sub: "Chilled grooves, SomaFM", url: "https://ice2.somafm.com/groovesalad-128-mp3" },
];

export const isStationUrl = (s: string) => /^https?:\/\//i.test(s);
export const stationFor = (url: string) => STATIONS.find((s) => s.url === url);
