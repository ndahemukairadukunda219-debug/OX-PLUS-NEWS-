-- OX+ NEWS: run this upgrade in Supabase SQL Editor once.
-- Stores only the referring website hostname; no IP address or full referrer URL.
alter table public.visitor_logs add column if not exists referrer_host text;
create index if not exists visitor_logs_referrer_created_idx on public.visitor_logs(referrer_host,created_at desc);
create or replace function public.track_public_visit(p_visitor_id uuid,p_page_path text,p_referrer_host text)
returns void language plpgsql security definer set search_path=public as $function$
begin
 if p_visitor_id is null or p_page_path is null or char_length(p_page_path) not between 1 and 200 or left(p_page_path,1)<>'/' then return; end if;
 insert into public.visitor_logs(visitor_id,page_path,referrer_host)
 values(p_visitor_id,p_page_path,case when p_referrer_host is null or char_length(p_referrer_host)>253 then null else lower(p_referrer_host) end);
end;
$function$;
revoke all on function public.track_public_visit(uuid,text,text) from public;
grant execute on function public.track_public_visit(uuid,text,text) to anon,authenticated;
create or replace function public.get_content_analytics()
returns jsonb language plpgsql stable security definer set search_path=public as $function$
declare result jsonb;
begin
 if not public.is_admin() then raise exception 'Not authorized'; end if;
 select jsonb_build_object(
  'top_articles',coalesce((select jsonb_agg(jsonb_build_object('title',ranked.title,'view_count',ranked.view_count) order by ranked.view_count desc)
   from (select title,view_count from public.articles where status='published' order by view_count desc,published_at desc limit 5) ranked),'[]'::jsonb),
  'top_referrers',coalesce((select jsonb_agg(jsonb_build_object('referrer_host',sources.referrer_host,'visits',sources.visits) order by sources.visits desc)
   from (select referrer_host,count(*)::bigint as visits from public.visitor_logs where created_at>=now()-interval '30 days' and referrer_host is not null group by referrer_host order by count(*) desc limit 5) sources),'[]'::jsonb)
 ) into result;
 return result;
end;
$function$;
revoke all on function public.get_content_analytics() from public;
grant execute on function public.get_content_analytics() to authenticated;
