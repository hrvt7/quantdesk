/** The API returns at most 1000 rows per request: read page by page until everything is here. */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown[] | null }>, max = 20000): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < max; i += 1000) {
    const { data } = await page(i, i + 999);
    if (!data) break;
    out.push(...(data as T[]));
    if (data.length < 1000) break;
  }
  return out;
}
