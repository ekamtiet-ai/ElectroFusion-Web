-- Run once in a separate Supabase test project, as the project owner.
begin;
create schema ef_bootcamp;
revoke all on schema ef_bootcamp from public, anon, authenticated;
create table ef_bootcamp.reviewers (
  account uuid primary key references auth.users(id) on delete cascade
);
create table ef_bootcamp.responses (
  id uuid primary key default gen_random_uuid(),
  account uuid unique not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  contact text not null, team text not null, members jsonb not null,
  txn text not null, domain text not null, mime text not null, proof bytea not null
);
alter table ef_bootcamp.reviewers enable row level security;
alter table ef_bootcamp.responses enable row level security;
revoke all on all tables in schema ef_bootcamp from public, anon, authenticated;

create function public.submit_bootcamp(team text, members jsonb, txn text, domain text, mime text, image text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  contact_email text;
  payload bytea;
  person jsonb;
  receipt uuid;
begin
  select email into contact_email from auth.users
    where id=who and email_confirmed_at is not null;
  if contact_email is null then
    raise insufficient_privilege using message='Verify email first';
  end if;
  if (length(trim(team)) between 1 and 100 and length(trim(txn)) between 1 and 100
      and length(trim(domain)) between 1 and 250 and jsonb_typeof(members)='array'
      and jsonb_array_length(members) between 3 and 5 and length(image) between 1 and 13981016) is not true then
    raise exception 'Invalid response';
  end if;
  for person in select value from jsonb_array_elements(members) loop
    if (jsonb_typeof(person->'name')='string' and length(trim(person->>'name')) between 1 and 100
        and jsonb_typeof(person->'roll')='string' and length(trim(person->>'roll')) between 1 and 100
        and jsonb_typeof(person->'email')='string' and length(person->>'email')<=254
        and (person->>'email') ~ '^[^[:space:]@]+@[^[:space:]@]+$'
        and person - 'name' - 'roll' - 'email' = '{}'::jsonb) is not true then
      raise exception 'Invalid member';
    end if;
  end loop;
  payload := decode(image,'base64');
  if (octet_length(payload) between 12 and 10485760 and
    case mime
      when 'image/png' then substr(payload,1,8)=decode('89504e470d0a1a0a','hex')
      when 'image/jpeg' then substr(payload,1,3)=decode('ffd8ff','hex')
      when 'image/webp' then substr(payload,1,4)=decode('52494646','hex') and substr(payload,9,4)=decode('57454250','hex')
      else false end) is not true then
    raise exception 'Invalid image';
  end if;
  insert into ef_bootcamp.responses(account,contact,team,members,txn,domain,mime,proof)
    values(who,contact_email,team,members,txn,domain,mime,payload) returning id into receipt;
  return receipt;
end $$;

create function public.bootcamp_responses()
returns table(id uuid,created_at timestamptz,contact text,team text,members jsonb,txn text,domain text,mime text)
language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from ef_bootcamp.reviewers where account=auth.uid()) then
    raise insufficient_privilege using message='Reviewers only';
  end if;
  return query select r.id,r.created_at,r.contact,r.team,r.members,r.txn,r.domain,r.mime
    from ef_bootcamp.responses r order by r.created_at desc;
end $$;

create function public.bootcamp_proof(response_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from ef_bootcamp.reviewers where account=auth.uid()) then
    raise insufficient_privilege using message='Reviewers only';
  end if;
  return (select replace(encode(proof,'base64'),chr(10),'') from ef_bootcamp.responses where id=response_id);
end $$;

revoke execute on function public.submit_bootcamp, public.bootcamp_responses, public.bootcamp_proof from public, anon;
grant execute on function public.submit_bootcamp, public.bootcamp_responses, public.bootcamp_proof to authenticated;
commit;
