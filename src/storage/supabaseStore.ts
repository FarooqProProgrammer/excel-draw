import { createClient } from '@supabase/supabase-js';
import type { Drawing, DrawingStore } from './types';

interface Row {
  id: string;
  title: string;
  elements: Drawing['elements'];
  thumbnail: string | null;
  created_at: string;
  updated_at: string;
}

const fromRow = (r: Row): Drawing => ({
  id: r.id,
  title: r.title,
  elements: r.elements,
  thumbnail: r.thumbnail,
  createdAt: Date.parse(r.created_at),
  updatedAt: Date.parse(r.updated_at),
});

export function createSupabaseStore(
  url: string,
  key: string,
  getToken: () => Promise<string | null>,
): DrawingStore {
  const client = createClient(url, key, { accessToken: getToken });
  const table = () => client.from('drawings');

  return {
    async list() {
      // Elements are left out: the dashboard only needs title and thumbnail.
      const { data, error } = await table()
        .select('id,title,thumbnail,created_at,updated_at')
        .order('updated_at', { ascending: false });
      if (error) throw new Error(error.message);
      return data.map((r) => fromRow({ ...r, elements: [] }));
    },
    async get(id) {
      // The column is a uuid; anything else can't exist and would be a query error.
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
      const { data, error } = await table().select('*').eq('id', id).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? fromRow(data as Row) : null;
    },
    async save(d) {
      const { error } = await table().upsert({
        id: d.id,
        title: d.title,
        elements: d.elements,
        thumbnail: d.thumbnail,
        created_at: new Date(d.createdAt).toISOString(),
        updated_at: new Date(d.updatedAt).toISOString(),
      });
      if (error) throw new Error(error.message);
    },
    async remove(id) {
      const { error } = await table().delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
  };
}
