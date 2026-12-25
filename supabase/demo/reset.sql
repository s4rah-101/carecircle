-- Puts the demo family back to the start of the demo. Run it in the SQL editor.
-- It deletes everything recorded in ONE circle and adds a made-up week that
-- ends now. It stops, changing nothing, unless that circle's notes still begin
-- with "Made-up", so it can't wipe a real family's records.
do $$
declare
  circle constant uuid := '749661b3-64a8-463e-a9b9-68d649e3c677';
  today constant date := (now() at time zone 'Asia/Kolkata')::date;
  midnight constant timestamptz := today::timestamp at time zone 'Asia/Kolkata';
  sarah uuid;
  rahul uuid;
  meena uuid;
begin
  if not exists (select 1 from public.care_circles where id = circle and notes like 'Made-up%') then
    raise exception 'Stopped: this is not the made-up demo circle.';
  end if;
  select user_id into sarah from public.circle_members where circle_id = circle and role = 'coordinator';
  select user_id into rahul from public.circle_members where circle_id = circle and role = 'family' order by joined_at limit 1;
  select user_id into meena from public.circle_members where circle_id = circle and role = 'caregiver' order by joined_at limit 1;
  if sarah is null or rahul is null or meena is null then
    raise exception 'Stopped: the demo needs a coordinator, a family member and a caregiver.';
  end if;

  update public.profiles set full_name = 'Rahul Sharma' where id = rahul and full_name = 'Rahul test';
  update public.profiles set full_name = 'Meena Patel' where id = meena and full_name = 'Meena test';
  update public.care_circles
  set elder_name = 'Papa', city = 'Ahmedabad',
      notes = 'Made-up demo profile. Prefers morning visits, and tea without sugar.'
  where id = circle;

  delete from public.carepulse_summaries where circle_id = circle;
  delete from public.journal_entries where circle_id = circle;
  delete from public.care_tasks where circle_id = circle;
  delete from public.appointments where circle_id = circle;
  delete from public.stories where circle_id = circle;

  insert into public.journal_entries (circle_id, author_id, category, body, created_at) values
    (circle, meena, 'activity', 'Walked two rounds of the garden and watered his tulsi plant.', (today - 5 + time '18:10') at time zone 'Asia/Kolkata'),
    (circle, rahul, 'mood', 'Watched the cricket with him. He was in great spirits and told the 1983 story again.', (today - 4 + time '20:30') at time zone 'Asia/Kolkata'),
    (circle, meena, 'observation', 'Seemed more tired than usual and skipped the evening walk.', (today - 3 + time '18:40') at time zone 'Asia/Kolkata'),
    (circle, sarah, 'general', 'Long video call. He asked when everyone is coming home next.', (today - 2 + time '21:00') at time zone 'Asia/Kolkata'),
    (circle, meena, 'meals', 'Left half of his lunch. Said he was not very hungry.', (today - 1 + time '13:45') at time zone 'Asia/Kolkata'),
    -- Today's updates always sit a little before now, whatever time the demo is.
    (circle, meena, 'meals', 'Finished his whole meal and asked for more dal.', greatest(midnight, now() - interval '3 hours')),
    (circle, rahul, 'mood', 'Spoke on the phone. He was cheerful and wants to see the photo album.', greatest(midnight, now() - interval '1 hour'));

  insert into public.care_tasks (circle_id, title, assignee_id, due_at, status, completed_at, completed_by, created_by) values
    (circle, 'Fix the bathroom light', rahul, null, 'done', (today - 4 + time '17:00') at time zone 'Asia/Kolkata', rahul, sarah),
    (circle, 'Collect medicines', rahul, (today - 1 + time '23:59:59') at time zone 'Asia/Kolkata', 'done', (today - 1 + time '19:15') at time zone 'Asia/Kolkata', rahul, sarah),
    (circle, 'Change the bed sheets', meena, midnight + interval '1 day - 1 second', 'done', greatest(midnight, now() - interval '2 hours'), meena, sarah);

  insert into public.care_tasks (circle_id, title, notes, assignee_id, due_at, created_by) values
    (circle, 'Pay the pharmacy bill', null, sarah, midnight - interval '1 second', sarah),
    (circle, 'Walk in the garden together', 'He likes to sit by the tulsi afterwards.', meena, midnight + interval '1 day - 1 second', sarah),
    (circle, 'Find last month''s reports', 'Needed for the check-up.', rahul, midnight + interval '2 days - 1 second', sarah),
    (circle, 'Book the eye check-up', null, null, null, sarah);

  insert into public.appointments (circle_id, title, doctor, location, notes, starts_at, companion_id, created_by) values
    (circle, 'Dentist', 'Dr. Example', 'Smile Clinic', null, (today - 5 + time '11:00') at time zone 'Asia/Kolkata', rahul, sarah),
    (circle, 'Regular check-up', 'Dr. Example', 'City Clinic', 'Bring last month''s reports.', (today + 2 + time '10:30') at time zone 'Asia/Kolkata', sarah, sarah),
    (circle, 'Physiotherapy session', null, 'City Clinic', 'Wear comfortable shoes.', (today + 4 + time '09:30') at time zone 'Asia/Kolkata', null, sarah);

  insert into public.stories (circle_id, author_id, question, answer, created_at) values
    (circle, sarah, 'What did your mother cook best?', 'Undhiyu, every winter. The whole lane could smell it, and somehow the whole lane was invited.', (today - 9 + time '20:15') at time zone 'Asia/Kolkata'),
    (circle, rahul, 'What did you buy with your first salary?', 'A radio. We carried it up to the terrace and nobody slept that night.', (today - 6 + time '19:30') at time zone 'Asia/Kolkata'),
    (circle, meena, 'What games did you play as a child?', 'Gilli danda, until I broke the neighbour''s window. Then we played very quietly.', (today - 2 + time '17:20') at time zone 'Asia/Kolkata');
end;
$$;
