import { test } from "node:test";
import assert from "node:assert/strict";
import { musicGroups, groupFor, pickLeader, describeNowPlaying, effectivePlayer } from "./music.ts";

const st = (entity_id: string, state: string, attributes: Record<string, unknown> = {}) =>
  ({ entity_id, state, attributes, last_changed: "", last_updated: "" });

test("musicGroups: leader first, solos are groups of one", () => {
  const m = new Map([
    st("media_player.great_room", "playing", { group_members: ["media_player.great_room", "media_player.great_room_lanai"] }),
    st("media_player.great_room_lanai", "playing", { group_members: ["media_player.great_room", "media_player.great_room_lanai"] }),
    st("media_player.master_bed", "idle", { group_members: null }),
  ].map((s) => [s.entity_id, s]));
  const g = musicGroups(m);
  assert.equal(g.length, 2);
  assert.deepEqual(g[0], { leader: "media_player.great_room", members: ["media_player.great_room", "media_player.great_room_lanai"] });
  assert.deepEqual(groupFor(g, "media_player.master_bed")?.members, ["media_player.master_bed"]);
});

test("pickLeader prefers a playing room", () => {
  const m = new Map([st("media_player.master_bed", "idle"), st("media_player.bbq_lanai", "playing")].map((s) => [s.entity_id, s]));
  assert.equal(pickLeader(m, ["media_player.master_bed", "media_player.bbq_lanai"]), "media_player.bbq_lanai");
  assert.equal(pickLeader(m, ["media_player.master_bed"]), "media_player.master_bed");
});

test("describeNowPlaying explains Spotify Connect", () => {
  const d = describeNowPlaying(st("media_player.great_room", "playing", { media_title: "Spotify - playing elsewhere", media_artist: "Lazylife", source: "Spotify" }));
  assert.equal(d.title, "Lazylife");
  assert.match(d.sub, /phone/);
  assert.equal(describeNowPlaying(st("x", "idle", { source: "Spotify" })).title, "Nothing playing");
});

test("effectivePlayer shows a follower as playing the leader's music", () => {
  const gm = ["media_player.great_room", "media_player.great_room_tv_bsr"];
  const m = new Map([
    st("media_player.great_room", "playing", { group_members: gm, media_title: "Sattava" }),
    st("media_player.great_room_tv_bsr", "idle", { group_members: gm }),
  ].map((s) => [s.entity_id, s]));
  const e = effectivePlayer(m, "media_player.great_room_tv_bsr");
  assert.equal(e.st?.state, "playing");
  assert.equal(e.leader, "media_player.great_room");
  assert.equal(e.followsName, "Great Room");
  assert.equal(effectivePlayer(m, "media_player.great_room").followsName, null);
});

test("music never starts loud", async () => {
  const { roomsToTame, settleVolume } = await import("./music.ts");
  const st = (v: number) => ({ entity_id: "x", state: "idle", attributes: { volume_level: v }, last_changed: "" }) as never;
  const states = new Map([["media_player.a", st(0.45)], ["media_player.b", st(0.1)]]);
  assert.deepEqual(roomsToTame(states, ["media_player.a", "media_player.b", "media_player.a"]), ["media_player.a"]);
  assert.equal(settleVolume(0.45), 0.06);
  assert.equal(settleVolume(0.08), 0.08);
  assert.equal(settleVolume(0.12), 0.06);
});
