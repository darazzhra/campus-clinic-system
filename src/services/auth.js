import { requireSupabase } from "./supabase.js";

async function fetchProfile(userId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("profiles")
    .select("id, full_name, campus_email, student_id, role, is_active")
    .eq("id", userId)
    .single();

  if (error) throw new Error("Your account profile could not be found. Please contact the clinic administrator.");
  if (!data.is_active) throw new Error("This account is inactive. Please contact the clinic administrator.");
  return data;
}

export async function signInStudent({ email, password, studentId }) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error("Invalid email or password.");

  try {
    const profile = await fetchProfile(data.user.id);
    if (profile.role !== "student" || profile.student_id?.toLowerCase() !== studentId.toLowerCase()) {
      await client.auth.signOut();
      throw new Error("The Student ID does not match this student account.");
    }
    return profile;
  } catch (error) {
    await client.auth.signOut();
    throw error;
  }
}

export async function signInStaff({ email, password }) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error("Invalid staff email or password.");

  try {
    const profile = await fetchProfile(data.user.id);
    if (profile.role !== "clinic_staff") {
      await client.auth.signOut();
      throw new Error("This account is not authorized for clinic staff access.");
    }
    return profile;
  } catch (error) {
    await client.auth.signOut();
    throw error;
  }
}

export async function getCurrentProfile() {
  const client = requireSupabase();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return null;
  return fetchProfile(user.id);
}

export async function signOut() {
  const client = requireSupabase();
  const { error } = await client.auth.signOut();
  if (error) throw error;
}
