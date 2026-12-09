"use client";

import { useState } from "react";
import { deleteEvent, saveEvent, sendEventReminder, sendEventUpdate } from "@/lib/actions/events";
import { EVENT_TYPES, HAS_SPEAKER, eventTypeLabel } from "@/lib/event-types";
import { fmtHM } from "@/lib/prayer";
import type { EventRow } from "@/lib/types";
import { Icon } from "@/components/admin/icons";
import { fmtDate } from "@/components/admin/format";
import { List, Row } from "@/components/admin/list";
import { Pager, SearchBox, filterBar, filterClass, matchesSearch, paginate } from "@/components/admin/list-controls";
import { PhotoField } from "@/components/admin/photo-field";
import { Badge, Button, Card, CardHead, ConfirmDialog, EmptyNote, Field, Modal, ModalActions, Switch, TextField, inputClass, useFormAction, useRunAction } from "@/components/admin/ui";

const SORTS = { soon: "Upcoming first", newest: "Newest", oldest: "Oldest", title: "Title A–Z" } as const;
type SortKey = keyof typeof SORTS;
type Show = "all" | "upcoming" | "website" | "draft" | "cancelled" | "finished";

export function EventsManager({ events, today, subscriberCount }: { events: EventRow[]; today: string; subscriberCount: number }) {
  const [editing, setEditing] = useState<EventRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<EventRow | null>(null);
  const [reminding, setReminding] = useState<EventRow | null>(null);
  const [updating, setUpdating] = useState<EventRow | null>(null);
  const { run, pending } = useRunAction();

  const [query, setQuery] = useState("");
  const [show, setShow] = useState<Show>("all");
  const [type, setType] = useState("");
  const [sort, setSort] = useState<SortKey>("soon");
  const [page, setPage] = useState(1);
  // Any change to the search or a filter starts again from page 1.
  const change = (fn: () => void) => {
    fn();
    setPage(1);
  };
  const isPast = (e: EventRow) => (e.end_date ?? e.event_date) < today;
  const when = (e: EventRow) => e.event_date + e.event_time;
  const shown = events
    .filter(
      (e) =>
        matchesSearch(query, e.title, e.place, e.speaker, e.short_description) &&
        (type === "" || e.event_type === type) &&
        (show === "all" ||
          (show === "finished" ? isPast(e) : !isPast(e) && (show === "upcoming" || (show === "website" ? e.status === "published" : e.status === show)))),
    )
    .sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title)
        : sort === "newest"
          ? when(b).localeCompare(when(a))
          : sort === "oldest"
            ? when(a).localeCompare(when(b))
            : // Upcoming first (soonest at the top), then finished ones (most recent first).
              Number(isPast(a)) - Number(isPast(b)) || (isPast(a) ? when(b).localeCompare(when(a)) : when(a).localeCompare(when(b))),
    );
  const pg = paginate(shown, page);
  const filtering = query !== "" || show !== "all" || type !== "";
  const clear = () =>
    change(() => {
      setQuery("");
      setShow("all");
      setType("");
    });

  return (
    <>
      <Card>
        <CardHead title="All events">
          <Button variant="primary" onClick={() => setEditing("new")}>
            <Icon name="plus" size={16} />
            Add event
          </Button>
        </CardHead>
        {events.length > 0 && (
          <div className="mb-4 grid gap-3">
            <div className={filterBar}>
              <SearchBox value={query} onChange={(v) => change(() => setQuery(v))} placeholder="Search events" />
              <select aria-label="Show events" value={show} onChange={(e) => change(() => setShow(e.target.value as Show))} className={filterClass}>
                <option value="all">All events</option>
                <option value="upcoming">Upcoming</option>
                <option value="website">On website</option>
                <option value="draft">Drafts</option>
                <option value="cancelled">Cancelled</option>
                <option value="finished">Finished</option>
              </select>
              <select aria-label="Kind of event" value={type} onChange={(e) => change(() => setType(e.target.value))} className={filterClass}>
                <option value="">All kinds</option>
                {EVENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <select aria-label="Sort events" value={sort} onChange={(e) => change(() => setSort(e.target.value as SortKey))} className={filterClass}>
                {Object.entries(SORTS).map(([k, label]) => (
                  <option key={k} value={k}>
                    Sort: {label}
                  </option>
                ))}
              </select>
              {filtering && (
                <Button small onClick={clear}>
                  Clear filters
                </Button>
              )}
            </div>
          </div>
        )}
        {events.length === 0 ? (
          <EmptyNote>No events yet. Press &ldquo;Add event&rdquo; to create one.</EmptyNote>
        ) : shown.length === 0 ? (
          <EmptyNote>No events match. Try a different search or press &ldquo;Clear filters&rdquo;.</EmptyNote>
        ) : (
          <>
          <List>
            {pg.rows.map((e) => {
              const past = isPast(e);
              return (
                <Row
                  key={e.id}
                  dim={past}
                  lead={e.title}
                  actions={
                    <>
                      {e.update_pending && !past && e.status !== "draft" ? (
                        <Button small variant="primary" onClick={() => setUpdating(e)}>
                          Send update
                        </Button>
                      ) : e.status === "published" && !past && (
                        <Button small disabled={e.last_reminder_on === today} onClick={() => setReminding(e)}>
                          {e.last_reminder_on === today ? "Reminder sent today" : "Send reminder"}
                        </Button>
                      )}
                      <Button small onClick={() => setEditing(e)}>
                        Edit
                      </Button>
                      <Button small variant="danger" onClick={() => setDeleting(e)}>
                        Delete
                      </Button>
                    </>
                  }
                >
                  <span>
                    {fmtDate(e.event_date, true)}, {fmtHM(e.event_time.slice(0, 5))} &middot; {e.place}
                  </span>
                  <Badge tone="gold">{eventTypeLabel(e.event_type)}</Badge>
                  {past ? (
                    <Badge>Finished</Badge>
                  ) : e.status === "cancelled" ? (
                    <Badge tone="red">Cancelled</Badge>
                  ) : e.status === "published" ? (
                    <Badge tone="green">On website</Badge>
                  ) : (
                    <Badge>Draft</Badge>
                  )}
                  {e.update_pending && !past && e.status !== "draft" && <Badge tone="gold">Changed: subscribers not told yet</Badge>}
                  {e.last_reminder_on && <span className="text-[13px] text-muted">Last reminder: {fmtDate(e.last_reminder_on)}</span>}
                </Row>
              );
            })}
          </List>
          <Pager {...pg} onPage={setPage} />
          </>
        )}
        <p className="mt-4 text-[13px] text-muted">Finished events are hidden from the website automatically.</p>
      </Card>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Add event" : "Edit event"}>
        {editing && <EventForm key={editing === "new" ? "new" : editing.id} event={editing === "new" ? null : editing} today={today} subscriberCount={subscriberCount} onClose={() => setEditing(null)} />}
      </Modal>
      <ConfirmDialog
        open={reminding !== null}
        onClose={() => setReminding(null)}
        pending={pending}
        variant="primary"
        confirmLabel="Yes, send it"
        message={reminding ? `Email a reminder about "${reminding.title}" to ${subscriberCount} newsletter ${subscriberCount === 1 ? "subscriber" : "subscribers"} now? You can send one reminder a day until the event is over.` : ""}
        onConfirm={() => reminding && run(() => sendEventReminder(reminding.id), () => setReminding(null))}
      />
      <ConfirmDialog
        open={updating !== null}
        onClose={() => setUpdating(null)}
        pending={pending}
        variant="primary"
        confirmLabel="Yes, send it"
        message={
          updating
            ? updating.status === "cancelled"
              ? `Email ${subscriberCount} newsletter ${subscriberCount === 1 ? "subscriber" : "subscribers"} that "${updating.title}" is cancelled?`
              : `Email the new details of "${updating.title}" to ${subscriberCount} newsletter ${subscriberCount === 1 ? "subscriber" : "subscribers"} now?`
            : ""
        }
        onConfirm={() => updating && run(() => sendEventUpdate(updating.id), () => setUpdating(null))}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        pending={pending}
        message={deleting ? `Delete "${deleting.title}"?` : ""}
        onConfirm={() => deleting && run(() => deleteEvent(deleting.id), () => setDeleting(null))}
      />
    </>
  );
}

function EventForm({ event, today, subscriberCount, onClose }: { event: EventRow | null; today: string; subscriberCount: number; onClose: () => void }) {
  const [status, setStatus] = useState<string>(event?.status ?? "published");
  const { state, formAction, pending } = useFormAction(saveEvent, onClose);
  const e = state?.errors ?? {};
  const [type, setType] = useState(event?.event_type ?? "bayan");

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="id" value={event?.id ?? ""} />

      <Field label="What kind of event is it?" error={e.event_type}>
        <select name="event_type" value={type} onChange={(ev) => setType(ev.target.value)} className={inputClass}>
          {EVENT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>
      <TextField label="Event name" name="title" defaultValue={event?.title ?? ""} error={e.title} required />
      {HAS_SPEAKER.includes(type) && (
        <TextField label={type === "quran_class" ? "Teacher" : "Speaker"} name="speaker" defaultValue={event?.speaker ?? ""} error={e.speaker} placeholder="For example: Moulavi Ahmed" />
      )}
      <TextField label="Short description" name="short_description" defaultValue={event?.short_description ?? ""} error={e.short_description} hint="One or two lines. Shown on the event card." maxLength={300} />
      <Field label="Full description (optional)" error={e.description}>
        <textarea name="description" rows={5} defaultValue={event?.description ?? ""} maxLength={5000} className={inputClass} />
      </Field>
      <PhotoField name="photo_url" label="Event picture (optional)" defaultValue={event?.photo_url} />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Starts: date" name="event_date" type="date" defaultValue={event?.event_date ?? today} error={e.event_date} required />
        <TextField label="Starts: time" name="event_time" type="time" defaultValue={event?.event_time.slice(0, 5) ?? "18:00"} error={e.event_time} required />
        <TextField label="Ends: date (optional)" name="end_date" type="date" defaultValue={event?.end_date ?? ""} error={e.end_date} />
        <TextField label="Ends: time (optional)" name="end_time" type="time" defaultValue={event?.end_time?.slice(0, 5) ?? ""} error={e.end_time} />
      </div>

      <TextField label="Where" name="place" defaultValue={event?.place === "To be announced" ? "" : (event?.place ?? "")} error={e.place} placeholder="Masjid hall" />
      <TextField label="Map link (optional)" name="map_url" type="url" defaultValue={event?.map_url ?? ""} error={e.map_url} hint="Paste the Google Maps link." placeholder="https://maps.google.com/..." />
      <TextField label="Who is it for? (optional)" name="audience" defaultValue={event?.audience ?? ""} error={e.audience} placeholder="For example: Children aged 6 to 12" />
      <Field label="Special notes (optional)" error={e.notes} hint="For example: bring a dish, register by Friday.">
        <textarea name="notes" rows={3} defaultValue={event?.notes ?? ""} maxLength={1000} className={inputClass} />
      </Field>

      <Field label="Show on the website?" error={e.status}>
        <select name="status" value={status} onChange={(ev) => setStatus(ev.target.value)} className={inputClass}>
          <option value="published">Yes, show it</option>
          <option value="draft">No, keep it as a draft</option>
          <option value="cancelled">Cancelled (hide it)</option>
        </select>
      </Field>
      {status === "published" &&
        (event?.announced_at ? (
          <p className="rounded-xl bg-background p-3 text-[13px] text-muted">Newsletter subscribers were already emailed about this event. If you change the name, date, time or place, a &ldquo;Send update&rdquo; button appears after you save.</p>
        ) : (
          <Switch
            label={`Email the newsletter subscribers about this event (${subscriberCount} ${subscriberCount === 1 ? "person" : "people"})`}
            name="notify"
            defaultChecked={!event && subscriberCount > 0}
          />
        ))}
      <ModalActions onCancel={onClose} pending={pending} message={state && !state.ok ? state.message : undefined} />
    </form>
  );
}
