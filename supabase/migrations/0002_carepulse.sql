-- Deleting a journal entry also removes any summary that repeats it.
create function private.forget_deleted_entry() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.carepulse_summaries s
  where s.circle_id = old.circle_id
    and s.content::text like '%' || old.id::text || '%';
  return null;
end;
$$;

create trigger forget_deleted_entry
after delete on public.journal_entries
for each row execute function private.forget_deleted_entry();

revoke all on function private.forget_deleted_entry() from public;

-- The CarePulse function saves summaries with the server's own key.
grant select, insert, update on public.carepulse_summaries to service_role;
