/** The live optional source is separate from the pinned legal catalog. */
export async function readUsageSource(id: string, fetcher: typeof fetch = fetch): Promise<{ rows: Array<{ category: string; rank: number; name: string; percentage: string; percentage_value: number }>; season?: string }> {
  const response = await fetcher(`https://championsbattledata.com/api/battle/Doubles/${id}`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Battle data request failed (${response.status})`);
  const data = await response.json();
  if (!data || !Array.isArray(data.rows)) throw new Error("Battle data response was malformed");
  return data;
}
