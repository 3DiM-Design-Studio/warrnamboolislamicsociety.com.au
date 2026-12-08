"use client";

import Image from "next/image";
import { useState } from "react";
import { deleteGalleryPhoto, setGalleryVisible } from "@/lib/actions/gallery";
import { ALBUMS, ALBUM_KEYS, albumLabel, photoLabel } from "@/lib/gallery";
import type { GalleryRow } from "@/lib/types";
import { fmtDate, melbourneDay } from "@/components/admin/format";
import { AddPhotos } from "@/components/admin/gallery-add";
import { EditPhoto } from "@/components/admin/gallery-edit";
import { Icon } from "@/components/admin/icons";
import { Pager, SearchBox, filterBar, filterClass, matchesSearch, paginate } from "@/components/admin/list-controls";
import { Badge, Button, Card, CardHead, ConfirmDialog, EmptyNote, Modal, useRunAction } from "@/components/admin/ui";

const PAGE_SIZE = 12;

const SORTS = { newest: "Newest", oldest: "Oldest", caption: "Caption A–Z" } as const;
type SortKey = keyof typeof SORTS;

const when = (p: GalleryRow) => p.taken_on ?? melbourneDay(p.created_at);
const compare: Record<SortKey, (a: GalleryRow, b: GalleryRow) => number> = {
  newest: (a, b) => when(b).localeCompare(when(a)) || b.created_at.localeCompare(a.created_at),
  oldest: (a, b) => when(a).localeCompare(when(b)) || a.created_at.localeCompare(b.created_at),
  caption: (a, b) => a.caption.localeCompare(b.caption),
};

export function GalleryManager({ photos, today }: { photos: GalleryRow[]; today: string }) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<GalleryRow | null>(null);
  const [deleting, setDeleting] = useState<GalleryRow | null>(null);
  const { run, pending } = useRunAction();

  const [query, setQuery] = useState("");
  const [album, setAlbum] = useState("");
  const [status, setStatus] = useState<"all" | "visible" | "hidden" | "home">("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);

  const change = (fn: () => void) => {
    fn();
    setPage(1);
  };

  const shown = photos
    .filter(
      (p) =>
        matchesSearch(query, p.caption, albumLabel(p.album)) &&
        (!album || p.album === album) &&
        (status === "all" || (status === "visible" && p.visible) || (status === "hidden" && !p.visible) || (status === "home" && p.featured && p.visible)),
    )
    .sort(compare[sort]);
  const pg = paginate(shown, page, PAGE_SIZE);
  const filtering = query !== "" || album !== "" || status !== "all";
  const clear = () =>
    change(() => {
      setQuery("");
      setAlbum("");
      setStatus("all");
    });

  const onHome = photos.filter((p) => p.featured && p.visible).length;
  const homeNote =
    onHome === 0
      ? "No photo is switched on for the Home page, so Home shows the 5 newest photos."
      : onHome <= 5
        ? `${onHome} ${onHome === 1 ? "photo is" : "photos are"} shown on the Home page.`
        : `${onHome} photos are switched on for the Home page. Home shows the newest 5 of them.`;

  return (
    <>
      <Card>
        <CardHead title="Gallery">
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Icon name="plus" size={16} />
            Add photos
          </Button>
        </CardHead>
        <p className="mb-4 text-[13px] text-muted">
          Photos shown on the Gallery page of the website. {homeNote} Only upload photos that the people in them have agreed to share.
        </p>

        {photos.length > 0 && (
          <div className="mb-4 grid gap-3">
            <div className={filterBar}>
              <SearchBox value={query} onChange={(v) => change(() => setQuery(v))} placeholder="Search captions" />
              <select aria-label="Album" value={album} onChange={(e) => change(() => setAlbum(e.target.value))} className={filterClass}>
                <option value="">All albums</option>
                {ALBUM_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {ALBUMS[k]}
                  </option>
                ))}
              </select>
              <select aria-label="Show photos" value={status} onChange={(e) => change(() => setStatus(e.target.value as typeof status))} className={filterClass}>
                <option value="all">All photos</option>
                <option value="visible">On the website</option>
                <option value="hidden">Hidden</option>
                <option value="home">On the Home page</option>
              </select>
              <select aria-label="Sort photos" value={sort} onChange={(e) => change(() => setSort(e.target.value as SortKey))} className={filterClass}>
                {Object.entries(SORTS).map(([k, label]) => (
                  <option key={k} value={k}>
                    Sort: {label}
                  </option>
                ))}
              </select>
            </div>
            {filtering && (
              <div>
                <Button small onClick={clear}>
                  Clear filters
                </Button>
              </div>
            )}
          </div>
        )}

        {photos.length === 0 ? (
          <EmptyNote>No photos yet. Press &ldquo;Add photos&rdquo; to upload the first ones.</EmptyNote>
        ) : shown.length === 0 ? (
          <EmptyNote>No photos match. Try a different search or press &ldquo;Clear filters&rdquo;.</EmptyNote>
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {pg.rows.map((p) => (
                <li key={p.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-white">
                  <div className="relative aspect-[4/3] bg-[#e8ece6]">
                    <Image unoptimized src={p.thumb_url} alt={photoLabel(p)} fill sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw" className={`object-cover ${p.visible ? "" : "opacity-50"}`} />
                    <span className="absolute left-2 top-2 flex flex-wrap gap-1">
                      {!p.visible && <Badge tone="red">Hidden</Badge>}
                      {p.visible && p.featured && <Badge tone="gold">Home page</Badge>}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-3">
                    <div className="min-w-0">
                      <p className="line-clamp-2 break-words text-sm font-semibold">{p.caption || <span className="font-normal text-muted">No caption</span>}</p>
                      <p className="mt-0.5 text-[13px] text-muted">
                        {albumLabel(p.album)} &middot; {fmtDate(when(p))}
                      </p>
                    </div>
                    <div className="mt-auto flex flex-wrap gap-2">
                      <Button small onClick={() => setEditing(p)}>
                        Edit
                      </Button>
                      <Button small disabled={pending} onClick={() => run(() => setGalleryVisible(p.id, !p.visible))}>
                        {p.visible ? "Hide" : "Show"}
                      </Button>
                      <Button small variant="danger" onClick={() => setDeleting(p)}>
                        Delete
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Pager {...pg} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add photos">
        {adding && <AddPhotos today={today} onClose={() => setAdding(false)} />}
      </Modal>
      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Edit photo">
        {editing && <EditPhoto key={editing.id} photo={editing} onClose={() => setEditing(null)} />}
      </Modal>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        pending={pending}
        message={deleting ? `Delete this photo${deleting.caption ? ` ("${deleting.caption}")` : ""}? This cannot be undone.` : ""}
        onConfirm={() => deleting && run(() => deleteGalleryPhoto(deleting.id), () => setDeleting(null))}
      />
    </>
  );
}
