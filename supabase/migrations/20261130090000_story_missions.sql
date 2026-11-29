-- Missions meet the story (decision #72): a weekly mission to finish 3 story quests, counted by story_sync.
-- The daily load stays at three missions; the week gets one more.

alter table public.mission_templates drop constraint mission_templates_kind_check;
alter table public.mission_templates add constraint mission_templates_kind_check
  check (kind in ('answer_correct', 'answer_subject', 'defeat_monsters', 'defeat_returning', 'harvest', 'lesson', 'story_quest'));

insert into public.mission_templates (id, period, kind, target, xp_reward, gold_reward) values
  ('w_story_3', 'weekly', 'story_quest', 3, 80, 40);

create or replace function public.story_sync(p_event text default null, p_target text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_q public.story_quests;
  v_p public.story_progress;
  v_s public.story_steps;
  v_count int;
  v_reward jsonb;
  v_old int;
  v_level int;
  v_xp bigint;
  v_gold bigint;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('story:' || v_uid::text));

  for i in 1..30 loop
    select q.* into v_q from public.story_quests q
    where not exists (select 1 from public.story_progress p where p.user_id = v_uid and p.quest_id = q.id and p.completed_at is not null)
    order by q.sort limit 1;
    exit when not found;
    insert into public.story_progress (user_id, quest_id) values (v_uid, v_q.id) on conflict do nothing;
    select * into v_p from public.story_progress where user_id = v_uid and quest_id = v_q.id;
    select * into v_s from public.story_steps where quest_id = v_q.id and step = v_p.step;
    exit when not found; -- a quest with no steps left can't move on (never happens with the rows above)

    v_count := case v_s.kind
      when 'win' then (select count(*) from public.encounters e where e.user_id = v_uid and e.status = 'won'
                         and e.ended_at >= v_p.step_started_at and e.monster_id = any (public.story_monsters(v_s.target)))
      when 'boss' then (select count(*) from public.boss_runs b where b.user_id = v_uid and b.status = 'won'
                          and b.boss_id = v_s.target and b.ended_at >= v_p.step_started_at)
      when 'deliver' then case when p_event = 'deliver' and p_target in (v_s.target, '*')
                                 and coalesce((select amount from public.player_materials where user_id = v_uid and material = v_s.target), 0) >= v_s.amount
                               then v_s.amount else 0 end
      else case when p_event = v_s.kind and p_target = v_s.target then 1 else 0 end
    end;
    exit when v_count < v_s.amount;

    if v_s.kind = 'deliver' then
      perform public.spend_materials(v_uid, jsonb_build_object(v_s.target, v_s.amount));
    else
      if v_s.kind in ('talk', 'sail') then p_event := null; end if; -- one conversation finishes one step
    end if;

    if exists (select 1 from public.story_steps where quest_id = v_q.id and step = v_p.step + 1) then
      update public.story_progress set step = step + 1, step_started_at = clock_timestamp() where user_id = v_uid and quest_id = v_q.id;
    else
      update public.story_progress set completed_at = clock_timestamp() where user_id = v_uid and quest_id = v_q.id;
      select level into v_old from public.player_xp where user_id = v_uid;
      update public.player_xp set xp = xp + v_q.xp, level = public.level_for_xp(xp + v_q.xp)
        where user_id = v_uid returning xp, level into v_xp, v_level;
      update public.player_wallets set gold = gold + v_q.gold where user_id = v_uid returning gold into v_gold;
      if v_q.item is not null then
        insert into public.player_items (user_id, item_id) values (v_uid, v_q.item) on conflict do nothing;
      end if;
      if v_q.title is not null then
        insert into public.player_titles (user_id, title_key) values (v_uid, v_q.title) on conflict (user_id) do nothing;
      end if;
      perform public.bump_missions(v_uid, 'story_quest', null); -- the weekly story mission (#72)
      v_reward := jsonb_build_object('quest', v_q.id, 'xp', v_q.xp, 'gold', v_q.gold, 'item', v_q.item, 'title', v_q.title,
        'leveled_up', coalesce(v_level > v_old, false), 'totals', jsonb_build_object('xp', v_xp, 'level', v_level, 'gold', v_gold));
    end if;
  end loop;

  return jsonb_strip_nulls(jsonb_build_object(
    'quest', (
      select jsonb_build_object('id', q.id, 'chapter', q.chapter, 'giver', q.giver, 'step', p.step,
        'steps', (select jsonb_agg(jsonb_build_object('kind', s.kind, 'target', s.target, 'amount', s.amount) order by s.step)
                  from public.story_steps s where s.quest_id = q.id),
        'progress', coalesce((
          select case s.kind
            when 'win' then (select count(*) from public.encounters e where e.user_id = v_uid and e.status = 'won'
                               and e.ended_at >= p.step_started_at and e.monster_id = any (public.story_monsters(s.target)))
            when 'boss' then (select count(*) from public.boss_runs b where b.user_id = v_uid and b.status = 'won'
                                and b.boss_id = s.target and b.ended_at >= p.step_started_at)
            when 'deliver' then least(s.amount, coalesce((select amount from public.player_materials where user_id = v_uid and material = s.target), 0))
            else 0 end
          from public.story_steps s where s.quest_id = q.id and s.step = p.step), 0))
      from public.story_quests q join public.story_progress p on p.quest_id = q.id and p.user_id = v_uid
      where p.completed_at is null order by q.sort limit 1),
    'done', coalesce((select jsonb_agg(q.id order by q.sort) from public.story_quests q join public.story_progress p
                      on p.quest_id = q.id and p.user_id = v_uid where p.completed_at is not null), '[]'::jsonb),
    'reward', v_reward));
end $$;
