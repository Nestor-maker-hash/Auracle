import { createClient } from "@/lib/supabase/server";

export async function getAuthenticatedPerson() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    return { supabase, user: null, personId: null };
  }

  const { data: account, error: accountError } = await supabase
    .from("person_accounts")
    .select("person_id")
    .eq("auth_user_id", authData.user.id)
    .single();

  if (accountError || !account?.person_id) {
    return { supabase, user: authData.user, personId: null };
  }

  return { supabase, user: authData.user, personId: account.person_id as string };
}
