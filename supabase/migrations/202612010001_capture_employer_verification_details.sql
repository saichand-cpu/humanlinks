-- Capture employer evidence at registration so the automated verification workflow
-- has company identifiers and website data to evaluate. This does not mark a
-- company as verified; authoritative checks require a connected verification provider.
create or replace function public.handle_portal_signup()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'auth'
as $function$
declare
  acct text := coalesce(new.raw_user_meta_data->>'account_type','');
  v_candidate uuid;
  v_company text := nullif(trim(new.raw_user_meta_data->>'company_name'),'');
  v_gstin text := nullif(upper(trim(new.raw_user_meta_data->>'gstin')),'');
  v_website text := nullif(trim(new.raw_user_meta_data->>'website'),'');
begin
  if acct='seeker' then
    insert into public.candidate_profiles(auth_user_id,full_name,email,phone,city,country,desired_roles,skills,qualification,source,source_permission_status,pipeline_status)
    values(new.id,coalesce(nullif(new.raw_user_meta_data->>'full_name',''),'New candidate'),new.email,
      nullif(new.raw_user_meta_data->>'phone',''),nullif(new.raw_user_meta_data->>'city',''),
      coalesce(nullif(new.raw_user_meta_data->>'country',''),'India'),'{}','{}',null,'direct','pending','new')
    on conflict(auth_user_id) do nothing;
    select id into v_candidate from public.candidate_profiles where auth_user_id=new.id;
    if coalesce(new.raw_user_meta_data->>'recruitment_consent','false')='true' and v_candidate is not null then
      insert into public.candidate_consents(candidate_id,consent_type,status,notice_version,evidence,captured_by,granted_at)
      values(v_candidate,'recruitment_processing','granted','candidate-registration-v1',
        'Candidate affirmatively checked the recruitment-processing consent during account registration; notice candidate-registration-v1.',new.id,now());
    end if;
  elsif acct='employer' then
    insert into public.employers(auth_user_id,company_name,industry,company_email,company_phone,contact_name,website,gstin,status)
    values(new.id,coalesce(v_company,'Company details required'),
      nullif(trim(new.raw_user_meta_data->>'industry'),''),new.email,
      nullif(trim(new.raw_user_meta_data->>'phone'),''),nullif(trim(new.raw_user_meta_data->>'contact_name'),''),
      v_website,v_gstin,'verification_pending')
    on conflict(auth_user_id) do update set
      company_name=excluded.company_name,
      industry=excluded.industry,
      company_email=excluded.company_email,
      company_phone=excluded.company_phone,
      contact_name=excluded.contact_name,
      website=excluded.website,
      gstin=excluded.gstin,
      updated_at=now();
  end if;
  return new;
end
$function$;