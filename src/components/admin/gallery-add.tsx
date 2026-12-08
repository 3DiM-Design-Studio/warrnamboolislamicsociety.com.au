"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { addGalleryPhotos, discardGalleryUploads, uploadGalleryPhoto } from "@/lib/actions/gallery";
import { ALBUMS, ALBUM_KEYS, type AlbumKey } from "@/lib/gallery";
import { shrinkImage } from "@/components/admin/image-shrink";
import { Button, Field, Switch, TextField, inputClass, useRunAction, useToast } from "@/components/admin/ui";

const MAX_AT_ONCE = 40;

type Item = {
  key: string;
  name: string;
  preview: string;
  status: "uploading" | "done" | "error";
  error?: string;
  url?: string;
  thumb?: string;
  width?: number;
  height?: number;
  caption: string;
};

/** The "Add photos" window: pick pictures, give each an optional caption, save them all together. */
export function AddPhotos({ today, onClose }: { today: string; onClose: () => void }) {
  const toast = useToast();
  const { run, pending } = useRunAction();
  const input = useRef<HTMLInputElement>(null);
  const [album, setAlbum] = useState<AlbumKey>("community");
  const [takenOn, setTakenOn] = useState("");
  const [featured, setFeatured] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const saved = useRef(false);
  const live = useRef<Item[]>([]);
  useEffect(() => {
    live.current = items;
  });
  // Previews are temporary addresses made in the browser. Free them when this window closes.
  useEffect(
    () => () => {
      live.current.forEach((i) => URL.revokeObjectURL(i.preview));
    },
    [],
  );

  const patch = (key: string, change: Partial<Item>) => setItems((all) => all.map((i) => (i.key === key ? { ...i, ...change } : i)));

  async function uploadOne(key: string, file: File) {
    try {
      const blob = await shrinkImage(file);
      const fd = new FormData();
      fd.append("file", blob, "photo.jpg");
      const r = await uploadGalleryPhoto(fd);
      patch(key, r.ok ? { status: "done", url: r.url, thumb: r.thumb, width: r.width, height: r.height } : { status: "error", error: r.message });
    } catch {
      patch(key, { status: "error", error: "This picture could not be read. Please save it as a JPEG or PNG and try again." });
    }
  }

  function onPick(list: FileList | null) {
    if (!list || list.length === 0) return;
    const room = MAX_AT_ONCE - items.length;
    const files = Array.from(list).filter((f) => f.type.startsWith("image/"));
    if (files.length < list.length) toast("Some files were skipped because they are not pictures.");
    if (files.length > room) toast(`You can add ${MAX_AT_ONCE} photos at a time. The first ${Math.max(room, 0)} were used.`);
    const fresh = files.slice(0, Math.max(room, 0)).map((file) => ({ key: crypto.randomUUID(), file }));
    if (fresh.length === 0) return;
    setItems((all) => [...all, ...fresh.map(({ key, file }): Item => ({ key, name: file.name, preview: URL.createObjectURL(file), status: "uploading", caption: "" }))]);
    // Two at a time keeps the phone or computer responsive.
    let next = 0;
    const worker = async () => {
      while (next < fresh.length) {
        const f = fresh[next++];
        await uploadOne(f.key, f.file);
      }
    };
    void Promise.all([worker(), worker()]);
    if (input.current) input.current.value = "";
  }

  function remove(item: Item) {
    URL.revokeObjectURL(item.preview);
    setItems((all) => all.filter((i) => i.key !== item.key));
    if (item.url && item.thumb) void discardGalleryUploads([item.url, item.thumb]);
  }

  function cancel() {
    const urls = items.flatMap((i) => (i.url && i.thumb ? [i.url, i.thumb] : []));
    if (!saved.current && urls.length > 0) void discardGalleryUploads(urls);
    onClose();
  }

  const done = items.filter((i) => i.status === "done");
  const uploading = items.some((i) => i.status === "uploading");
  const canSave = done.length > 0 && !uploading && !pending;

  function save() {
    run(
      () =>
        addGalleryPhotos({
          album,
          taken_on: takenOn,
          featured,
          items: done.map((i) => ({ url: i.url!, thumb: i.thumb!, width: i.width!, height: i.height!, caption: i.caption })),
        }),
      () => {
        saved.current = true;
        onClose();
      },
    );
  }

  return (
    <div className="grid gap-4">
      <p className="rounded-xl bg-[#fff6dc] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#5b4300]">
        Only upload photos that the people in them have agreed to share. Be careful with photos of children, and do not add private occasions such as funerals without the family&rsquo;s written permission.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Album">
          <select value={album} onChange={(e) => setAlbum(e.target.value as AlbumKey)} className={inputClass}>
            {ALBUM_KEYS.map((k) => (
              <option key={k} value={k}>
                {ALBUMS[k]}
              </option>
            ))}
          </select>
        </Field>
        <TextField label="Date of the photos (optional)" type="date" value={takenOn} max={today} onChange={(e) => setTakenOn(e.target.value)} />
      </div>
      <Switch label="Show these photos on the Home page" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />

      <Field label="Photos" hint="Pick one or many pictures. They are made web-sized for you.">
        <input ref={input} type="file" accept="image/*" multiple onChange={(e) => onPick(e.target.files)} className={inputClass + " cursor-pointer text-sm"} />
      </Field>

      {items.length > 0 && (
        <ul className="grid gap-3">
          {items.map((i) => (
            <li key={i.key} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 rounded-xl border border-border p-2.5 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
              <div className="relative aspect-square w-full overflow-hidden rounded-lg">
                <Image unoptimized src={i.preview} alt="" fill sizes="88px" className="object-cover" />
              </div>
              <div className="grid min-w-0 content-start gap-1.5">
                {i.status === "error" ? (
                  <p role="alert" className="text-[13px] text-danger">
                    {i.name}: {i.error}
                  </p>
                ) : (
                  <input
                    aria-label={`Caption (optional) for ${i.name}`}
                    value={i.caption}
                    maxLength={160}
                    onChange={(e) => patch(i.key, { caption: e.target.value })}
                    placeholder="Caption (optional), for example: Friday prayer in the musallah"
                    className={inputClass + " py-2! text-sm"}
                  />
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                  {i.status === "uploading" && <span>Uploading&hellip;</span>}
                  {i.status === "done" && <span className="text-forest">Ready</span>}
                  <button type="button" onClick={() => remove(i)} className="font-semibold underline underline-offset-2">
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button onClick={cancel}>Cancel</Button>
        <Button variant="primary" disabled={!canSave} onClick={save}>
          {pending ? "Saving..." : done.length > 1 ? `Save ${done.length} photos` : "Save photo"}
        </Button>
      </div>
    </div>
  );
}
