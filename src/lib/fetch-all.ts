// Supabase returns at most 1000 rows per request (a project setting), and stops there without any warning.
// This asks for one block of 1000 at a time until there are no more, so lists, totals, exports and event emails
// never quietly leave out older rows. The query MUST be ordered (add a final .order("id") so blocks never overlap).
type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

export async function fetchAll<T>(block: (from: number, to: number) => Page<T>): Promise<{ data: T[]; error: { message: string } | null }> {
  const SIZE = 1000;
  const all: T[] = [];
  for (let from = 0; from < 200000; from += SIZE) {
    const { data, error } = await block(from, from + SIZE - 1);
    if (error) return { data: all, error };
    all.push(...(data ?? []));
    if (!data || data.length < SIZE) break;
  }
  return { data: all, error: null };
}
