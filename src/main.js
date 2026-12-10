import "./styles/style.css";
import {
  DEMO_ACCOUNTS,
  getState,
  resetDemoState,
  getScheduleAvailability,
  submitBooking,
  respondToReschedule,
  saveMasterSchedule,
  triageAppointment,
  checkInAppointment,
  markAsNoShow,
  registerWalkIn,
  updateQueueStatus,
  getOrderedActiveQueue,
} from "./services/clinicStore.js";

const SESSION_KEY = "campus_clinic_current_user";
const $ = (sel) => document.querySelector(sel);

let selectedLoginRole = "student";
let currentUser = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
let activeStaffTab = "triage";
let activeStudentTab = "book";

function esc(val) {
  return String(val ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

function setCurrentUser(user) {
  currentUser = user;
  if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  else localStorage.removeItem(SESSION_KEY);
}

// ==========================================
// 1. AUTH & ROLE SWITCHER
// ==========================================
$("#year").textContent = new Date().getFullYear();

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
    role === "practitioner" ? "doctor@university.edu" : "staff@university.edu";

  const labels = {
    student: "Sign in as Student",
    clinic_staff: "Sign in as Clinic Staff",
    practitioner: "Sign in as Practitioner",
  };
  $("#loginButton").innerHTML = `${labels[role]} <span aria-hidden="true">→</span>`;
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
    $("#loginForm").requestSubmit();
  });
});

$("#loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const msg = $("#formMessage");
  const email = (selectedLoginRole === "student" ? $("#email").value : $("#staffEmail").value).trim().toLowerCase();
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
    msg.textContent = "Invalid credentials. Use Quick Demo Login below to test any swimlane role.";
    msg.className = "form-message error";
    return;
  }

  setCurrentUser(match);
  renderApp();
});

$("#openPublicDisplayBtn").addEventListener("click", () => renderWaitingDisplay(true));
$("#btnWaitingScreen").addEventListener("click", () => renderWaitingDisplay(false));
$("#btnResetDemo").addEventListener("click", () => {
  resetDemoState();
  renderApp();
});
$("#btnLogout").addEventListener("click", () => {
  setCurrentUser(null);
  renderApp();
});

// ==========================================
// 2. VIEW ROUTING
// ==========================================
function renderApp() {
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
  $("#portalUserName").textContent = `| ${currentUser.full_name}`;

  if (currentUser.role === "student") {
    $("#portalRoleBadge").textContent = "Lane 1 · Student Web Portal";
    $("#studentPortalView").hidden = false;
    populateStudentPortal();
  } else if (currentUser.role === "clinic_staff") {
    $("#portalRoleBadge").textContent = "Lane 2 · Clinic Staff Portal";
    $("#staffPortalView").hidden = false;
    populateStaffPortal();
  } else if (currentUser.role === "practitioner") {
    $("#portalRoleBadge").textContent = "Lane 3 · Practitioner Session View";
    $("#practitionerPortalView").hidden = false;
    populatePractitionerPortal();
  }
}

// ==========================================
// 3. LANE 1: STUDENT PORTAL DATA BINDING
// ==========================================
function populateStudentPortal() {
  const state = getState();
  const myAppointments = state.appointments.filter((a) => a.student_id === currentUser.id);
  const orderedQueue = getOrderedActiveQueue(state);
  const myActiveTicket = orderedQueue.find((q) => q.student_id === currentUser.id);

  // Live queue banner
  $("#studentLiveQueueBanner").hidden = !myActiveTicket;
  if (myActiveTicket) {
    $("#studentBannerTicket").textContent = myActiveTicket.ticket_code;
    $("#studentBannerStatus").textContent = myActiveTicket.queue_status.toUpperCase();
    $("#studentBannerRoom").textContent = myActiveTicket.room_name;
    $("#studentBannerWait").textContent = myActiveTicket.estimated_wait_min;
  }

  // Tabs
  $("#studentReqCount").textContent = myAppointments.length;
  document.querySelectorAll("[data-stab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.stab === activeStudentTab);
  });
  $("#studentBookSection").hidden = activeStudentTab !== "book";
  $("#studentStatusSection").hidden = activeStudentTab !== "status";

  // Booking form fields
  $("#bkStudentInfo").value = `${currentUser.full_name} (${currentUser.student_id})`;
  if (!$("#bkPhone").value) $("#bkPhone").value = currentUser.phone || "";
  if (!$("#bkDate").value) $("#bkDate").value = state.schedules[0]?.date || "";

  $("#bkSchedule").innerHTML = state.schedules
    .map((s) => {
      const avail = getScheduleAvailability(state, s.id);
      return `<option value="${s.id}">${esc(s.category)} — ${esc(s.practitioner_name)} (${avail.bookedLeft} slots left)</option>`;
    })
    .join("");

  // Open slots table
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

  // My appointments table
  $("#studentMyAppointmentsBody").innerHTML = myAppointments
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
        actionHtml = `<strong>Ticket: ${esc(qItem.ticket_code)}</strong><br/><span class="muted">Est. wait: ${qItem.estimated_wait_min}m</span>`;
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
    fb.textContent = `Booking submitted! Reference ID: ${created.reference_code} (Status: Pending)`;
    fb.className = "form-message success";
    setTimeout(() => {
      fb.textContent = "";
      activeStudentTab = "status";
      populateStudentPortal();
    }, 900);
  } catch (err) {
    fb.textContent = err.message;
    fb.className = "form-message error";
  }
});

$("#studentMyAppointmentsBody").addEventListener("click", (e) => {
  const acceptBtn = e.target.closest("[data-resch-accept]");
  const declineBtn = e.target.closest("[data-resch-decline]");
  if (acceptBtn) {
    respondToReschedule(acceptBtn.dataset.reschAccept, true);
    populateStudentPortal();
  } else if (declineBtn) {
    respondToReschedule(declineBtn.dataset.reschDecline, false);
    populateStudentPortal();
  }
});

// ==========================================
// 4. LANE 2: CLINIC STAFF DATA BINDING
// ==========================================
function populateStaffPortal() {
  const state = getState();
  const pendingList = state.appointments.filter((a) => a.status === "Pending");
  const approvedForCheckIn = state.appointments.filter((a) => a.status === "Approved" && a.queue_status === "not_arrived");
  const liveQueue = getOrderedActiveQueue(state);
  const completedCount = state.appointments.filter((a) => a.queue_status === "completed").length;
  const noShowCount = state.appointments.filter((a) => a.queue_status === "no_show").length;

  // Stats & counters
  $("#statPending").textContent = pendingList.length;
  $("#statCheckin").textContent = approvedForCheckIn.length;
  $("#statQueue").textContent = liveQueue.length;
  $("#statCompletedNoShow").textContent = `${completedCount} / ${noShowCount}`;
  $("#staffPendingCount").textContent = pendingList.length;
  $("#staffQueueCount").textContent = liveQueue.length;

  // Switch active tab panel
  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === activeStaffTab);
  });
  $("#staffTabTriage").hidden = activeStaffTab !== "triage";
  $("#staffTabCheckin").hidden = activeStaffTab !== "checkin";
  $("#staffTabQueue").hidden = activeStaffTab !== "queue";
  $("#staffTabSchedule").hidden = activeStaffTab !== "schedule";
  $("#staffTabWorkload").hidden = activeStaffTab !== "workload";

  // Tab 1: Triage Inbox
  $("#staffTriageBody").innerHTML =
    pendingList.length === 0
      ? `<tr><td colspan="5" class="muted">No pending requests in Triage Inbox.</td></tr>`
      : pendingList
          .map(
            (a) => `
          <tr>
            <td><strong>${esc(a.reference_code)}</strong></td>
            <td>${esc(a.student_name)}<br/><span class="muted">${esc(a.student_nim)}</span></td>
            <td>${esc(a.category)}<br/><span class="muted">${esc(a.preferred_date)} · ${esc(a.preferred_time)}</span></td>
            <td>${esc(a.symptoms)}</td>
            <td class="col-action">
              <input type="text" class="input-control input-compact" id="note-${a.id}" placeholder="Note / rejection rationale..." />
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

  // Tab 2: Check-In & Walk-In
  $("#staffCheckinBody").innerHTML =
    approvedForCheckIn.length === 0
      ? `<tr><td colspan="3" class="muted">No approved appointments awaiting arrival.</td></tr>`
      : approvedForCheckIn
          .map(
            (a) => `
          <tr>
            <td>
              <strong>${esc(a.reference_code)}</strong>
              ${a.is_late_flagged ? `<br/><span class="badge badge-no_show">&gt;15m Late Flagged</span>` : ""}
            </td>
            <td>${esc(a.student_name)}<br/><span class="muted">${esc(a.category)} (${esc(a.preferred_time)})</span></td>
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
      return `<option value="${s.id}">${esc(s.category)} (Walk-in buffer left: ${avail.walkinLeft})</option>`;
    })
    .join("");

  // Tab 3: Live Queue Board
  $("#staffQueueBody").innerHTML =
    liveQueue.length === 0
      ? `<tr><td colspan="7" class="muted">Active queue is currently empty.</td></tr>`
      : liveQueue
          .map(
            (q) => `
          <tr>
            <td><strong>${esc(q.ticket_code)}</strong><br/><span class="muted">${esc(q.arrival_type)}</span></td>
            <td><span class="badge badge-${q.priority_level.toLowerCase()}">${esc(q.priority_level)}</span></td>
            <td><strong>${esc(q.student_name)}</strong><br/><span class="muted">${esc(q.symptoms)}</span></td>
            <td>${esc(q.category)}<br/><span class="muted">${esc(q.room_name)}</span></td>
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

  // Tab 4: Master Schedules
  $("#staffSchedulesBody").innerHTML = state.schedules
    .map(
      (s) => `
      <tr>
        <td><strong>${esc(s.category)}</strong></td>
        <td>${esc(s.practitioner_name)}<br/><span class="muted">${esc(s.room_name)}</span></td>
        <td>${esc(s.open_time)} – ${esc(s.close_time)}</td>
        <td>Pre-booked: ${s.booked_capacity}<br/>Walk-in buffer: ${s.walkin_buffer}</td>
      </tr>`
    )
    .join("");

  // Tab 5: Workload & Audit Logs
  $("#staffWorkloadBody").innerHTML = state.schedules
    .map((s) => {
      const av = getScheduleAvailability(state, s.id);
      const pct = Math.round(((av.bookedUsed + av.walkinUsed) / (s.booked_capacity + s.walkin_buffer)) * 100);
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
      populateStaffPortal();
    } else if (reschBtn) {
      const id = reschBtn.dataset.reschedule;
      triageAppointment(id, {
        decision: "Rescheduled",
        proposedTime: $(`#resch-time-${id}`).value,
        note: $(`#note-${id}`).value || "Proposed alternative slot due to schedule load.",
      });
      populateStaffPortal();
    } else if (rejectBtn) {
      const id = rejectBtn.dataset.reject;
      triageAppointment(id, { decision: "Rejected", note: $(`#note-${id}`).value });
      populateStaffPortal();
    }
  } catch (err) {
    alert(err.message);
  }
});

$("#staffCheckinBody").addEventListener("click", (e) => {
  const onTimeBtn = e.target.closest("[data-checkin]");
  const lateBtn = e.target.closest("[data-checkin-late]");
  const noShowBtn = e.target.closest("[data-noshow]");

  if (onTimeBtn) {
    checkInAppointment(onTimeBtn.dataset.checkin, { simulateLateOver15Min: false });
    activeStaffTab = "queue";
    populateStaffPortal();
  } else if (lateBtn) {
    const res = checkInAppointment(lateBtn.dataset.checkinLate, { simulateLateOver15Min: true });
    if (res.flaggedLate) {
      alert(`Temporal Rule Triggered: Student arrived ${res.diffMinutes} minutes late (>15m grace window). Flagged for No-Show disposition.`);
    }
    populateStaffPortal();
  } else if (noShowBtn) {
    markAsNoShow(noShowBtn.dataset.noshow);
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
    alert(`Ticket ${ticket.ticket_code} (${ticket.priority_level}) issued and added to Live Queue!`);
    activeStaffTab = "queue";
    populateStaffPortal();
  } catch (err) {
    $("#wiMsg").textContent = err.message;
    $("#wiMsg").className = "form-message error";
  }
});

$("#staffQueueBody").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-qstatus]");
  if (!btn) return;
  updateQueueStatus(btn.dataset.qid, btn.dataset.qstatus, { actor: "Clinic Staff" });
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
  populateStaffPortal();
});

// ==========================================
// 5. LANE 3: PRACTITIONER DATA BINDING
// ==========================================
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
    populatePractitionerPortal();
  } else if (completeBtn) {
    const id = completeBtn.dataset.docComplete;
    const notes = $(`#cnotes-${id}`)?.value || "Consultation completed per clinical standard.";
    updateQueueStatus(id, "completed", { clinicalNotes: notes, actor: currentUser.full_name });
    populatePractitionerPortal();
  }
});

// ==========================================
// 6. PUBLIC WAITING AREA DISPLAY
// ==========================================
function renderWaitingDisplay(fromLogin = false) {
  const state = getState();
  const liveQueue = getOrderedActiveQueue(state);
  const inService = liveQueue.filter((q) => q.queue_status === "in_service");
  const waiting = liveQueue.filter((q) => q.queue_status === "waiting");

  $("#authView").hidden = true;
  $("#portalShell").hidden = true;
  $("#displayView").hidden = false;
  $("#exitDisplayBtn").textContent = fromLogin ? "← Back to Login" : "← Back to Portal";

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

// Boot
renderApp();