import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';

const db = new PGlite();

async function as(sub: string | null, sql: string) {
  await db.exec(`reset role; set request.jwt.sub = '${sub ?? ''}'; set role ${sub ? 'authenticated' : 'anon'};`);
  return db.query(sql);
}

beforeAll(async () => {
  // Stand-in for what Supabase provides.
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.jwt() returns jsonb language sql stable as
      $$ select jsonb_build_object('sub', nullif(current_setting('request.jwt.sub', true), '')) $$;
    grant usage on schema auth to anon, authenticated;
    grant usage on schema public to anon, authenticated;
  `);
  await db.exec(readFileSync('supabase/migrations/0001_drawings.sql', 'utf8'));
  await as('alice', `insert into drawings (title) values ('mine')`);
});

describe('drawings row level security', () => {
  it('owner reads own row', async () => {
    expect((await as('alice', 'select * from drawings')).rows).toHaveLength(1);
  });
  it('other user cannot read, update or delete', async () => {
    expect((await as('bob', 'select * from drawings')).rows).toHaveLength(0);
    expect((await as('bob', `update drawings set title = 'x'`)).affectedRows).toBe(0);
    expect((await as('bob', 'delete from drawings')).affectedRows).toBe(0);
  });
  it('rejects insert with another user_id', async () => {
    await expect(as('bob', `insert into drawings (user_id) values ('alice')`)).rejects.toThrow(/row-level security/);
  });
  it('rejects giving a row to another user', async () => {
    await expect(as('alice', `update drawings set user_id = 'bob'`)).rejects.toThrow(/row-level security/);
  });
  it('anon gets nothing', async () => {
    await expect(as(null, 'select * from drawings')).rejects.toThrow(/permission denied/);
  });
});
