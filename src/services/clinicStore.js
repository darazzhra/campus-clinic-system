import { supabase } from './supabase.js';

export async function fetchClinicSnapshot() {
  const [
    { data: categories, error: errCat },
    { data: schedules, error: errSch },
    { data: appointments, error: errApt },
    { data: tickets, error: errTkt },
    { data: consultations, error: errCon },
    { data: logs, error: errLog },
    { data: users, error: errUsr },
  ] = await Promise.all([
    supabase.from('service_categories').select('*').order('category_id', { ascending: true }),
    supabase.from('clinic_schedules').select('*').order('start_time', { ascending: true }),
    supabase.from('appointments').select('*').order('created_at', { ascending: false }),
    supabase.from('queue_tickets').select('*').order('ticket_id', { ascending: true }),
    supabase.from('consultations').select('*').order('completed_at', { ascending: false }),
    supabase.from('audit_logs').select('*').order('logged_at', { ascending: false }).limit(30),
    supabase.from('users').select('user_id, full_name, role, student_nim, email'),
  ]);

  const firstErr = errCat || errSch || errApt || errTkt || errCon || errLog || errUsr;
  if (firstErr) throw firstErr;

  const catMap = new Map((categories || []).map((c) => [c.category_id, c]));
  const userMap = new Map((users || []).map((u) => [u.user_id, u]));

  const enrichedSchedules = (schedules || []).map((s) => ({
    ...s,
    service_categories: catMap.get(s.category_id) || { name: 'General Consultation', default_duration_min: 15 },
  }));
  const schMap = new Map(enrichedSchedules.map((s) => [s.schedule_id, s]));

  const enrichedAppointments = (appointments || []).map((a) => ({
    ...a,
    users: userMap.get(a.student_id) || null,
    clinic_schedules: schMap.get(a.schedule_id) || null,
    service_categories: catMap.get(a.category_id) || null,
  }));

  const enrichedTickets = (tickets || []).map((t) => ({
    ...t,
    users: userMap.get(t.student_id) || null,
    clinic_schedules: schMap.get(t.schedule_id) || null,
  }));

  const enrichedLogs = (logs || []).map((l) => ({
    ...l,
    users: userMap.get(l.actor_id) || null,
  }));

  return {
    categories: categories || [],
    schedules: enrichedSchedules,
    appointments: enrichedAppointments,
    tickets: enrichedTickets,
    consultations: consultations || [],
    logs: enrichedLogs,
    users: users || [],
  };
}

export async function logAudit(entityType, entityId, actorId, previousStatus, newStatus) {
  await supabase.from('audit_logs').insert({
    entity_type: entityType,
    entity_id: entityId,
    actor_id: actorId || null,
    previous_status: previousStatus,
    new_status: newStatus,
  });
}

export function getScheduleSlotsInfo(schedule, appointments, tickets) {
  const activeBooked = appointments.filter(
    (a) => a.schedule_id === schedule.schedule_id && a.status !== 'Rejected'
  ).length;
  const activeWalkin = tickets.filter(
    (t) => t.schedule_id === schedule.schedule_id && t.arrival_type === 'Walk-In' && t.status !== 'no_show'
  ).length;

  return {
    bookedRemaining: Math.max(0, schedule.booked_capacity - activeBooked),
    walkinRemaining: Math.max(0, schedule.walkin_buffer_capacity - activeWalkin),
  };
}

export function sortActiveQueue(tickets) {
  const active = tickets.filter((t) => t.status === 'in_service' || t.status === 'waiting');
  return active.sort((a, b) => {
    if (a.status === 'in_service' && b.status !== 'in_service') return -1;
    if (b.status === 'in_service' && a.status !== 'in_service') return 1;
    if (a.priority_level === 'Emergency' && b.priority_level !== 'Emergency') return -1;
    if (b.priority_level === 'Emergency' && a.priority_level !== 'Emergency') return 1;
    return a.ticket_id - b.ticket_id;
  });
}