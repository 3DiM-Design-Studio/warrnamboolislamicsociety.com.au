"use client";

import Image from "next/image";
import { saveGalleryPhoto } from "@/lib/actions/gallery";
import { ALBUMS, ALBUM_KEYS, photoLabel, type AlbumKey } from "@/lib/gallery";
import type { GalleryRow } from "@/lib/types";
import { Field, ModalActions, Switch, TextField, inputClass, useFormAction } from "@/components/admin/ui";

/** The "Edit photo" window. */
export function EditPhoto({ photo, onClose }: { photo: GalleryRow; onClose: () => void }) {
  const { state, formAction, pending } = useFormAction(saveGalleryPhoto, onClose);
  const e = state?.errors ?? {};
  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="id" value={photo.id} />
      <Image unoptimized src={photo.thumb_url} alt={photoLabel(photo)} width={photo.width ?? 640} height={photo.height ?? 480} className="max-h-56 w-auto max-w-full rounded-xl border border-border object-cover" />
      <TextField label="Caption (optional)" name="caption" defaultValue={photo.caption} error={e.caption} maxLength={160} hint="A short line shown under the photo. It also helps people who cannot see the picture." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Album" error={e.album}>
          <select name="album" defaultValue={photo.album} className={inputClass}>
            {ALBUM_KEYS.map((k) => (
              <option key={k} value={k}>
                {ALBUMS[k]}
              </option>
            ))}
            {!ALBUM_KEYS.includes(photo.album as AlbumKey) && <option value={photo.album}>Other</option>}
          </select>
        </Field>
        <TextField label="Date of the photo" name="taken_on" type="date" defaultValue={photo.taken_on ?? ""} error={e.taken_on} />
      </div>
      <Switch label="Show on the Home page" name="featured" defaultChecked={photo.featured} />
      <Switch label="Show on the website" name="visible" defaultChecked={photo.visible} />
      <ModalActions onCancel={onClose} pending={pending} message={state && !state.ok ? state.message : undefined} />
    </form>
  );
}
