"use client";

import { browserClient } from "@/lib/supabase/browser";
import {
  deleteProject,
  deleteTake,
  getProject,
  listProjects,
  listTakes,
  readTakeAudio,
  saveProject,
  saveTake,
  writeTakeAudio,
  type BeatSnapshot,
  type Project,
  type Take,
} from "./db";
import { encodeWav } from "./wav";

/**
 * Cloud sync for signed-in artists. The browser copy stays the working copy;
 * the account keeps projects, lyrics and takes so they open on any device.
 * Take audio is stored as 16-bit mono WAV in the artist's private folder.
 */

const BUCKET = "studio-takes";
export const CLOUD_LIMIT_BYTES = 200 * 1024 * 1024;

interface ProjectRow {
  id: string;
  title: string;
  beat: BeatSnapshot;
  lyrics: string;
  created_at: string;
  updated_at: string;
}
interface TakeRow {
  id: string;
  project_id: string;
  name: string;
  sample_rate: number;
  frames: number;
  start_sec: number;
  latency_sec: number;
  nudge_ms: number;
  gain: number;
  enabled: boolean;
  storage_path: string | null;
  size_bytes: number | null;
  created_at: string;
  updated_at: string;
}

const takePath = (uid: string, t: Take) => `${uid}/${t.projectId}/${t.id}.wav`;

export async function pushProject(p: Project, uid: string): Promise<void> {
  const { error } = await browserClient()
    .from("studio_projects")
    .upsert({
      id: p.id,
      title: p.title.trim() || p.beat.title,
      beat: p.beat,
      lyrics: p.lyrics,
    });
  if (error) throw new Error(error.message);
  if (p.ownerId !== uid) await saveProject({ ...p, ownerId: uid }, true);
}

function takeMeta(t: Take) {
  return {
    name: t.name.trim() || "Take",
    nudge_ms: Math.round(t.nudgeMs),
    gain: t.gain,
    enabled: t.enabled,
  };
}

/** Upload a finished take (audio once, then metadata). */
export async function pushTake(t: Take, uid: string): Promise<Take> {
  if (!t.complete || t.frames === 0) return t;
  const sb = browserClient();
  let path: string | null = null;
  let size: number | null = null;
  if (!t.uploaded) {
    const data = await readTakeAudio(t.id);
    const wav = encodeWav([data], t.sampleRate, 16);
    path = takePath(uid, t);
    const { error } = await sb.storage
      .from(BUCKET)
      .upload(path, wav, { upsert: true, contentType: "audio/wav" });
    if (error)
      throw new Error(
        /row-level security/i.test(error.message)
          ? "Cloud storage is full (200 MB)."
          : error.message,
      );
    size = wav.size;
  }
  const row = {
    id: t.id,
    project_id: t.projectId,
    sample_rate: t.sampleRate,
    frames: t.frames,
    start_sec: t.startSec,
    latency_sec: t.latencySec,
    ...takeMeta(t),
    ...(path ? { storage_path: path, size_bytes: size } : {}),
  };
  const { error } = await sb.from("studio_takes").upsert(row);
  if (error) throw new Error(error.message);
  const next = { ...t, uploaded: true };
  await saveTake(next);
  return next;
}

export async function pushTakeMeta(t: Take): Promise<void> {
  if (!t.uploaded) return;
  await browserClient().from("studio_takes").update(takeMeta(t)).eq("id", t.id);
}

export async function deleteRemoteTake(t: Take, uid: string): Promise<void> {
  if (!t.uploaded) return;
  const sb = browserClient();
  await sb.storage.from(BUCKET).remove([takePath(uid, t)]);
  await sb.from("studio_takes").delete().eq("id", t.id);
}

export async function deleteRemoteProject(projectId: string): Promise<void> {
  const sb = browserClient();
  const { data } = await sb
    .from("studio_takes")
    .select("storage_path")
    .eq("project_id", projectId);
  const paths = (data ?? [])
    .map((r) => r.storage_path)
    .filter((x): x is string => !!x);
  if (paths.length) await sb.storage.from(BUCKET).remove(paths);
  await sb.from("studio_projects").delete().eq("id", projectId);
}

function parseWav16(buf: ArrayBuffer): Float32Array {
  const v = new DataView(buf);
  let o = 12;
  while (o + 8 <= v.byteLength) {
    const id = String.fromCharCode(
      v.getUint8(o),
      v.getUint8(o + 1),
      v.getUint8(o + 2),
      v.getUint8(o + 3),
    );
    const size = v.getUint32(o + 4, true);
    if (id === "data") {
      const n = Math.floor(Math.min(size, v.byteLength - o - 8) / 2);
      const out = new Float32Array(n);
      for (let i = 0; i < n; i++)
        out[i] = v.getInt16(o + 8 + i * 2, true) / 0x8000;
      return out;
    }
    o += 8 + size + (size % 2);
  }
  return new Float32Array(0);
}

async function pullTake(r: TakeRow): Promise<Take | null> {
  if (!r.storage_path) return null;
  const { data, error } = await browserClient()
    .storage.from(BUCKET)
    .download(r.storage_path);
  if (error || !data) return null;
  const samples = parseWav16(await data.arrayBuffer());
  const t: Take = {
    id: r.id,
    projectId: r.project_id,
    name: r.name,
    createdAt: Date.parse(r.created_at),
    sampleRate: r.sample_rate,
    frames: samples.length,
    startSec: r.start_sec,
    latencySec: r.latency_sec,
    nudgeMs: r.nudge_ms,
    gain: r.gain,
    enabled: r.enabled,
    complete: true,
    uploaded: true,
    updatedAt: Date.parse(r.updated_at),
  };
  await writeTakeAudio(t.id, samples);
  await saveTake(t);
  return t;
}

/**
 * Two-way sync of one project. Newer title/lyrics win; takes missing on either
 * side are uploaded or downloaded; a take that was uploaded but is gone from the
 * account was deleted on another device, so it is removed here too.
 */
export async function syncProject(
  id: string,
  uid: string,
  remote?: ProjectRow | null,
): Promise<"synced" | "deleted" | "skipped"> {
  const sb = browserClient();
  if (remote === undefined) {
    const { data } = await sb
      .from("studio_projects")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    remote = (data as ProjectRow | null) ?? null;
  }
  let local = await getProject(id);
  if (local?.ownerId && local.ownerId !== uid) return "skipped"; // another account's project on this device

  if (!remote) {
    if (!local) return "skipped";
    if (local.ownerId === uid) {
      await deleteProject(id); // deleted from another device
      return "deleted";
    }
    await pushProject(local, uid);
    for (const t of await listTakes(id))
      await pushTake({ ...t, uploaded: false }, uid);
    return "synced";
  }

  if (!local) {
    local = {
      id: remote.id,
      title: remote.title,
      beat: remote.beat,
      lyrics: remote.lyrics,
      createdAt: Date.parse(remote.created_at),
      updatedAt: Date.parse(remote.updated_at),
      ownerId: uid,
    };
    await saveProject(local, true);
  } else if (Date.parse(remote.updated_at) > local.updatedAt) {
    local = {
      ...local,
      title: remote.title,
      lyrics: remote.lyrics,
      ownerId: uid,
      updatedAt: Date.parse(remote.updated_at),
    };
    await saveProject(local, true);
  } else {
    await pushProject(local, uid);
  }

  const { data: rows } = await sb
    .from("studio_takes")
    .select("*")
    .eq("project_id", id);
  const remoteTakes = new Map(
    ((rows ?? []) as TakeRow[]).map((r) => [r.id, r]),
  );
  const localTakes = await listTakes(id);
  for (const t of localTakes) {
    const r = remoteTakes.get(t.id);
    if (!r) {
      if (t.uploaded) await deleteTake(t.id);
      else await pushTake(t, uid);
    } else if (Date.parse(r.updated_at) > (t.updatedAt ?? 0)) {
      await saveTake({
        ...t,
        name: r.name,
        nudgeMs: r.nudge_ms,
        gain: r.gain,
        enabled: r.enabled,
        uploaded: true,
        updatedAt: Date.parse(r.updated_at),
      });
    } else {
      await pushTakeMeta({ ...t, uploaded: true });
    }
    remoteTakes.delete(t.id);
  }
  for (const r of remoteTakes.values()) await pullTake(r);
  return "synced";
}

export async function syncAll(uid: string): Promise<void> {
  const { data } = await browserClient().from("studio_projects").select("*");
  const remote = new Map(((data ?? []) as ProjectRow[]).map((r) => [r.id, r]));
  for (const p of await listProjects()) {
    await syncProject(p.id, uid, remote.get(p.id) ?? null);
    remote.delete(p.id);
  }
  for (const r of remote.values()) await syncProject(r.id, uid, r);
}

export async function cloudUsage(): Promise<number> {
  const { data } = await browserClient()
    .from("studio_takes")
    .select("size_bytes");
  return (data ?? []).reduce((n, r) => n + (Number(r.size_bytes) || 0), 0);
}

/** Remove every take file in the artist's folder (before deleting the account). */
export async function deleteAllCloudFiles(): Promise<void> {
  const { data } = await browserClient()
    .from("studio_takes")
    .select("storage_path");
  const paths = (data ?? [])
    .map((r) => r.storage_path)
    .filter((x): x is string => !!x);
  for (let i = 0; i < paths.length; i += 100)
    await browserClient()
      .storage.from(BUCKET)
      .remove(paths.slice(i, i + 100));
}
