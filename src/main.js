/* ==========================================================================
   CampusCare · President University Medical Center Controller
   ========================================================================== */

const STORAGE_KEY = "presuniv_clinic_state_v1";
const SESSION_KEY = "presuniv_clinic_current_user";

const DEMO_ACCOUNTS = {
  student: {
    id: "stu-01",
    role: "student",
    full_name: "Dara Azzahra",
    email: "student@student.president.ac.id",
    student_id: "001202300045",
    phone: "0812-3456-7890",
    password: "student123",
  },
  clinic_staff: {
    id: "stf-01",
    role: "clinic_staff",
    full_name: "Rina Maharani (Front Desk)",
    email: "staff@president.ac.id",
    password: "staff123",
  },
  practitioner: {
    id: "doc-01",
    role: "practitioner",
    full_name: "Dr. Nadia Kusuma",
    email: "doctor@president.ac.id",
    password: "doctor123",
  },
};

function createInitialState() {
  const today = new Date().toISOString().slice(0, 10);
  return {
    ticketCounter: 3,
    refCounter: 105,
    schedules: [
      {
        id: "sch-1",
        date: today,
        category: "General Consultation",
        practitioner_name: "Dr. Nadia Kusuma",
        room_name: "Room A",
        open_time: "08:00",
        close_time: "16:00",
        duration_min: 15,
        booked_capacity: 12,
        walkin_buffer: 5,
      },
      {
        id: "sch-2",
        date: today,
        category: "Dental Screening",
        practitioner_name: "Dr. Hendra Wijaya",
        room_name: "Room B",
        open_time: "09:00",
        close_time: "15:00",
        duration_min: 20,
        booked_capacity: 8,
        walkin_buffer: 3,
      },
      {
        id: "sch-3",
        date: today,
        category: "Student Wellness & Counseling",
        practitioner_name: "Dr. Sarah Putri",
        room_name: "Room C",
        open_time: "08:30",
        close_time: "16:00",
        duration_min: 30,
        booked_capacity: 6,
        walkin_buffer: 2,
      },
    ],
    appointments: [
      {
        id: "apt-1",
        reference_code: "REQ-101",
        student_id: "stu-01",
        student_name: "Dara Azzahra",
        student_nim: "001202300045",
        phone: "0812-3456-7890",
        schedule_id: "sch-1",
        category: "General Consultation",
        room_name: "Room A",
        preferred_date: today,
        preferred_time: "09:00",
        symptoms: "Persistent mild fever and sore throat since yesterday",
        status: "Approved",
        disposition_note: "Verified active PresUniv student status",
        proposed_time: "",
        arrival_type: "Pre-Booked",
        priority_level: "Normal",
        queue_status: "in_service",
        ticket_code: "Q-001",
        is_late_flagged: false,
        clinical_notes: "",
        created_at: Date.now() - 3600000,
      },
      {
        id: "apt-2",
        reference_code: "REQ-102",
        student_id: "stu-02",
        student_name: "Bagas Prakoso",
        student_nim: "001202300089",
        phone: "0813-9876-5432",
        schedule_id: "sch-1",
        category: "General Consultation",
        room_name: "Room A",
        preferred_date: today,
        preferred_time: "09:30",
        symptoms: "Acute dizziness and nausea after morning lab",
        status: "Approved",
        disposition_note: "Checked in at reception",
        proposed_time: "",
        arrival_type: "Walk-In",
        priority_level: "Normal",
        queue_status: "waiting",
        ticket_code: "Q-002",
        is_late_flagged: false,
        clinical_notes: "",
        created_at: Date.now() - 2400000,
      },
      {
        id: "apt-3",
        reference_code: "REQ-103",
        student_id: "stu-03",
        student_name: "Nabila Putri",
        student_nim: "001202300112",
        phone: "0857-1122-3344",
        schedule_id: "sch-2",
        category: "Dental Screening",
        room_name: "Room B",
        preferred_date: today,
        preferred_time: "10:00",
        symptoms: "Wisdom tooth pain on lower right jaw",
        status: "Approved",
        disposition_note: "Confirmed slot",
        proposed_time: "",
        arrival_type: "Pre-Booked",
        priority_level: "Normal",
        queue_status: "not_arrived",
        ticket_code: "",
        is_late_flagged: false,
        clinical_notes: "",
        created_at: Date.now() - 1800000,
      },
      {
        id: "apt-4",
        reference_code: "REQ-104",
        student_id: "stu-01",
        student_name: "Dara Azzahra",
        student_nim: "001202300045",
        phone: "0812-3456-7890",
        schedule_id: "sch-2",
        category: "Dental Screening",
        room_name: "Room B",
        preferred_date: today,
        preferred_time: "11:30",
        symptoms: "Routine dental scaling & checkup",
        status: "Pending",
        disposition_note: "",
        proposed_time: "",
        arrival_type: "Pre-Booked",
        priority_level: "Normal",
        queue_status: "not_arrived",
        ticket_code: "",
        is_late_flagged: false,
        clinical_notes: "",
        created_at: Date.now() - 600000,
      },
    ],
    auditLogs: [
      {
        actor: "PresUniv Clinic Engine",
        action: "Initialized CampusCare clinical session & automated 15-min grace rule",
        timestamp: Date.now() - 3600000,
      },
      {
        actor: "Clinic Staff",
        action: "Checked in REQ-101 (Dara Azzahra) -> Ticket Q-001",
        timestamp: Date.now() - 3000000,
      },
    ],
  };
}

function getState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    // fallback if storage unavailable
  }
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    // ignore quota errors
  }
}

function resetDemoState() {
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

function addAudit(state, actor, action) {
  state.auditLogs.unshift({ actor, action, timestamp: Date.now() });
}

function getScheduleAvailability(state, scheduleId) {
  const sch = state.schedules.find((s) => s.id === scheduleId);
  if (!sch) return { bookedUsed: 0, bookedLeft: 0, walkinUsed: 0, walkinLeft: 0 };

  const active = state.appointments.filter(
    (a) =>
      a.schedule_id === scheduleId &&
      a.status !== "Rejected" &&
      a.queue_status !== "no_show"
  );
  const bookedUsed = active.filter((a) => a.arrival_type === "Pre-Booked").length;
  const walkinUsed = active.filter((a) => a.arrival_type === "Walk-In").length;

  return {
    bookedUsed,
    bookedLeft: Math.max(0, sch.booked_capacity - bookedUsed),
    walkinUsed,
    walkinLeft: Math.max(0, sch.walkin_buffer - walkinUsed),
  };
}

function submitBooking({ student, scheduleId, preferredDate, preferredTime, phone, symptoms }) {
  const state = getState();
  const sch = state.schedules.find((s) => s.id === scheduleId);
  if (!sch) throw new Error("Selected clinic schedule not found.");

  const avail = getScheduleAvailability(state, scheduleId);
  if (avail.bookedLeft <= 0) {
    throw new Error("No pre-booked slots remaining for this service.");
  }

  state.refCounter += 1;
  const newApt = {
    id: "apt-" + Date.now(),
    reference_code: "REQ-" + state.refCounter,
    student_id: student.id,
    student_name: student.full_name,
    student_nim: student.student_id,
    phone,
    schedule_id: sch.id,
    category: sch.category,
    room_name: sch.room_name,
    preferred_date: preferredDate,
    preferred_time: preferredTime,
    symptoms,
    status: "Pending",
    disposition_note: "",
    proposed_time: "",
    arrival_type: "Pre-Booked",
    priority_level: "Normal",
    queue_status: "not_arrived",
    ticket_code: "",
    is_late_flagged: false,
    clinical_notes: "",
    created_at: Date.now(),
  };

  state.appointments.unshift(newApt);
  addAudit(state, student.full_name, `Submitted booking ${newApt.reference_code} (${sch.category})`);
  saveState(state);
  return newApt;
}

function triageAppointment(id, { decision, proposedTime = "", note = "" }) {
  const state = getState();
  const apt = state.appointments.find((a) => a.id === id);
  if (!apt) throw new Error("Appointment not found.");

  apt.status = decision;
  apt.disposition_note = note;
  if (decision === "Rescheduled") {
    apt.proposed_time = proposedTime;
  }
  addAudit(state, "Clinic Staff", `Triaged ${apt.reference_code} -> ${decision}`);
  saveState(state);
  return apt;
}

function respondToReschedule(id, accepted) {
  const state = getState();
  const apt = state.appointments.find((a) => a.id === id);
  if (!apt) return;

  if (accepted) {
    apt.preferred_time = apt.proposed_time || apt.preferred_time;
    apt.status = "Approved";
    apt.disposition_note = "Student accepted proposed reschedule slot";
    addAudit(state, apt.student_name, `Accepted reschedule for ${apt.reference_code} (${apt.preferred_time})`);
  } else {
    apt.status = "Rejected";
    apt.disposition_note = "Student declined proposed reschedule slot";
    addAudit(state, apt.student_name, `Declined reschedule for ${apt.reference_code}`);
  }
  saveState(state);
}

function checkInAppointment(id, { simulateLateOver15Min = false } = {}) {
  const state = getState();
  const apt = state.appointments.find((a) => a.id === id);
  if (!apt) throw new Error("Appointment not found.");

  if (simulateLateOver15Min) {
    apt.is_late_flagged = true;
    addAudit(state, "15-Min Grace Rule", `Flagged ${apt.reference_code} (${apt.student_name}) as >15 mins late`);
    saveState(state);
    return { flaggedLate: true, diffMinutes: 22 };
  }

  state.ticketCounter += 1;
  const code = "Q-" + String(state.ticketCounter).padStart(3, "0");
  apt.queue_status = "waiting";
  apt.ticket_code = code;
  apt.is_late_flagged = false;
  apt.created_at = Date.now();

  addAudit(state, "Clinic Staff", `Checked in ${apt.reference_code} -> Issued Ticket ${code}`);
  saveState(state);
  return { flaggedLate: false, ticket_code: code };
}

function markAsNoShow(id) {
  const state = getState();
  const apt = state.appointments.find((a) => a.id === id);
  if (!apt) return;
  apt.queue_status = "no_show";
  apt.status = "Rejected";
  apt.disposition_note = "Marked No-Show (>15 mins late arrival)";
  addAudit(state, "Clinic Staff", `Marked ${apt.reference_code} (${apt.student_name}) as No-Show`);
  saveState(state);
}

function registerWalkIn({ studentName, studentNim, scheduleId, priorityLevel, symptoms }) {
  const state = getState();
  const sch = state.schedules.find((s) => s.id === scheduleId);
  if (!sch) throw new Error("Clinic service not found.");

  const avail = getScheduleAvailability(state, scheduleId);
  if (priorityLevel !== "Emergency" && avail.walkinLeft <= 0) {
    throw new Error("Walk-in buffer slots are full for this service.");
  }

  state.refCounter += 1;
  state.ticketCounter += 1;
  const ticketCode = (priorityLevel === "Emergency" ? "E-" : "Q-") + String(state.ticketCounter).padStart(3, "0");

  const walkInApt = {
    id: "apt-" + Date.now(),
    reference_code: "WLK-" + state.refCounter,
    student_id: "wlk-" + studentNim,
    student_name: studentName,
    student_nim: studentNim,
    phone: "-",
    schedule_id: sch.id,
    category: sch.category,
    room_name: sch.room_name,
    preferred_date: sch.date,
    preferred_time: new Date().toTimeString().slice(0, 5),
    symptoms,
    status: "Approved",
    disposition_note: priorityLevel === "Emergency" ? "Emergency triage override" : "Walk-in admitted",
    proposed_time: "",
    arrival_type: "Walk-In",
    priority_level: priorityLevel,
    queue_status: "waiting",
    ticket_code: ticketCode,
    is_late_flagged: false,
    clinical_notes: "",
    created_at: Date.now(),
  };

  state.appointments.push(walkInApt);
  addAudit(state, "Clinic Staff", `Registered ${priorityLevel} walk-in ${studentName} -> Ticket ${ticketCode}`);
  saveState(state);
  return walkInApt;
}

function updateQueueStatus(id, newStatus, { clinicalNotes = "", actor = "Clinic Staff" } = {}) {
  const state = getState();
  const apt = state.appointments.find((a) => a.id === id);
  if (!apt) return;

  apt.queue_status = newStatus;
  if (clinicalNotes) apt.clinical_notes = clinicalNotes;
  addAudit(state, actor, `Updated ${apt.ticket_code} (${apt.student_name}) -> ${newStatus.toUpperCase()}`);
  saveState(state);
}

function saveMasterSchedule(data) {
  const state = getState();
  state.schedules.push({
    id: "sch-" + Date.now(),
    date: data.date,
    category: data.category,
    practitioner_name: data.practitioner_name,
    room_name: data.room_name,
    open_time: data.open_time,
    close_time: data.close_time,
    duration_min: Number(data.duration_min) || 15,
    booked_capacity: Number(data.booked_capacity) || 10,
    walkin_buffer: Number(data.walkin_buffer) || 4,
  });
  addAudit(state, "Clinic Staff", `Published master schedule: ${data.category} (${data.room_name})`);
  saveState(state);
}

function getOrderedActiveQueue(state) {
  const active = state.appointments.filter(
    (a) => a.queue_status === "in_service" || a.queue_status === "waiting"
  );

  active.sort((a, b) => {
    if (a.queue_status !== b.queue_status) {
      return a.queue_status === "in_service" ? -1 : 1;
    }
    if (a.priority_level !== b.priority_level) {
      return a.priority_level === "Emergency" ? -1 : 1;
    }
    return (a.created_at || 0) - (b.created_at || 0);
  });

  let waitingIdx = 0;
  return active.map((item) => {
    const est = item.queue_status === "in_service" ? 0 : ++waitingIdx * 12;
    return { ...item, estimated_wait_min: est };
  });
}

/* ==========================================================================
   UI CONTROLLER & EVENT BINDINGS
   ========================================================================== */

function initApp() {
  const $ = (sel) => document.querySelector(sel);

  let selectedLoginRole = "student";
  let currentUser = null;
  try {
    currentUser = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  } catch (e) {
    currentUser = null;
  }

  let activeStaffTab = "triage";
  let activeStudentTab = "book";
  let clockTimer = null;

  function esc(val) {
    return String(val ?? "").replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  function showToast(message, type = "info") {
    const container = $("#toastContainer");
    if (!container) return;
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  function setCurrentUser(user) {
    currentUser = user;
    try {
      if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {
      // ignore
    }
  }

  // 1. AUTH & ROLE SWITCHER
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  function setLoginRole(role) {
    selectedLoginRole = role;
    $("#studentRole").classList.toggle("active", role === "student");
    $("#staffRole").classList.toggle("active", role === "clinic_staff");
    $("#practitionerRole").classList.toggle("active", role === "practitioner");

    $("#studentFields").hidden = role !== "student";
    $("#staffFields").hidden = role === "student";
    $("#staffEmailLabel").textContent =
      role === "practitioner" ? "Medical practitioner email" : "Clinic staff email";
    $("#staffEmail").placeholder =
      role === "practitioner" ? "doctor@president.ac.id" : "staff@president.ac.id";

    const labels = {
      student: "Sign in as Student",
      clinic_staff: "Sign in as Clinic Staff",
      practitioner: "Sign in as Practitioner",
    };
    $("#loginButton").innerHTML = `${labels[role]} <span aria-hidden="true">&rarr;</span>`;
    $("#formMessage").textContent = "";
  }

  $("#studentRole").addEventListener("click", () => setLoginRole("student"));
  $("#staffRole").addEventListener("click", () => setLoginRole("clinic_staff"));
  $("#practitionerRole").addEventListener("click", () => setLoginRole("practitioner"));

  $("#togglePassword").addEventListener("click", (e) => {
    const pwd = $("#password");
    const show = pwd.type === "password";
    pwd.type = show ? "text" : "password";
    e.currentTarget.textContent = show ? "Hide" : "Show";
  });

  document.querySelectorAll("[data-demo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const role = btn.dataset.demo;
      const acc = DEMO_ACCOUNTS[role];
      setLoginRole(role);
      if (role === "student") {
        $("#email").value = acc.email;
        $("#studentId").value = acc.student_id;
      } else {
        $("#staffEmail").value = acc.email;
      }
      $("#password").value = acc.password;
      setCurrentUser(acc);
      showToast(`Signed in as ${acc.full_name}`, "success");
      renderApp();
    });
  });

  $("#loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const msg = $("#formMessage");
    const email = (selectedLoginRole === "student" ? $("#email").value : $("#staffEmail").value)
      .trim()
      .toLowerCase();
    const password = $("#password").value;
    const studentId = $("#studentId").value.trim();

    const match = Object.values(DEMO_ACCOUNTS).find(
      (acc) =>
        acc.role === selectedLoginRole &&
        acc.email.toLowerCase() === email &&
        acc.password === password &&
        (selectedLoginRole !== "student" || acc.student_id === studentId)
    );

    if (!match) {
      msg.textContent = "Invalid credentials. Use Quick 1-Click Demo Access below.";
      msg.className = "form-message error";
      return;
    }

    setCurrentUser(match);
    showToast(`Welcome back, ${match.full_name}`, "success");
    renderApp();
  });

  $("#openPublicDisplayBtn").addEventListener("click", () => renderWaitingDisplay(true));
  $("#btnWaitingScreen").addEventListener("click", () => renderWaitingDisplay(false));
  $("#btnResetDemo").addEventListener("click", () => {
    resetDemoState();
    showToast("Demo data restored to initial state.", "info");
    renderApp();
  });
  $("#btnLogout").addEventListener("click", () => {
    setCurrentUser(null);
    renderApp();
  });

  // 2. VIEW ROUTING
  function renderApp() {
    if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
    $("#displayView").hidden = true;
    $("#studentPortalView").hidden = true;
    $("#staffPortalView").hidden = true;
    $("#practitionerPortalView").hidden = true;

    if (!currentUser) {
      $("#authView").hidden = false;
      $("#portalShell").hidden = true;
      return;
    }

    $("#authView").hidden = true;
    $("#portalShell").hidden = false;
    $("#portalUserName").textContent = currentUser.full_name;

    if (currentUser.role === "student") {
      $("#portalRoleBadge").textContent = "Lane 1 · Student Web Portal";
      $("#studentPortalView").hidden = false;
      populateStudentPortal();
    } else if (currentUser.role === "clinic_staff") {
      $("#portalRoleBadge").textContent = "Lane 2 · Clinic Staff Operations";
      $("#staffPortalView").hidden = false;
      populateStaffPortal();
    } else if (currentUser.role === "practitioner") {
      $("#portalRoleBadge").textContent = "Lane 3 · Medical Practitioner";
      $("#practitionerPortalView").hidden = false;
      populatePractitionerPortal();
    }
  }

  // 3. LANE 1: STUDENT PORTAL
  function populateStudentPortal() {
    const state = getState();
    const myAppointments = state.appointments.filter((a) => a.student_id === currentUser.id);
    const orderedQueue = getOrderedActiveQueue(state);
    const myActiveTicket = orderedQueue.find((q) => q.student_id === currentUser.id);

    $("#studentLiveQueueBanner").hidden = !myActiveTicket;
    if (myActiveTicket) {
      $("#studentBannerTicket").textContent = myActiveTicket.ticket_code;
      $("#studentBannerStatus").textContent = myActiveTicket.queue_status.toUpperCase();
      $("#studentBannerRoom").textContent = myActiveTicket.room_name;
      $("#studentBannerWait").textContent = myActiveTicket.estimated_wait_min;
    }

    $("#studentReqCount").textContent = myAppointments.length;
    document.querySelectorAll("[data-stab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.stab === activeStudentTab);
    });
    $("#studentBookSection").hidden = activeStudentTab !== "book";
    $("#studentStatusSection").hidden = activeStudentTab !== "status";

    $("#bkStudentInfo").value = `${currentUser.full_name} · NIM ${currentUser.student_id}`;
    if (!$("#bkPhone").value) $("#bkPhone").value = currentUser.phone || "";
    if (!$("#bkDate").value) $("#bkDate").value = state.schedules[0]?.date || "";

    $("#bkSchedule").innerHTML = state.schedules
      .map((s) => {
        const avail = getScheduleAvailability(state, s.id);
        return `<option value="${s.id}">${esc(s.category)} — ${esc(s.practitioner_name)} (${avail.bookedLeft} slots open)</option>`;
      })
      .join("");

    $("#studentOpenSlotsBody").innerHTML = state.schedules
      .map((s) => {
        const avail = getScheduleAvailability(state, s.id);
        return `
          <tr>
            <td><strong>${esc(s.category)}</strong><br/><span class="muted">${esc(s.room_name)}</span></td>
            <td>${esc(s.practitioner_name)}</td>
            <td>${esc(s.open_time)} – ${esc(s.close_time)}</td>
            <td>
              <span class="badge badge-approved">${avail.bookedLeft} / ${s.booked_capacity} Slots</span><br/>
              <span class="muted text-xs">Walk-in buffer: ${avail.walkinLeft}</span>
            </td>
          </tr>`;
      })
      .join("");

    $("#studentMyAppointmentsBody").innerHTML =
      myAppointments.length === 0
        ? `<tr><td colspan="5" class="muted">No appointment requests found. Book your first visit from the menu.</td></tr>`
        : myAppointments
            .map((a) => {
              const qItem = orderedQueue.find((q) => q.id === a.id);
              let actionHtml = `<span class="muted">${esc(a.queue_status.replace("_", " ").toUpperCase())}</span>`;
              if (a.status === "Rescheduled") {
                actionHtml = `
                  <div class="flex-row">
                    <button type="button" class="btn-sm btn-success" data-resch-accept="${a.id}">Accept ${esc(a.proposed_time)}</button>
                    <button type="button" class="btn-sm btn-danger" data-resch-decline="${a.id}">Decline</button>
                  </div>`;
              } else if (qItem) {
                actionHtml = `<strong>Ticket: ${esc(qItem.ticket_code)}</strong><br/><span class="muted">Est. wait: ${qItem.estimated_wait_min} mins</span>`;
              }

              return `
                <tr>
                  <td><strong>${esc(a.reference_code)}</strong></td>
                  <td>${esc(a.category)}<br/><span class="muted">${esc(a.preferred_date)} at ${esc(a.preferred_time)}</span></td>
                  <td>${esc(a.symptoms)}</td>
                  <td>
                    <span class="badge badge-${a.status.toLowerCase()}">${esc(a.status)}</span>
                    ${a.disposition_note ? `<div class="muted text-xs mt-1">${esc(a.disposition_note)}</div>` : ""}
                    ${a.status === "Rescheduled" ? `<div class="font-bold text-sky mt-1">Proposed: ${esc(a.proposed_time)}</div>` : ""}
                  </td>
                  <td>${actionHtml}</td>
                </tr>`;
            })
            .join("");
  }

  document.querySelectorAll("[data-stab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeStudentTab = btn.dataset.stab;
      populateStudentPortal();
    });
  });

  $("#studentBookingForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const fb = $("#bkFeedback");
    try {
      const created = submitBooking({
        student: currentUser,
        scheduleId: $("#bkSchedule").value,
        preferredDate: $("#bkDate").value,
        preferredTime: $("#bkTime").value,
        phone: $("#bkPhone").value,
        symptoms: $("#bkSymptoms").value,
      });
      $("#bkSymptoms").value = "";
      fb.textContent = "";
      showToast(`Booking ${created.reference_code} submitted (Status: Pending)`, "success");
      activeStudentTab = "status";
      populateStudentPortal();
    } catch (err) {
      fb.textContent = err.message;
      fb.className = "form-message error";
      showToast(err.message, "error");
    }
  });

  $("#studentMyAppointmentsBody").addEventListener("click", (e) => {
    const acceptBtn = e.target.closest("[data-resch-accept]");
    const declineBtn = e.target.closest("[data-resch-decline]");
    if (acceptBtn) {
      respondToReschedule(acceptBtn.dataset.reschAccept, true);
      showToast("Proposed reschedule slot accepted and confirmed!", "success");
      populateStudentPortal();
    } else if (declineBtn) {
      respondToReschedule(declineBtn.dataset.reschDecline, false);
      showToast("Reschedule proposal declined.", "warning");
      populateStudentPortal();
    }
  });

  // 4. LANE 2: CLINIC STAFF PORTAL
  function populateStaffPortal() {
    const state = getState();
    const pendingList = state.appointments.filter((a) => a.status === "Pending");
    const approvedForCheckIn = state.appointments.filter(
      (a) => a.status === "Approved" && a.queue_status === "not_arrived"
    );
    const liveQueue = getOrderedActiveQueue(state);
    const completedCount = state.appointments.filter((a) => a.queue_status === "completed").length;
    const noShowCount = state.appointments.filter((a) => a.queue_status === "no_show").length;

    $("#statPending").textContent = pendingList.length;
    $("#statCheckin").textContent = approvedForCheckIn.length;
    $("#statQueue").textContent = liveQueue.length;
    $("#statCompletedNoShow").textContent = `${completedCount} / ${noShowCount}`;
    $("#staffPendingCount").textContent = pendingList.length;
    $("#staffQueueCount").textContent = liveQueue.length;

    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === activeStaffTab);
    });
    $("#staffTabTriage").hidden = activeStaffTab !== "triage";
    $("#staffTabCheckin").hidden = activeStaffTab !== "checkin";
    $("#staffTabQueue").hidden = activeStaffTab !== "queue";
    $("#staffTabSchedule").hidden = activeStaffTab !== "schedule";
    $("#staffTabWorkload").hidden = activeStaffTab !== "workload";

    $("#staffTriageBody").innerHTML =
      pendingList.length === 0
        ? `<tr><td colspan="5" class="muted">All incoming booking requests have been triaged.</td></tr>`
        : pendingList
            .map(
              (a) => `
            <tr>
              <td><strong>${esc(a.reference_code)}</strong></td>
              <td><strong>${esc(a.student_name)}</strong><br/><span class="muted">NIM: ${esc(a.student_nim)}</span></td>
              <td><strong>${esc(a.category)}</strong><br/><span class="muted">${esc(a.preferred_date)} · ${esc(a.preferred_time)}</span></td>
              <td>${esc(a.symptoms)}</td>
              <td class="col-action">
                <input type="text" class="input-control input-compact" id="note-${a.id}" placeholder="Coordinator note / rejection rationale..." />
                <div class="flex-row">
                  <button type="button" class="btn-sm btn-success" data-approve="${a.id}">Approve</button>
                  <input type="time" class="time-compact" id="resch-time-${a.id}" value="14:00" />
                  <button type="button" class="btn-sm btn-primary" data-reschedule="${a.id}">Reschedule</button>
                  <button type="button" class="btn-sm btn-danger" data-reject="${a.id}">Reject</button>
                </div>
              </td>
            </tr>`
            )
            .join("");

    $("#staffCheckinBody").innerHTML =
      approvedForCheckIn.length === 0
        ? `<tr><td colspan="3" class="muted">No approved patients awaiting reception check-in.</td></tr>`
        : approvedForCheckIn
            .map(
              (a) => `
            <tr>
              <td>
                <strong>${esc(a.reference_code)}</strong>
                ${a.is_late_flagged ? `<br/><span class="badge badge-no_show">&gt;15m Late Flagged</span>` : ""}
              </td>
              <td><strong>${esc(a.student_name)}</strong><br/><span class="muted">${esc(a.category)} (${esc(a.preferred_time)})</span></td>
              <td>
                <div class="flex-row">
                  <button type="button" class="btn-sm btn-success" data-checkin="${a.id}">Check-In On-Time</button>
                  <button type="button" class="btn-sm btn-warning" data-checkin-late="${a.id}">Simulate &gt;15m Late</button>
                  ${a.is_late_flagged ? `<button type="button" class="btn-sm btn-danger" data-noshow="${a.id}">Mark No-Show</button>` : ""}
                </div>
              </td>
            </tr>`
            )
            .join("");

    $("#wiSchedule").innerHTML = state.schedules
      .map((s) => {
        const avail = getScheduleAvailability(state, s.id);
        return `<option value="${s.id}">${esc(s.category)} (Walk-in buffer: ${avail.walkinLeft})</option>`;
      })
      .join("");

    $("#staffQueueBody").innerHTML =
      liveQueue.length === 0
        ? `<tr><td colspan="7" class="muted">Live queue is currently empty.</td></tr>`
        : liveQueue
            .map(
              (q) => `
            <tr>
              <td><strong>${esc(q.ticket_code)}</strong><br/><span class="muted">${esc(q.arrival_type)}</span></td>
              <td><span class="badge badge-${q.priority_level.toLowerCase()}">${esc(q.priority_level)}</span></td>
              <td><strong>${esc(q.student_name)}</strong><br/><span class="muted">${esc(q.symptoms)}</span></td>
              <td><strong>${esc(q.category)}</strong><br/><span class="muted">${esc(q.room_name)}</span></td>
              <td><span class="badge badge-${q.queue_status}">${esc(q.queue_status.replace("_", " "))}</span></td>
              <td><strong>${q.estimated_wait_min} mins</strong></td>
              <td>
                <div class="flex-row">
                  ${q.queue_status === "waiting" ? `<button type="button" class="btn-sm btn-primary" data-qstatus="in_service" data-qid="${q.id}">Call In-Service</button>` : ""}
                  ${q.queue_status === "in_service" ? `<button type="button" class="btn-sm btn-success" data-qstatus="completed" data-qid="${q.id}">Complete</button>` : ""}
                  <button type="button" class="btn-sm btn-danger" data-qstatus="no_show" data-qid="${q.id}">No-Show</button>
                </div>
              </td>
            </tr>`
            )
            .join("");

    $("#staffSchedulesBody").innerHTML = state.schedules
      .map(
        (s) => `
        <tr>
          <td><strong>${esc(s.category)}</strong></td>
          <td>${esc(s.practitioner_name)}<br/><span class="muted">${esc(s.room_name)}</span></td>
          <td>${esc(s.open_time)} – ${esc(s.close_time)}</td>
          <td>Booked Cap: <strong>${s.booked_capacity}</strong><br/>Walk-In Buffer: <strong>${s.walkin_buffer}</strong></td>
        </tr>`
      )
      .join("");

    $("#staffWorkloadBody").innerHTML = state.schedules
      .map((s) => {
        const av = getScheduleAvailability(state, s.id);
        const pct = Math.round(
          ((av.bookedUsed + av.walkinUsed) / (s.booked_capacity + s.walkin_buffer)) * 100
        );
        return `
          <tr>
            <td><strong>${esc(s.category)}</strong></td>
            <td>${av.bookedUsed} / ${s.booked_capacity}</td>
            <td>${av.walkinUsed} / ${s.walkin_buffer}</td>
            <td><strong>${pct}%</strong></td>
          </tr>`;
      })
      .join("");

    $("#staffAuditLogsList").innerHTML = state.auditLogs
      .map(
        (l) => `
        <div class="audit-row">
          <strong>${esc(l.actor)}</strong>: ${esc(l.action)}
          <div class="muted text-xs">${new Date(l.timestamp).toLocaleTimeString()}</div>
        </div>`
      )
      .join("");
  }

  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeStaffTab = btn.dataset.tab;
      populateStaffPortal();
    });
  });

  $("#staffTriageBody").addEventListener("click", (e) => {
    const approveBtn = e.target.closest("[data-approve]");
    const reschBtn = e.target.closest("[data-reschedule]");
    const rejectBtn = e.target.closest("[data-reject]");

    try {
      if (approveBtn) {
        const id = approveBtn.dataset.approve;
        triageAppointment(id, { decision: "Approved", note: $(`#note-${id}`).value });
        showToast("Appointment approved and moved to Reception Check-In.", "success");
        populateStaffPortal();
      } else if (reschBtn) {
        const id = reschBtn.dataset.reschedule;
        const newTime = $(`#resch-time-${id}`).value;
        triageAppointment(id, {
          decision: "Rescheduled",
          proposedTime: newTime,
          note: $(`#note-${id}`).value || "Proposed alternative slot due to schedule load.",
        });
        showToast(`Proposed reschedule to ${newTime} sent to student.`, "info");
        populateStaffPortal();
      } else if (rejectBtn) {
        const id = rejectBtn.dataset.reject;
        triageAppointment(id, { decision: "Rejected", note: $(`#note-${id}`).value });
        showToast("Appointment rejected with rationale logged.", "warning");
        populateStaffPortal();
      }
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  $("#staffCheckinBody").addEventListener("click", (e) => {
    const onTimeBtn = e.target.closest("[data-checkin]");
    const lateBtn = e.target.closest("[data-checkin-late]");
    const noShowBtn = e.target.closest("[data-noshow]");

    if (onTimeBtn) {
      const res = checkInAppointment(onTimeBtn.dataset.checkin, { simulateLateOver15Min: false });
      showToast(`Checked in on time! Ticket ${res.ticket_code || ""} added to Live Queue.`, "success");
      activeStaffTab = "queue";
      populateStaffPortal();
    } else if (lateBtn) {
      const res = checkInAppointment(lateBtn.dataset.checkinLate, { simulateLateOver15Min: true });
      if (res.flaggedLate) {
        showToast(
          `15-Min Grace Rule: Arrived ${res.diffMinutes}m late. Flagged for No-Show disposition.`,
          "warning"
        );
      }
      populateStaffPortal();
    } else if (noShowBtn) {
      markAsNoShow(noShowBtn.dataset.noshow);
      showToast("Patient marked as No-Show and slot released.", "error");
      populateStaffPortal();
    }
  });

  $("#walkinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      const ticket = registerWalkIn({
        studentName: $("#wiName").value,
        studentNim: $("#wiNim").value,
        scheduleId: $("#wiSchedule").value,
        priorityLevel: $("#wiPriority").value,
        symptoms: $("#wiSymptoms").value,
      });
      $("#walkinForm").reset();
      $("#wiMsg").textContent = "";
      showToast(`Ticket ${ticket.ticket_code} (${ticket.priority_level}) issued to Live Queue!`, "success");
      activeStaffTab = "queue";
      populateStaffPortal();
    } catch (err) {
      $("#wiMsg").textContent = err.message;
      $("#wiMsg").className = "form-message error";
      showToast(err.message, "error");
    }
  });

  $("#staffQueueBody").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-qstatus]");
    if (!btn) return;
    updateQueueStatus(btn.dataset.qid, btn.dataset.qstatus, { actor: "Clinic Staff" });
    showToast(`Queue status updated to ${btn.dataset.qstatus.replace("_", " ").toUpperCase()}.`, "info");
    populateStaffPortal();
  });

  $("#newScheduleForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const state = getState();
    saveMasterSchedule({
      date: state.schedules[0]?.date || new Date().toISOString().slice(0, 10),
      category: $("#scCat").value,
      practitioner_name: $("#scPrac").value,
      room_name: $("#scRoom").value,
      open_time: $("#scOpen").value,
      close_time: $("#scClose").value,
      duration_min: 15,
      booked_capacity: $("#scCap").value,
      walkin_buffer: $("#scWalk").value,
    });
    $("#scCat").value = "";
    showToast("New master schedule block published.", "success");
    populateStaffPortal();
  });

  // 5. LANE 3: PRACTITIONER PORTAL
  function populatePractitionerPortal() {
    const state = getState();
    const liveQueue = getOrderedActiveQueue(state);
    const completedToday = state.appointments.filter((a) => a.queue_status === "completed");

    $("#docStatWaiting").textContent = liveQueue.filter((q) => q.queue_status === "waiting").length;
    $("#docStatInService").textContent = liveQueue.filter((q) => q.queue_status === "in_service").length;
    $("#docStatCompleted").textContent = completedToday.length;

    $("#docQueueBody").innerHTML =
      liveQueue.length === 0
        ? `<tr><td colspan="5" class="muted">No patients currently waiting or in consultation.</td></tr>`
        : liveQueue
            .map(
              (q) => `
            <tr>
              <td><strong>${esc(q.ticket_code)}</strong><br/><span class="badge badge-${q.priority_level.toLowerCase()}">${esc(q.priority_level)}</span></td>
              <td><strong>${esc(q.student_name)}</strong><br/><span class="muted">NIM: ${esc(q.student_nim)}</span></td>
              <td><strong>${esc(q.category)}</strong> (${esc(q.room_name)})<br/><span class="muted">${esc(q.symptoms)}</span></td>
              <td><span class="badge badge-${q.queue_status}">${esc(q.queue_status.replace("_", " "))}</span></td>
              <td class="col-action">
                ${
                  q.queue_status === "waiting"
                    ? `<button type="button" class="btn-sm btn-primary" data-doc-call="${q.id}">Admit to Consultation Room</button>`
                    : `<input type="text" class="input-control input-compact" id="cnotes-${q.id}" placeholder="Enter clinical evaluation / Rx notes..." />
                       <button type="button" class="btn-sm btn-success" data-doc-complete="${q.id}">Complete Consultation ✓</button>`
                }
              </td>
            </tr>`
            )
            .join("");
  }

  $("#docQueueBody").addEventListener("click", (e) => {
    const callBtn = e.target.closest("[data-doc-call]");
    const completeBtn = e.target.closest("[data-doc-complete]");

    if (callBtn) {
      updateQueueStatus(callBtn.dataset.docCall, "in_service", { actor: currentUser.full_name });
      showToast("Patient admitted to consultation room (Now Serving).", "info");
      populatePractitionerPortal();
    } else if (completeBtn) {
      const id = completeBtn.dataset.docComplete;
      const notes = $(`#cnotes-${id}`)?.value || "Consultation completed per clinical standard.";
      updateQueueStatus(id, "completed", { clinicalNotes: notes, actor: currentUser.full_name });
      showToast("Consultation completed & clinical notes saved.", "success");
      populatePractitionerPortal();
    }
  });

  // 6. PUBLIC WAITING AREA DISPLAY
  function renderWaitingDisplay(fromLogin = false) {
    const state = getState();
    const liveQueue = getOrderedActiveQueue(state);
    const inService = liveQueue.filter((q) => q.queue_status === "in_service");
    const waiting = liveQueue.filter((q) => q.queue_status === "waiting");

    $("#authView").hidden = true;
    $("#portalShell").hidden = true;
    $("#displayView").hidden = false;
    $("#exitDisplayBtn").innerHTML = fromLogin ? "&larr; Back to Login" : "&larr; Back to Portal";

    const updateClock = () => {
      const el = $("#tvLiveClock");
      if (el) el.textContent = new Date().toLocaleTimeString();
    };
    updateClock();
    if (!clockTimer) clockTimer = setInterval(updateClock, 1000);

    $("#displayNowServingList").innerHTML =
      inService.length === 0
        ? `<p class="text-slate">Waiting for next patient call...</p>`
        : inService
            .map(
              (s) => `
            <div class="ticket-hero">
              <div>
                <div class="code">${esc(s.ticket_code)}</div>
                <div class="ticket-hero-sub">${esc(s.student_name)} · ${esc(s.category)}</div>
              </div>
              <div class="ticket-hero-right">
                <div class="text-xs">PROCEED TO</div>
                <div class="ticket-hero-room">${esc(s.room_name)}</div>
              </div>
            </div>`
            )
            .join("");

    $("#displayWaitingCount").textContent = waiting.length;
    $("#displayUpNextList").innerHTML =
      waiting.length === 0
        ? `<p class="text-slate">No patients currently waiting.</p>`
        : waiting
            .map(
              (w) => `
            <div class="upnext-row">
              <div>
                <strong class="upnext-code">${esc(w.ticket_code)}</strong>
                <span class="badge badge-${w.priority_level.toLowerCase()}">${esc(w.priority_level)}</span>
                <div class="text-sm text-slate">${esc(w.category)} · ${esc(w.room_name)}</div>
              </div>
              <div class="upnext-right">
                <div class="text-xs text-slate">EST. WAIT</div>
                <strong class="text-lg text-cyan">${w.estimated_wait_min} mins</strong>
              </div>
            </div>`
            )
            .join("");
  }

  $("#exitDisplayBtn").addEventListener("click", () => renderApp());

  renderApp();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

