-- my_lore (from 20261209100000_lore.sql): the facts' alias was "x", which resolved to lore_books.x (the stand's tile)
-- instead of the fact, so every call failed. Same function, with the alias renamed.

/**
 * The player's notebooks. An unfound book says only where it is. A found book lists its pages: open or not, what each
 * needs, the reward pages, which are new in this call, and (only for open, published pages) the title, text and
 * sources in the player's language ('ms' or English). The book's title and writer show once page 1 is published.
 */
create or replace function public.my_lore(p_lang text default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_ms boolean := p_lang = 'ms';
  v_new text[];
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_new := public.lore_settle(v_uid);
  return jsonb_build_object('books', coalesce((
    select jsonb_agg(
      case when f.user_id is null then jsonb_build_object('id', b.id, 'place', b.place, 'found', false)
      else jsonb_build_object('id', b.id, 'place', b.place, 'found', true, 'count', public.lore_count(v_uid, b.id),
             'pet_item', b.pet_item, 'keepsake', b.keepsake,
             'pages', (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                  'page', pg.page, 'open', o.page is not null, 'published', pg.status = 'published',
                  'need', public.lore_threshold(pg.page),
                  'reward', case pg.page when 3 then 'pet' when 5 then 'keepsake' end,
                  'new', (b.id || ':' || pg.page) = any (v_new),
                  'title', case when o.page is not null and pg.status = 'published' then case when v_ms then pg.title_ms else pg.title_en end end,
                  'text', case when o.page is not null and pg.status = 'published' then case when v_ms then pg.text_ms else pg.text_en end end,
                  'sources', case when o.page is not null and pg.status = 'published'
                             then (select jsonb_agg(fct.value ->> 'source') from jsonb_array_elements(pg.facts) fct) end))
                order by pg.page)
               from public.lore_pages pg
               left join public.lore_opened o on o.user_id = v_uid and o.book = pg.book and o.page = pg.page
               where pg.book = b.id))
           || coalesce((select jsonb_build_object('title', case when v_ms then b.title_ms else b.title_en end,
                                                  'writer', case when v_ms then b.writer_ms else b.writer_en end)
                        from public.lore_pages p1 where p1.book = b.id and p1.page = 1 and p1.status = 'published'), '{}'::jsonb)
      end order by b.sort)
    from public.lore_books b
    left join public.lore_finds f on f.user_id = v_uid and f.book = b.id), '[]'::jsonb));
end $$;
