create policy "service role manages match runs"
on public.opportunity_match_runs for all to service_role
using (true) with check (true);

create policy "service role manages match results"
on public.opportunity_match_results for all to service_role
using (true) with check (true);

create policy "service role manages match exposures"
on public.opportunity_match_exposures for all to service_role
using (true) with check (true);
