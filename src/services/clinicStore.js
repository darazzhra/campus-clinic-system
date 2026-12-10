// Core Clinic Engine & Business Rules Validator (Lane 4: Campus Clinic System)

const STORAGE_KEY = "campus_clinic_state_v1";

export const DEMO_ACCOUNTS = {
  student: {
    id: "usr-student-1",
    email: "student@university.edu",
    password: "Student123!",
    student_id: "2023101001",
    full_name: "Dara Azzahra",
    phone: "0812-3456-7890",
    role: "student",
  },
  clinic_staff: {
    id: "usr-staff-1",
    email: "staff@university.edu",
    password: "Staff123!",
    student_id: null,
    full_name: "Rina Kartika (Coordinator)",
    phone: "021-555-0101",
    role: "clinic_staff",
  },
  practitioner: {
    id: "usr-doc-1",
    email: "doctor@university.edu",
    password: "Doctor123!",
    student_id: null,
    full_name: "dr. Hendra Pratama",
    phone: "021-555-0102",
    role: "practitioner",
  },
};

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function generateRefId() {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `APT-${new Date().getFullYear()}-${rand}`;
}

function generateTicketCode(prefix, count) {
  return `${prefix}-${String(count).padStart(3, "0")}`;
}

function createInitialState() {
  const today = todayStr();
  return {
    schedules: [
      {
        id: "sch-1",
        date: today,
        category: "General Consultation",
        practitioner_id: "usr-doc-1",
        practitioner_name: "dr. Hendra Pratama",
        room_name: "Consultation Room A",
        open_time: "08:00",
        close_time: "16:00",
        duration_min: 15,
        booked_capacity: 12,
        walkin_buffer: 4,
      },
      {
        id: "sch-2",
        date: today,
        category: "Health Screening & Clearance",
        practitioner_id: "usr-doc-1",
        practitioner_name: "dr. Hendra Pratama",
        room_name: "Screening Room B",
        open_time: "08:00",
        close_time: "15:00",
        duration_min: 20,
        booked_capacity: 10,
        walkin_buffer: 3,
      },
      {
        id: "sch-3",
        date: today,
        category: "Nursing & First Aid",
        practitioner_id: "usr-doc-1",
        practitioner_name: "Ns. Sari Wulandari",
        room_name: "Treatment Room C",
        open_time: "08:00",
        close_time: "17:00",
        duration_min: 15,
        booked_capacity: 15,
        walkin_buffer: 5,
      },
    ],
    appointments: [
      {
        id: "apt-101",
        reference_code: "APT-2026-1001",
        student_id: "usr-student-1",
        student_name: "Dara Azzahra",
        student_nim: "2023101001",
        student_phone: "0812-3456-7890",
        schedule_id: "sch-1",
        category: "General Consultation",
        preferred_date: today,
        preferred_time: "09:00",
        symptoms: "Demam ringan dan sakit tenggorokan sejak kemarin.",
        status: "Approved",
        proposed_time: null,
        disposition_note: "Approved for morning session.",
        queue_status: "not_arrived",
        ticket_code: null,
        arrival_type: "Pre-Booked",
        priority_level: "Normal",
        is_late_flagged: false,
        checked_in_at: null,
        completed_at: null,
        clinical_notes: "",
        created_at: new Date(Date.now() - 3600000).toISOString(),
      },
      {
        id: "apt-102",
        reference_code: "APT-2026-1002",
        student_id: "usr-student-2",
        student_name: "Bima Sakti",
        student_nim: "2023101045",
        student_phone: "0813-9988-7766",
        schedule_id: "sch-1",
        category: "General Consultation",
        preferred_date: today,
        preferred_time: "08:30",
        symptoms: "Sakit kepala dan pusing.",
        status: "Approved",
        proposed_time: null,
        disposition_note: "Confirmed.",
        queue_status: "waiting",
        ticket_code: "Q-001",
        arrival_type: "Pre-Booked",
        priority_level: "Normal",
        is_late_flagged: false,
        checked_in_at: new Date(Date.now() - 900000).toISOString(),
        completed_at: null,
        clinical_notes: "",
        created_at: new Date(Date.now() - 7200000).toISOString(),
      },
      {
        id: "apt-103",
        reference_code: "APT-2026-1003",
        student_id: "usr-student-3",
        student_name: "Nadia Putri",
        student_nim: "2022101088",
        student_phone: "0857-1122-3344",
        schedule_id: "sch-2",
        category: "Health Screening & Clearance",
        preferred_date: today,
        preferred_time: "10:30",
        symptoms: "Surat keterangan sehat untuk kegiatan KKN.",
        status: "Pending",
        proposed_time: null,
        disposition_note: "",
        queue_status: "not_arrived",
        ticket_code: null,
        arrival_type: "Pre-Booked",
        priority_level: "Normal",
        is_late_flagged: false,
        checked_in_at: null,
        completed_at: null,
        clinical_notes: "",
        created_at: new Date(Date.now() - 1800000).toISOString(),
      },
    ],
    auditLogs: [
      {
        id: "log-1",
        timestamp: new Date().toISOString(),
        actor: "Campus Clinic System",
        action: "Initialized operational schedules and queue rules",
      },
    ],
  };
}

export function getState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const initial = createInitialState();
    saveState(initial);
    return initial;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const initial = createInitialState();
    saveState(initial);
    return initial;
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetDemoState() {
  const fresh = createInitialState();
  saveState(fresh);
  return fresh;
}

function logEvent(state, actor, action) {
  state.auditLogs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: new Date().toISOString(),
    actor,
    action,
  });
}

export function getScheduleAvailability(state, scheduleId) {
  const sch = state.schedules.find((s) => s.id === scheduleId);
  if (!sch) return { bookedUsed: 0, bookedLeft: 0, walkinUsed: 0, walkinLeft: 0 };

  const activeForSch = state.appointments.filter(
    (a) => a.schedule_id === scheduleId && a.status !== "Rejected" && a.queue_status !== "no_show"
  );
  const bookedUsed = activeForSch.filter((a) => a.arrival_type === "Pre-Booked").length;
  const walkinUsed = activeForSch.filter((a) => a.arrival_type === "Walk-In").length;

  return {
    bookedUsed,
    bookedLeft: Math.max(0, sch.booked_capacity - bookedUsed),
    walkinUsed,
    walkinLeft: Math.max(0, sch.walkin_buffer - walkinUsed),
  };
}

export function submitBooking({ student, scheduleId, preferredDate, preferredTime, phone, symptoms }) {
  const state = getState();
  const sch = state.schedules.find((s) => s.id === scheduleId);
  if (!sch) throw new Error("Selected clinical service schedule not found.");

  if (preferredTime < sch.open_time || preferredTime > sch.close_time) {
    throw new Error(
      `Outside operational window (${sch.open_time} - ${sch.close_time}). Please pick a valid session time.`
    );
  }

  const { bookedLeft } = getScheduleAvailability(state, scheduleId);
  if (bookedLeft <= 0) {
    throw new Error("Slot capacity is full for this service schedule. Please select another service or date.");
  }

  const duplicate = state.appointments.find(
    (a) =>
      a.student_id === student.id &&
      a.preferred_date === preferredDate &&
      a.preferred_time === preferredTime &&
      a.status !== "Rejected"
  );
  if (duplicate) {
    throw new Error(`Double-booking prevented: You already have booking ${duplicate.reference_code} at ${preferredTime}.`);
  }

  const newApt = {
    id: `apt-${Date.now()}`,
    reference_code: generateRefId(),
    student_id: student.id,
    student_name: student.full_name,
    student_nim: student.student_id,
    student_phone: phone || student.phone || "-",
    schedule_id: sch.id,
    category: sch.category,
    preferred_date: preferredDate,
    preferred_time: preferredTime,
    symptoms: symptoms.trim(),
    status: "Pending",
    proposed_time: null,
    disposition_note: "",
    queue_status: "not_arrived",
    ticket_code: null,
    arrival_type: "Pre-Booked",
    priority_level: "Normal",
    is_late_flagged: false,
    checked_in_at: null,
    completed_at: null,
    clinical_notes: "",
    created_at: new Date().toISOString(),
  };

  state.appointments.unshift(newApt);
  logEvent(state, `${student.full_name} (Student)`, `Submitted booking ${newApt.reference_code} (${sch.category})`);
  saveState(state);
  return newApt;
}

export function respondToReschedule(appointmentId, accept) {
  const state = getState();
  const apt = state.appointments.find((a) => a.id === appointmentId);
  if (!apt || apt.status !== "Rescheduled") throw new Error("Reschedule proposal not found.");

  if (accept) {
    apt.preferred_time = apt.proposed_time || apt.preferred_time;
    apt.status = "Approved";
    apt.disposition_note = `${apt.disposition_note} (Student accepted new time ${apt.preferred_time})`;
    logEvent(state, apt.student_name, `Accepted rescheduled slot ${apt.preferred_time} for ${apt.reference_code}`);
  } else {
    apt.status = "Rejected";
    apt.disposition_note = "Student declined proposed alternative slot.";
    logEvent(state, apt.student_name, `Declined rescheduled slot for ${apt.reference_code}`);
  }
  saveState(state);
  return apt;
}

export function saveMasterSchedule({ id, date, category, practitioner_name, room_name, open_time, close_time, duration_min, booked_capacity, walkin_buffer }) {
  const state = getState();
  if (id) {
    const existing = state.schedules.find((s) => s.id === id);
    if (existing) {
      Object.assign(existing, {
        date,
        category,
        practitioner_name,
        room_name,
        open_time,
        close_time,
        duration_min: Number(duration_min),
        booked_capacity: Number(booked_capacity),
        walkin_buffer: Number(walkin_buffer),
      });
      logEvent(state, "Clinic Staff", `Updated master schedule for ${category}`);
    }
  } else {
    state.schedules.push({
      id: `sch-${Date.now()}`,
      date,
      category,
      practitioner_id: "usr-doc-1",
      practitioner_name,
      room_name,
      open_time,
      close_time,
      duration_min: Number(duration_min),
      booked_capacity: Number(booked_capacity),
      walkin_buffer: Number(walkin_buffer),
    });
    logEvent(state, "Clinic Staff", `Created new schedule block for ${category}`);
  }
  saveState(state);
}

export function triageAppointment(appointmentId, { decision, proposedTime, note }) {
  const state = getState();
  const apt = state.appointments.find((a) => a.id === appointmentId);
  if (!apt) throw new Error("Appointment not found.");

  if (decision === "Rescheduled" && !proposedTime) {
    throw new Error("Please enter a proposed alternative time for rescheduling.");
  }
  if (decision === "Rejected" && !note?.trim()) {
    throw new Error("Please provide a documented rationale for rejection.");
  }

  apt.status = decision;
  apt.proposed_time = decision === "Rescheduled" ? proposedTime : null;
  apt.disposition_note = note?.trim() || (decision === "Approved" ? "Approved by clinic coordinator." : "");
  logEvent(state, "Clinic Staff", `Marked ${apt.reference_code} as ${decision}`);
  saveState(state);
  return apt;
}

export function checkInAppointment(appointmentId, { simulateLateOver15Min = false } = {}) {
  const state = getState();
  const apt = state.appointments.find((a) => a.id === appointmentId);
  if (!apt) throw new Error("Appointment not found.");
  if (apt.status !== "Approved") throw new Error("Only Approved appointments can be checked in.");

  const scheduledDateTime = new Date(`${apt.preferred_date}T${apt.preferred_time}:00`);
  const diffMinutes = simulateLateOver15Min
    ? 22
    : Math.floor((Date.now() - scheduledDateTime.getTime()) / 60000);

  if (diffMinutes > 15) {
    apt.is_late_flagged = true;
    logEvent(
      state,
      "Campus Clinic System",
      `15-min grace period exceeded (${diffMinutes}m late) flagged for ${apt.reference_code}`
    );
    saveState(state);
    return { flaggedLate: true, diffMinutes, appointment: apt };
  }

  const existingTickets = state.appointments.filter((a) => a.ticket_code).length + 1;
  apt.ticket_code = generateTicketCode("Q", existingTickets);
  apt.queue_status = "waiting";
  apt.checked_in_at = new Date().toISOString();
  apt.is_late_flagged = false;
  logEvent(state, "Clinic Staff", `Checked in ${apt.reference_code} → Ticket ${apt.ticket_code}`);
  saveState(state);
  return { flaggedLate: false, appointment: apt };
}

export function markAsNoShow(appointmentId) {
  const state = getState();
  const apt = state.appointments.find((a) => a.id === appointmentId);
  if (!apt) throw new Error("Appointment not found.");
  apt.queue_status = "no_show";
  apt.disposition_note = "Marked No-Show (exceeded 15-minute check-in grace window).";
  logEvent(state, "Clinic Staff", `Marked ${apt.reference_code} as No-Show`);
  saveState(state);
}

export function registerWalkIn({ studentName, studentNim, phone, scheduleId, symptoms, priorityLevel = "Normal" }) {
  const state = getState();
  const sch = state.schedules.find((s) => s.id === scheduleId);
  if (!sch) throw new Error("Schedule not found.");

  if (priorityLevel !== "Emergency") {
    const { walkinLeft } = getScheduleAvailability(state, scheduleId);
    if (walkinLeft <= 0) {
      throw new Error(`Walk-in buffer is full (0 of ${sch.walkin_buffer} left) for ${sch.category}.`);
    }
  }

  const existingTickets = state.appointments.filter((a) => a.ticket_code).length + 1;
  const prefix = priorityLevel === "Emergency" ? "EMG" : priorityLevel === "Priority" ? "PRI" : "W";
  const ticketCode = generateTicketCode(prefix, existingTickets);

  const walkinApt = {
    id: `apt-${Date.now()}`,
    reference_code: generateRefId(),
    student_id: "walkin-guest",
    student_name: studentName.trim(),
    student_nim: studentNim.trim(),
    student_phone: phone?.trim() || "-",
    schedule_id: sch.id,
    category: sch.category,
    preferred_date: sch.date,
    preferred_time: new Date().toTimeString().slice(0, 5),
    symptoms: symptoms.trim(),
    status: "Approved",
    proposed_time: null,
    disposition_note: `${priorityLevel} walk-in admission`,
    queue_status: "waiting",
    ticket_code: ticketCode,
    arrival_type: "Walk-In",
    priority_level: priorityLevel,
    is_late_flagged: false,
    checked_in_at: new Date().toISOString(),
    completed_at: null,
    clinical_notes: "",
    created_at: new Date().toISOString(),
  };

  state.appointments.unshift(walkinApt);
  logEvent(state, "Clinic Staff", `Issued ${priorityLevel} ticket ${ticketCode} for ${studentName}`);
  saveState(state);
  return walkinApt;
}

export function updateQueueStatus(appointmentId, newQueueStatus, { clinicalNotes = "", actor = "Clinic Staff" } = {}) {
  const state = getState();
  const apt = state.appointments.find((a) => a.id === appointmentId);
  if (!apt) throw new Error("Queue record not found.");

  apt.queue_status = newQueueStatus;
  if (clinicalNotes) apt.clinical_notes = clinicalNotes;
  if (newQueueStatus === "completed") {
    apt.completed_at = new Date().toISOString();
  }
  logEvent(state, actor, `Ticket ${apt.ticket_code || apt.reference_code} transitioned to ${newQueueStatus.toUpperCase()}`);
  saveState(state);
  return apt;
}

export function getOrderedActiveQueue(state) {
  const weight = { Emergency: 3, Priority: 2, Normal: 1 };
  const active = state.appointments.filter((a) => a.queue_status === "in_service" || a.queue_status === "waiting");

  active.sort((a, b) => {
    if (a.queue_status === "in_service" && b.queue_status !== "in_service") return -1;
    if (b.queue_status === "in_service" && a.queue_status !== "in_service") return 1;
    const pDiff = (weight[b.priority_level] || 1) - (weight[a.priority_level] || 1);
    if (pDiff !== 0) return pDiff;
    return new Date(a.checked_in_at || a.created_at) - new Date(b.checked_in_at || b.created_at);
  });

  let waitingIndex = 0;
  return active.map((item) => {
    const sch = state.schedules.find((s) => s.id === item.schedule_id);
    const estWaitMin = item.queue_status === "in_service" ? 0 : waitingIndex * (sch?.duration_min || 15);
    if (item.queue_status === "waiting") waitingIndex += 1;
    return {
      ...item,
      room_name: sch?.room_name || "Room A",
      practitioner_name: sch?.practitioner_name || "Doctor",
      estimated_wait_min: estWaitMin,
    };
  });
}