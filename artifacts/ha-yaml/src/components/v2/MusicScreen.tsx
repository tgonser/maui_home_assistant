import { useEffect, useMemo, useRef, useState } from "react";
import { haCall, haCallService, haWsBatch, type HAState } from "@/lib/ha";
import { planSpotify, playlistLabel, spotifyEntity, wallPlaylists, type Playlist } from "@/lib/spotify";
import { usePlaylists } from "./usePlaylists";
import { describeNowPlaying, effectivePlayer, groupFor, musicGroups, MUSIC_SECTIONS, pickLeader, PLAYER_NAMES, roomsToTame, settleVolume, START_VOLUME } from "@/lib/music";

// Music: pick rooms on the left, control them on the right. Tapping a room
// picks its whole group; picking rooms from different groups offers
// "Play together". Source, play/pause and volumes act on the picked rooms.

const COLORS = ["#0E5A6B", "#B07800", "#7A2E14", "#2E6B3A", "#5B4B8A", "#8A6A00"];
const call = (service: string, data: Record<string, unknown>) => haCallService("media_player", service, data);
// Great Room TV = the Bluesound Hub "Great Room TV" (192.168.1.103, not in
// HA), optical input. Any player can play it with this URL, as BluOS does.
const TV_URL = "Hub://192.168.1.103:11000/input2";
const TV_LABEL = "Great Room TV";
// − / + volume buttons move this much (T2: sliders too coarse).
const VOL_STEP = 3;
// Turn down any of these rooms that would start loud (see roomsToTame).
const tame = async (states: Map<string, HAState>, ids: string[]) => {
  for (const id of roomsToTame(states, ids)) await call("volume_set", { entity_id: id, volume_level: START_VOLUME });
};

export function MusicScreen({ states }: { states: Map<string, HAState> }) {
  const groups = useMemo(() => musicGroups(states), [states]);
  const groupColor = useMemo(() => {
    const m = new Map<string, string>();
    groups.filter((g) => g.members.length > 1).forEach((g, i) => g.members.forEach((id) => m.set(id, COLORS[i % COLORS.length])));
    return m;
  }, [groups]);
  const [picked, setPicked] = useState<string[]>([]);

  // First visit: pick whatever is playing so the controls are useful at once.
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current || groups.length === 0) return;
    didInit.current = true;
    const playing = groups.find((g) => states.get(g.leader)?.state === "playing");
    if (playing) setPicked(playing.members);
  }, [groups, states]);

  const toggle = (id: string) => {
    const unit = groupFor(groups, id)?.members ?? [id];
    setPicked((p) => (p.includes(id) ? p.filter((x) => !unit.includes(x)) : [...p, ...unit.filter((x) => !p.includes(x))]));
  };

  return (
    <div className="v2-music">
      <section className="v2-card v2-music-rooms" aria-label="Rooms">
        <div className="v2-sec-head">
          <span className="v2-h">Rooms</span>
          <span className="v2-muted">{picked.length ? `${picked.length} picked` : "Tap rooms to control them"}</span>
        </div>
        {MUSIC_SECTIONS.map((sec) => (
          <div key={sec.title} className="v2-music-sec">
            <div className="v2-cap">{sec.title}</div>
            <div className="v2-music-grid">
              {sec.players.filter(([id]) => states.has(id)).map(([id, name]) => {
                const own = states.get(id)!;
                const eff = effectivePlayer(states, id);
                const st = eff.st ?? own;
                const on = picked.includes(id);
                const np = describeNowPlaying(st);
                const vol = Math.round(Number(own.attributes.volume_level ?? 0) * 100);
                const color = groupColor.get(id);
                return (
                  <button key={id} type="button" aria-pressed={on} className={`v2-mtile${on ? " on" : ""}${st.state === "playing" ? " playing" : ""}`} onClick={() => toggle(id)} disabled={own.state === "unavailable"}>
                    <span className="v2-mtile-top">
                      <span className="v2-mtile-name">{name}</span>
                      {color && <span className="v2-gdot" style={{ background: color }} title="Grouped" />}
                    </span>
                    <span className="v2-mtile-sub">{own.state === "unavailable" ? "Offline" : st.state === "playing" ? `♪ ${eff.followsName ? `with ${eff.followsName}` : np.title}` : st.state === "paused" ? "Paused" : "Idle"}</span>
                    <span className="v2-mtile-vol"><i style={{ width: `${vol}%` }} /></span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>
      <Control states={states} picked={picked} setPicked={setPicked} />
    </div>
  );
}

function Control({ states, picked, setPicked }: { states: Map<string, HAState>; picked: string[]; setPicked: (p: string[]) => void }) {
  const groups = musicGroups(states);
  const [vols, setVols] = useState<Record<string, number>>({});
  const timers = useRef<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  // BluOS reports changes back to HA slowly, so the Wall shows what you just
  // asked for until HA catches up (or 10 s pass). T2, Dec 25: "big lag".
  const [pend, setPend] = useState<{ playing?: boolean; source?: string; until: number } | null>(null);
  useEffect(() => {
    // Drop volume overrides once HA reports the same value (or they're old).
    const stale = Object.entries(vols).filter(([id, v]) => Math.abs(Math.round(Number(states.get(id)?.attributes.volume_level ?? -1) * 100) - v) <= 2);
    if (stale.length) setVols((p) => { const n = { ...p }; for (const [id] of stale) delete n[id]; return n; });
  }, [states, vols]);
  useEffect(() => {
    if (!pend) return;
    const t = window.setTimeout(() => setPend(null), Math.max(0, pend.until - Date.now()));
    return () => window.clearTimeout(t);
  }, [pend]);

  if (picked.length === 0) {
    const playing = groups.filter((g) => states.get(g.leader)?.state === "playing");
    return (
      <section className="v2-card v2-music-ctl v2-center">
        <div className="v2-h">Pick a room to start</div>
        <p className="v2-muted">{playing.length ? `Playing now: ${playing.map((g) => g.members.map((m) => PLAYER_NAMES.get(m)).join(" + ")).join(" · ")}` : "Nothing is playing in the house."}</p>
        <p className="v2-muted">To play Spotify, start it on a phone and choose a room — it shows up here and you can spread it to other rooms.</p>
      </section>
    );
  }

  const unitsTouched = new Set(picked.map((id) => groupFor(groups, id)?.leader ?? id));
  const together = unitsTouched.size === 1 && picked.length > 1;
  const leader = together ? groupFor(groups, picked[0])!.leader : pickLeader(states, picked)!;
  const lst = states.get(leader);
  const np = describeNowPlaying(lst);
  // Speakers' own wired inputs aren't used (only the TV, which has its own
  // button) — hide them (T2, Dec 25). Spotify, Bluetooth etc. stay.
  const spotifyLeader = groups.find((g) => { const st = states.get(g.leader); return st?.state === "playing" && String(st.attributes.source ?? "") === "Spotify"; })?.leader;
  const sources = ((lst?.attributes.source_list as string[] | undefined) ?? []).filter((x) => !/analog|optical|hdmi|\barc\b|usb|coax|phono/i.test(x));
  const realSource = lst?.attributes.source as string | undefined;
  const realPlaying = lst?.state === "playing";
  const live = pend && Date.now() < pend.until ? pend : null;
  const source = live?.source !== undefined && live.source !== realSource ? live.source : realSource;
  const playing = live?.playing !== undefined && live.playing !== realPlaying ? live.playing : realPlaying;
  const names = picked.map((id) => PLAYER_NAMES.get(id) ?? id);

  const volOf = (id: string) => vols[id] ?? Math.round(Number(states.get(id)?.attributes.volume_level ?? 0) * 100);
  const sendVol = (id: string, v: number) => {
    setVols((p) => ({ ...p, [id]: v }));
    window.clearTimeout(timers.current[id]);
    timers.current[id] = window.setTimeout(async () => {
      await call("volume_set", { entity_id: id, volume_level: v / 100 });
      // Fallback: forget the override after 10 s even if HA never confirms.
      window.setTimeout(() => setVols((p) => { if (p[id] !== v) return p; const n = { ...p }; delete n[id]; return n; }), 10_000);
    }, 150);
  };
  const avg = Math.round(picked.reduce((a, id) => a + volOf(id), 0) / picked.length);
  const setAll = (target: number) => {
    const d = target - avg;
    picked.forEach((id) => sendVol(id, Math.max(0, Math.min(100, volOf(id) + d))));
  };
  const act = async (fn: () => Promise<unknown>) => { setBusy(true); await fn(); setBusy(false); };
  // Picking several rooms and then choosing a source or Play means "play
  // this everywhere I picked", so group them first.
  const groupPicked = async () => {
    if (together || picked.length < 2) return;
    const others = picked.filter((id) => id !== leader);
    for (const id of others) if ((groupFor(groups, id)?.members.length ?? 1) > 1) await call("unjoin", { entity_id: id });
    await call("join", { entity_id: leader, group_members: others });
  };

  return (
    <section className="v2-card v2-music-ctl" aria-label="Controls for picked rooms">
      <div className="v2-sec-head">
        <span className="v2-h">{names.length > 3 ? `${names.slice(0, 3).join(", ")} + ${names.length - 3}` : names.join(" + ")}</span>
        <button type="button" className="v2-mini" onClick={() => setPicked([])}>Clear</button>
      </div>

      {!together && picked.length > 1 && (
        <button type="button" className="v2-btn v2-primary v2-wide" disabled={busy} onClick={() => act(async () => {
          const others = picked.filter((id) => id !== leader);
          for (const id of others) if ((groupFor(groups, id)?.members.length ?? 1) > 1) await call("unjoin", { entity_id: id });
          await call("join", { entity_id: leader, group_members: others });
        })}>
          Play together in {picked.length} rooms{lst?.state === "playing" ? ` (from ${PLAYER_NAMES.get(leader)})` : ""} — or just pick a source
        </button>
      )}

      <div className="v2-np">
        <div className="v2-np-title">{np.title}</div>
        <div className="v2-muted">{np.sub}{(() => {
          // When Spotify is the source, name the playlist (from the Spotify entity).
          const sp = spotifyEntity(states);
          const pl = sp?.state === "playing" && /spotify/i.test(np.sub) ? String(sp.attributes.media_playlist ?? "") : "";
          return pl ? ` · from your "${playlistLabel(pl)}" playlist` : "";
        })()}</div>
      </div>

      <div className="v2-transport">
        <button type="button" className="v2-round" aria-label="Previous" disabled={busy} onClick={() => act(() => call("media_previous_track", { entity_id: leader }))}>⏮</button>
        <button type="button" className="v2-round v2-round-big" aria-label={playing ? "Pause" : "Play"} disabled={busy} onClick={() => { const want = !playing; setPend({ playing: want, until: Date.now() + 10_000 }); void act(async () => { if (want) { await groupPicked(); await tame(states, [leader, ...picked]); } await call(want ? "media_play" : "media_pause", { entity_id: leader }); }); }}>{playing ? "⏸" : "▶"}</button>
        <button type="button" className="v2-round" aria-label="Next" disabled={busy} onClick={() => act(() => call("media_next_track", { entity_id: leader }))}>⏭</button>
      </div>

      {(
        <div className="v2-sources" role="group" aria-label="Source">
          {(() => {
            // "Great Room TV" works like the BluOS app: every picked room plays
            // the TV Hub's optical input directly (T2, Dec 25).
            const onTv = String(lst?.attributes.source ?? "") === "Hub" && /great room tv/i.test(String(lst?.attributes.media_artist ?? ""));
            const tvOn = live?.source === TV_LABEL ? true : onTv;
            return (
              <button type="button" aria-pressed={tvOn} className={tvOn ? "on" : ""} disabled={busy} onClick={() => {
                setPend({ source: TV_LABEL, playing: true, until: Date.now() + 10_000 });
                void act(async () => {
                  for (const id of picked) if ((groupFor(groups, id)?.members.length ?? 1) > 1) await call("unjoin", { entity_id: id });
                  await tame(states, picked);
                  await Promise.all(picked.map((id) => call("play_media", { entity_id: id, media_content_id: TV_URL, media_content_type: "music" })));
                });
              }}>📺 {TV_LABEL}</button>
            );
          })()}
          {(spotifyLeader && !sources.includes("Spotify") ? [...sources, "Spotify"] : sources).map((s) => {
            // One Spotify account plays one stream: if Spotify is already
            // playing in another room, picked rooms join it (T2, Dec 25)
            // instead of taking the music away from that room.
            const joinSpotify = s === "Spotify" && spotifyLeader && !picked.includes(spotifyLeader);
            const withIt = joinSpotify && picked.every((id) => groupFor(groups, id)?.leader === spotifyLeader);
            return (
              <button key={s} type="button" aria-pressed={s === source || !!withIt} className={s === source || withIt ? "on" : ""} disabled={busy} onClick={() => {
                // Tapping the source that's already on does nothing (T2, Dec 25).
                if (withIt || (s === source && playing)) return;
                setPend({ source: s, playing: true, until: Date.now() + 10_000 });
                void act(async () => {
                  if (joinSpotify) {
                    const join = picked.filter((id) => groupFor(groups, id)?.leader !== spotifyLeader);
                    for (const id of join) if ((groupFor(groups, id)?.members.length ?? 1) > 1) await call("unjoin", { entity_id: id });
                    await tame(states, join);
                    if (join.length) await call("join", { entity_id: spotifyLeader, group_members: join });
                    return;
                  }
                  await groupPicked(); if (!playing) await tame(states, [leader, ...picked]); await call("select_source", { entity_id: leader, source: s });
                });
              }}>{withIt ? `Spotify · with ${PLAYER_NAMES.get(spotifyLeader!) ?? "it"}` : joinSpotify ? `Spotify · join ${PLAYER_NAMES.get(spotifyLeader!) ?? "it"}` : s}</button>
            );
          })}
        </div>
      )}

      <SpotifyPlaylists states={states} picked={picked} groups={groups} />
      {!sources.includes("Spotify") && (
        <div className="v2-tip v2-tip-quiet">
          No Spotify right now: Spotify only shows up while a phone is connected to a speaker. Start it from a phone (tap the speaker icon in Spotify and pick a room) — then you can spread it to other rooms here. Favourites saved as presets in the BluOS app will appear here as one-tap buttons.
        </div>
      )}
      <div className="v2-vols">
        {picked.length > 1 && (
          <label className="v2-vol v2-vol-all">
            <span>All picked</span>
            <button type="button" className="v2-mini v2-step" aria-label="All picked quieter" onClick={(e) => { e.preventDefault(); setAll(Math.max(0, avg - VOL_STEP)); }}>−</button>
            <input type="range" min={0} max={100} value={avg} onChange={(e) => setAll(Number(e.target.value))} aria-label="Volume for all picked rooms" />
            <button type="button" className="v2-mini v2-step" aria-label="All picked louder" onClick={(e) => { e.preventDefault(); setAll(Math.min(100, avg + VOL_STEP)); }}>+</button>
            <b>{avg}</b>
          </label>
        )}
        {picked.map((id) => {
          const st = states.get(id);
          const muted = st?.attributes.is_volume_muted === true;
          const grouped = (groupFor(groups, id)?.members.length ?? 1) > 1;
          return (
            <div key={id} className="v2-vol">
              <span>{PLAYER_NAMES.get(id)}</span>
              <button type="button" className="v2-mini v2-step" aria-label={`${PLAYER_NAMES.get(id)} quieter`} onClick={() => sendVol(id, Math.max(0, volOf(id) - VOL_STEP))}>−</button>
              <input type="range" min={0} max={100} value={volOf(id)} onChange={(e) => sendVol(id, Number(e.target.value))} aria-label={`${PLAYER_NAMES.get(id)} volume`} />
              <button type="button" className="v2-mini v2-step" aria-label={`${PLAYER_NAMES.get(id)} louder`} onClick={() => sendVol(id, Math.min(100, volOf(id) + VOL_STEP))}>+</button>
              <b>{volOf(id)}</b>
              <button type="button" className={`v2-mini${muted ? " v2-mini-on" : ""}`} aria-pressed={muted} onClick={() => call("volume_mute", { entity_id: id, is_volume_muted: !muted })}>{muted ? "Muted" : "Mute"}</button>
              {grouped && <button type="button" className="v2-mini" onClick={() => act(async () => { await call("unjoin", { entity_id: id }); })}>Remove</button>}
            </div>
          );
        })}
      </div>

      <div className="v2-grow" />
      <button type="button" className="v2-btn" disabled={busy} onClick={() => act(async () => { for (const id of picked) await call("media_stop", { entity_id: id }); })}>Stop music in picked rooms</button>
    </section>
  );
}

// Your Spotify playlists as one-tap buttons for the picked rooms. Spotify
// starts the playlist on a speaker it can see, then Bluesound grouping
// carries it to the other picked rooms.
function SpotifyPlaylists({ states, picked, groups }: { states: Map<string, HAState>; picked: string[]; groups: ReturnType<typeof musicGroups> }) {
  const sp = spotifyEntity(states);
  const { lists } = usePlaylists(states);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!sp || lists.length === 0) return null;
  const { shown, filtered } = wallPlaylists(lists);

  const play = async (pl: Playlist) => {
    const plan = planSpotify(states, (sp.attributes.source_list as string[] | undefined) ?? [], picked);
    if (!plan) { setMsg("Spotify can't see any of the speakers right now. Play anything on one speaker from the Spotify app once to wake it, then try again."); return; }
    if (plan.extraRoom) {
      // Never borrow a room that wasn't picked (T2, Dec 25: "I only picked Bar").
      const names = picked.map((id) => PLAYER_NAMES.get(id) ?? id).join(", ");
      setMsg(`Spotify can't reach ${names} yet. On a phone, open Spotify, tap the speaker icon and choose ${names}, play anything once — then playlists here will start there.`);
      return;
    }
    setConfirm(null); setBusy(pl.uri); setMsg(null);
    const rooms = [...new Set([plan.leader, ...plan.joiners, ...picked])];
    const before = new Map(rooms.map((id) => [id, Number(states.get(id)?.attributes.volume_level ?? START_VOLUME)]));
    // Hand Spotify to the speaker, then wait until Spotify says that speaker is
    // its active device before pressing play — a sleeping speaker can take
    // several seconds, and "play" before then fails with "no active device".
    await haCallService("media_player", "select_source", { entity_id: sp.entity_id, source: plan.device });
    const ready = async () => {
      for (let i = 0; i < 10; i++) {
        await new Promise((res) => window.setTimeout(res, 1000));
        const st = await haCall<HAState>(`/api/states/${sp.entity_id}`);
        if (st.ok && st.data.attributes.source === plan.device) return true;
      }
      return false;
    };
    await ready();
    let r = await haCallService("media_player", "play_media", { entity_id: sp.entity_id, media_content_id: pl.uri, media_content_type: "playlist" });
    if (!r.ok) {
      // One more try: wake the speaker again and give it a few seconds.
      await haCallService("media_player", "select_source", { entity_id: sp.entity_id, source: plan.device });
      await new Promise((res) => window.setTimeout(res, 4000));
      r = await haCallService("media_player", "play_media", { entity_id: sp.entity_id, media_content_id: pl.uri, media_content_type: "playlist" });
    }
    if (r.ok && plan.joiners.length) {
      for (const id of plan.joiners) if ((groupFor(groups, id)?.members.length ?? 1) > 1) await call("unjoin", { entity_id: id });
      await call("join", { entity_id: plan.leader, group_members: plan.joiners });
    }
    // Spotify may have pushed its own (loud) volume; bring the rooms down.
    if (r.ok) {
      await new Promise((res) => window.setTimeout(res, 1500));
      for (const id of rooms) await call("volume_set", { entity_id: id, volume_level: settleVolume(before.get(id) ?? START_VOLUME) });
    }
    setBusy(null);
    setMsg(r.ok ? `Playing "${playlistLabel(pl.title)}"${plan.joiners.length ? ` in ${1 + plan.joiners.length} rooms` : ""}.` : `Spotify couldn't start on ${plan.device} — the speaker didn't wake up for Spotify. Try once more, or start any song on it from the Spotify app to wake it.`);
  };

  return (
    <div className="v2-playlists">
      <div className="v2-cap">Your Spotify playlists{filtered ? "" : " — start a name with \"Maui-\" or \"MA-\" to show only those"}</div>
      <div className="v2-sources">
        {shown.map((pl) => (
          <button key={pl.uri} type="button" className={confirm === pl.uri ? "on" : ""} disabled={busy != null} onClick={() => void play(pl)}>{busy === pl.uri ? "Starting…" : playlistLabel(pl.title)}</button>
        ))}
      </div>
      {msg && <div className="v2-small">{msg}</div>}
    </div>
  );
}
