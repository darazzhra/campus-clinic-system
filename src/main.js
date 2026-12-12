import { supabase, isSupabaseConfigured } from './services/supabase.js';
import {
  fetchClinicSnapshot,
  logAudit,
  getScheduleSlotsInfo,
  sortActiveQueue,
} from './services/clinicStore.js';

const LOGO_BOX = `
<div class="logo-square">
  <img src="/logo.png" alt="President University" onerror="this.style.display='none';this.parentElement.innerHTML='<strong style=color:#0D2C5A;font-size:14px;font-weight:800>PU</strong>';" />
</div>`;

let currentUser = null;
let authMode = 'login';
let selectedRole = 'student';
let showPassword = false;

let studentPage = 'book'; // 'book' | 'my-requests'
let staffPage = 'triage'; // 'triage' | 'checkin-walkin' | 'live-queue' | 'master-schedules' | 'workload-audit'
let doctorPage = 'queue'; // 'queue' | 'completed'
let showLobbyDisplay = false;
let isFetching = false;

let formDraft = {
  fullName: '',
  nim: '',
  phone: '',
  email: '',
  password: '',
};

let snapshot = {
  categories: [],
  schedules: [],
  appointments: [],
  tickets: [],
  consultations: [],
  logs: [],
  users: [],
};

function notify(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.background =
    type === 'error' ? '#DC2626' : type === 'success' ? '#16A34A' : '#0D2C5A';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function isUserTyping() {
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function parseSymptomsAndSchedule(rawText, fallbackCreated) {
  const str = String(rawText || '');
  const match = str.match(/^\[(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\]\s*(.*)$/s);
  if (match) {
    return {
      slotLabel: `${match[1]} at ${match[2]}`,
      cleanSymptoms: match[3],
    };
  }
  const dt = fallbackCreated ? new Date(fallbackCreated) : new Date();
  return {
    slotLabel: `${dt.toISOString().slice(0, 10)} at ${dt.toTimeString().slice(0, 5)}`,
    cleanSymptoms: str,
  };
}

async function refreshData(force = false) {
  if (!isSupabaseConfigured) {
    renderApp();
    return;
  }
  if (!force && ((!currentUser && !showLobbyDisplay) || document.hidden)) {
    return;
  }
  if (isFetching && !force) {
    return;
  }
  isFetching = true;
  try {
    snapshot = await fetchClinicSnapshot();
  } catch (err) {
    console.error(err);
    if (force) notify(`Database error: ${err.message}`, 'error');
  } finally {
    isFetching = false;
    if (force || !isUserTyping()) {
      renderApp();
    }
  }
}

async function loadUserProfile(authUser, fallbackMeta = {}) {
  if (!authUser) {
    currentUser = null;
    return null;
  }
  const { data: existing, error: fetchErr } = await supabase
    .from('users')
    .select('*')
    .eq('email', authUser.email)
    .maybeSingle();

  if (fetchErr) {
    notify(`Profile lookup error: ${fetchErr.message}`, 'error');
    return null;
  }
  if (existing) {
    currentUser = existing;
    return existing;
  }

  const meta = { ...(authUser.user_metadata || {}), ...fallbackMeta };
  const role = meta.role || 'student';
  const baseUser = authUser.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '');
  const uniqueUsername = `${baseUser}_${Math.floor(1000 + Math.random() * 9000)}`;

  const { data: inserted, error: insertErr } = await supabase
    .from('users')
    .insert({
      auth_uid: authUser.id,
      username: uniqueUsername,
      role,
      full_name: meta.full_name || baseUser,
      student_nim: role === 'student' && meta.student_nim ? meta.student_nim : null,
      phone: meta.phone || null,
      email: authUser.email,
    })
    .select()
    .single();

  if (insertErr) {
    notify(`Failed to save user profile: ${insertErr.message}`, 'error');
    return null;
  }
  currentUser = inserted;
  return inserted;
}

/* =========================================================
   AUTH VIEW (SPLIT-SCREEN — ZERO DUMMY DATA)
   ========================================================= */
function renderAuthView() {
  const roleLabel =
    selectedRole === 'student'
      ? 'Student'
      : selectedRole === 'clinic_staff'
      ? 'Clinic Staff'
      : 'Practitioner';

  const emailPlaceholder =
    selectedRole === 'student'
      ? 'student@student.president.ac.id'
      : selectedRole === 'clinic_staff'
      ? 'staff@president.ac.id'
      : 'doctor@president.ac.id';

  return `
    <div class="auth-split">
      <div class="auth-left">
        <div>
          <div class="brand-header">
            ${LOGO_BOX}
            <div>
              <div class="brand-title">CampusCare</div>
              <div class="brand-subtitle">President University Medical Center</div>
            </div>
          </div>

          <div class="hours-pill">
            <span class="hours-dot"></span>
            Jababeka Campus Clinic · 08:00 – 16:00 WIB
          </div>

          <h1 class="hero-headline">Seamless campus healthcare scheduling &amp; live queue flow.</h1>
          <p class="hero-desc">
            Unified clinical operations for President University students, front-desk triage staff, medical practitioners, and automated queue rules in real time.
          </p>

          <div class="feature-stack">
            <div class="feature-item">
              <span class="feature-num">01</span>
              <div>
                <div class="feature-item-title">Student Booking</div>
                <div class="feature-item-sub">Book open slots &amp; track live wait</div>
              </div>
            </div>
            <div class="feature-item">
              <span class="feature-num">02</span>
              <div>
                <div class="feature-item-title">Staff Triage &amp; Check-In</div>
                <div class="feature-item-sub">15-min grace rule &amp; emergency routing</div>
              </div>
            </div>
            <div class="feature-item">
              <span class="feature-num">03</span>
              <div>
                <div class="feature-item-title">Practitioner Room</div>
                <div class="feature-item-sub">Admit queue &amp; log clinical notes</div>
              </div>
            </div>
          </div>
        </div>

        <div class="hero-footer">
          <button id="btn-open-lobby" type="button" class="btn-lobby-ghost">
            🖥 Open Lobby Waiting Display
          </button>
          <span class="hero-copy">© President University Health System</span>
        </div>
      </div>

      <div class="auth-right">
        <div class="auth-card">
          <div class="eyebrow">PRESIDENT UNIVERSITY · HEALTH PORTAL</div>
          <h2 class="auth-card-title">${authMode === 'login' ? 'Sign in to CampusCare' : 'Create CampusCare Account'}</h2>
          <p class="auth-card-sub">Select your institutional role to access your clinical workspace.</p>

          <div class="role-switcher">
            <button type="button" data-role="student" class="role-tab ${selectedRole === 'student' ? 'active' : ''}">Student</button>
            <button type="button" data-role="clinic_staff" class="role-tab ${selectedRole === 'clinic_staff' ? 'active' : ''}">Clinic Staff</button>
            <button type="button" data-role="practitioner" class="role-tab ${selectedRole === 'practitioner' ? 'active' : ''}">Practitioner</button>
          </div>

          <form id="auth-form">
            ${
              authMode === 'register'
                ? `
                <div class="field-group">
                  <label class="field-label">Full Name</label>
                  <input id="reg-name" class="field-input" type="text" required value="${esc(formDraft.fullName)}" placeholder="Enter your full name" />
                </div>`
                : ''
            }

            <div class="field-group">
              <label class="field-label">President University Email</label>
              <input id="auth-email" class="field-input" type="email" required value="${esc(formDraft.email)}" placeholder="${emailPlaceholder}" />
            </div>

            ${
              selectedRole === 'student'
                ? `
                <div class="field-group">
                  <label class="field-label">Student ID (NIM)</label>
                  <input id="reg-nim" class="field-input" type="text" ${authMode === 'register' ? 'required' : ''} value="${esc(formDraft.nim)}" placeholder="e.g. 001202300045" />
                </div>`
                : ''
            }

            ${
              authMode === 'register'
                ? `
                <div class="field-group">
                  <label class="field-label">Phone / WhatsApp</label>
                  <input id="reg-phone" class="field-input" type="text" value="${esc(formDraft.phone)}" placeholder="e.g. 0812xxxxxxxx" />
                </div>`
                : ''
            }

            <div class="field-group">
              <label class="field-label">Password</label>
              <div class="password-wrap">
                <input id="auth-password" class="field-input" type="${showPassword ? 'text' : 'password'}" required minlength="6" value="${esc(formDraft.password)}" placeholder="Enter your password" />
                <button id="btn-toggle-pw" type="button" class="btn-show-pw">${showPassword ? 'Hide' : 'Show'}</button>
              </div>
            </div>

            <button id="auth-submit-btn" type="submit" class="btn-submit-auth">
              ${authMode === 'login' ? `Sign in as ${roleLabel} →` : `Register as ${roleLabel} →`}
            </button>
          </form>

          <div class="auth-divider">${authMode === 'login' ? 'NEW INSTITUTIONAL USER?' : 'ALREADY REGISTERED?'}</div>
          <button id="btn-switch-authmode" type="button" class="btn-mode-toggle">
            ${authMode === 'login' ? 'Create CampusCare Account' : 'Back to Sign In'}
          </button>
        </div>
      </div>
    </div>`;
}

/* =========================================================
   SHARED TOPBAR
   ========================================================= */
function renderPortalTopbar(lanePillLabel) {
  return `
    <header class="portal-topbar">
      <div class="topbar-left">
        <div class="brand-header">
          ${LOGO_BOX}
          <div>
            <div style="font-size:16px;font-weight:800;color:#0F172A;line-height:1.15;">CampusCare</div>
            <div style="font-size:11px;font-weight:700;color:#DC2626;">President University</div>
          </div>
        </div>
        <span class="lane-pill">${lanePillLabel}</span>
      </div>

      <div class="topbar-right">
        <span class="topbar-user">${esc(currentUser.full_name)}</span>
        <button id="btn-open-lobby" type="button" class="btn-top">🖥 Waiting Display</button>
        <button id="btn-refresh-db" type="button" class="btn-top">↻ Sync Live DB</button>
        <button id="btn-signout" type="button" class="btn-top signout">Sign Out</button>
      </div>
    </header>`;
}

/* =========================================================
   LANE 1: STUDENT WEB PORTAL (2 PAGES)
   ========================================================= */
function renderStudentPortal() {
  const orderedQueue = sortActiveQueue(snapshot.tickets);
  const myTicketIdx = orderedQueue.findIndex((t) => t.student_id === currentUser.user_id);
  const activeTicket = myTicketIdx !== -1 ? orderedQueue[myTicketIdx] : null;
  const myAppointments = snapshot.appointments.filter((a) => a.student_id === currentUser.user_id);
  const todayStr = new Date().toISOString().slice(0, 10);

  const liveQueueBanner = activeTicket
    ? `
      <div class="queue-banner">
        <div>
          <div class="queue-banner-eyebrow">LIVE QUEUE TICKET · PRESIDENT UNIVERSITY CLINIC</div>
          <div class="queue-banner-row">
            <span class="queue-banner-code">${activeTicket.ticket_code}</span>
            <span class="queue-status-pill">${activeTicket.status.toUpperCase()}</span>
          </div>
          <div class="queue-banner-room">Assigned Room: <strong>${esc(activeTicket.clinic_schedules?.room_name || 'Room A')}</strong></div>
        </div>
        <div>
          <div class="queue-banner-wait-label">ESTIMATED WAIT</div>
          <div class="queue-banner-wait-val">
            ${
              activeTicket.status === 'in_service'
                ? '0'
                : (myTicketIdx + 1) * (activeTicket.clinic_schedules?.service_categories?.default_duration_min || 15)
            } <span>mins</span>
          </div>
        </div>
      </div>`
    : '';

  const bookAppointmentPage = `
    ${liveQueueBanner}
    <div class="grid-2-booking">
      <div class="stage-card">
        <div class="eyebrow">STEP 1 · REQUEST CONSULTATION</div>
        <h2 class="stage-card-title">Schedule a Clinic Visit</h2>

        <form id="student-book-form">
          <div class="field-group">
            <label class="field-label">Patient Identity</label>
            <input class="field-input" type="text" readonly value="${esc(currentUser.full_name)} · NIM ${esc(currentUser.student_nim || '-')}" />
          </div>

          <div class="field-group">
            <label class="field-label">1. Select Medical Service &amp; Practitioner</label>
            <select id="book-schedule" class="field-input" required>
              ${
                snapshot.schedules.length === 0
                  ? `<option value="">No clinic schedules available today</option>`
                  : snapshot.schedules
                      .map((s) => {
                        const info = getScheduleSlotsInfo(s, snapshot.appointments, snapshot.tickets);
                        return `<option value="${s.schedule_id}" ${info.bookedRemaining === 0 ? 'disabled' : ''}>
                          ${esc(s.service_categories?.name)} — ${esc(s.practitioner_display_name)} (${info.bookedRemaining} slots open)
                        </option>`;
                      })
                      .join('')
              }
            </select>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div class="field-group">
              <label class="field-label">2. Preferred Date</label>
              <input id="book-date" class="field-input" type="date" value="${todayStr}" required />
            </div>
            <div class="field-group">
              <label class="field-label">3. Preferred Time (08:00–16:00)</label>
              <input id="book-time" class="field-input" type="time" value="10:30" min="08:00" max="16:00" required />
            </div>
          </div>

          <div class="field-group">
            <label class="field-label">Active WhatsApp / Phone Number</label>
            <input id="book-phone" class="field-input" type="text" value="${esc(currentUser.phone || '')}" placeholder="0812-3456-7890" required />
          </div>

          <div class="field-group" style="margin-bottom:18px;">
            <label class="field-label">4. Chief Complaint / Symptoms</label>
            <textarea id="book-symptoms" class="field-input" rows="3" required placeholder="Briefly describe your symptoms (e.g., fever, headache, dental checkup)..."></textarea>
          </div>

          <button type="submit" class="btn-submit-auth">Submit Appointment Request →</button>
        </form>
      </div>

      <div class="stage-card">
        <div class="eyebrow">REAL-TIME AVAILABILITY</div>
        <h2 class="stage-card-title">Today's Open Clinic Schedules</h2>

        <table class="data-table">
          <thead>
            <tr>
              <th>SERVICE &amp; ROOM</th>
              <th>PRACTITIONER</th>
              <th>OPERATING WINDOW</th>
              <th>REMAINING CAPACITY</th>
            </tr>
          </thead>
          <tbody>
            ${
              snapshot.schedules.length === 0
                ? `<tr><td colspan="4" style="color:#64748B;text-align:center;padding:24px;">No schedules published yet.</td></tr>`
                : snapshot.schedules
                    .map((s) => {
                      const info = getScheduleSlotsInfo(s, snapshot.appointments, snapshot.tickets);
                      return `
                        <tr>
                          <td>
                            <div class="cell-main">${esc(s.service_categories?.name)}</div>
                            <div class="cell-sub">${esc(s.room_name)}</div>
                          </td>
                          <td>${esc(s.practitioner_display_name)}</td>
                          <td>${s.start_time.slice(0, 5)} – ${s.end_time.slice(0, 5)}</td>
                          <td>
                            <span class="status-pill ${info.bookedRemaining > 0 ? 'pill-green' : 'pill-red'}">
                              ${info.bookedRemaining} / ${s.booked_capacity} SLOTS
                            </span>
                            <div class="cell-sub">Walk-in buffer: ${info.walkinRemaining}</div>
                          </td>
                        </tr>`;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>`;

  const myRequestsPage = `
    ${liveQueueBanner}
    <div class="stage-card">
      <div class="eyebrow">APPOINTMENT TRACKER</div>
      <h2 class="stage-card-title">My Booking History &amp; Reschedule Actions</h2>

      <table class="data-table">
        <thead>
          <tr>
            <th>REFERENCE ID</th>
            <th>SERVICE &amp; SCHEDULE</th>
            <th>SYMPTOMS</th>
            <th>APPROVAL STATUS</th>
            <th>QUEUE / ACTION</th>
          </tr>
        </thead>
        <tbody>
          ${
            myAppointments.length === 0
              ? `<tr><td colspan="5" style="color:#64748B;text-align:center;padding:28px;">No appointment requests yet. Click <strong>Book Appointment</strong> on the left menu to schedule a visit.</td></tr>`
              : myAppointments
                  .map((a) => {
                    const parsed = parseSymptomsAndSchedule(a.symptoms_or_intent, a.created_at);
                    const linkedTicket = snapshot.tickets.find((t) => t.appointment_id === a.appointment_id);
                    const ticketPos = linkedTicket
                      ? orderedQueue.findIndex((t) => t.ticket_id === linkedTicket.ticket_id)
                      : -1;
                    const estMins =
                      linkedTicket?.status === 'in_service'
                        ? 0
                        : ticketPos >= 0
                        ? (ticketPos + 1) * (a.service_categories?.default_duration_min || 15)
                        : 0;

                    const pillCls =
                      a.status === 'Approved'
                        ? 'pill-green'
                        : a.status === 'Rejected'
                        ? 'pill-red'
                        : 'pill-amber';

                    let queueActionCell = `<span style="color:#64748B;font-weight:600;font-size:12px;">NOT ARRIVED</span>`;
                    if (linkedTicket) {
                      queueActionCell = `
                        <div class="cell-main">Ticket: ${linkedTicket.ticket_code}</div>
                        <div class="cell-sub">Est. wait: ${estMins} mins</div>`;
                    } else if (a.status === 'Rescheduled' && a.proposed_schedule_id) {
                      queueActionCell = `
                        <button type="button" data-accept-resched="${a.appointment_id}" data-new-sch="${a.proposed_schedule_id}" class="btn-action btn-green">
                          Accept Reschedule
                        </button>`;
                    } else if (a.status === 'Rejected') {
                      queueActionCell = `<span style="color:#DC2626;font-weight:700;font-size:12px;">CLOSED</span>`;
                    }

                    return `
                      <tr>
                        <td class="cell-main">${esc(a.appointment_ref_id)}</td>
                        <td>
                          <div class="cell-main">${esc(a.service_categories?.name || 'General Consultation')}</div>
                          <div class="cell-sub">${esc(parsed.slotLabel)}</div>
                        </td>
                        <td>${esc(parsed.cleanSymptoms)}</td>
                        <td>
                          <span class="status-pill ${pillCls}">${a.status}</span>
                          <div class="cell-sub">
                            ${
                              a.disposition_note
                                ? esc(a.disposition_note)
                                : a.status === 'Approved'
                                ? 'Verified active PresUniv student status'
                                : a.status === 'Pending'
                                ? 'Awaiting front-desk triage review'
                                : ''
                            }
                          </div>
                        </td>
                        <td>${queueActionCell}</td>
                      </tr>`;
                  })
                  .join('')
          }
        </tbody>
      </table>
    </div>`;

  return `
    <div class="portal-shell">
      ${renderPortalTopbar('Lane 1 · Student Web Portal')}
      <div class="portal-body">
        <aside class="portal-sidebar">
          <div>
            <div class="sidebar-section-label">STUDENT MENU</div>
            <nav class="sidebar-nav">
              <button type="button" data-student-page="book" class="sidebar-btn ${studentPage === 'book' ? 'active' : ''}">
                <span class="sidebar-btn-left">📅 Book Appointment</span>
              </button>
              <button type="button" data-student-page="my-requests" class="sidebar-btn ${studentPage === 'my-requests' ? 'active' : ''}">
                <span class="sidebar-btn-left">📋 My Requests &amp; Queue</span>
                <span class="sidebar-count">${myAppointments.length}</span>
              </button>
            </nav>
          </div>

          <div class="policy-card">
            <div class="policy-title">PresUniv Clinic Policy</div>
            <div class="policy-text">
              Check in at reception at least 5 mins before your slot. Arrivals &gt;15 mins late are flagged as No-Show.
            </div>
          </div>
        </aside>

        <main class="portal-stage">
          ${studentPage === 'book' ? bookAppointmentPage : myRequestsPage}
        </main>
      </div>
    </div>`;
}

/* =========================================================
   LANE 2: CLINIC STAFF OPERATIONS (5 COMPLETE STATIONS)
   ========================================================= */
function renderStaffPortal() {
  const pending = snapshot.appointments.filter((a) => a.status === 'Pending');
  const checkedInApptIds = new Set(snapshot.tickets.map((t) => t.appointment_id).filter(Boolean));
  const awaitingCheckIn = snapshot.appointments.filter(
    (a) => a.status === 'Approved' && !checkedInApptIds.has(a.appointment_id)
  );
  const activeQueue = sortActiveQueue(snapshot.tickets);
  const completedCount = snapshot.tickets.filter((t) => t.status === 'completed').length;
  const noShowCount = snapshot.tickets.filter((t) => t.status === 'no_show').length;

  const kpiHeader = `
    <div class="grid-4">
      <div class="kpi-card">
        <div class="kpi-label">Pending Triage</div>
        <div class="kpi-val" style="color:#D97706;">${pending.length}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Awaiting Check-In</div>
        <div class="kpi-val" style="color:#DC2626;">${awaitingCheckIn.length}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Active Live Queue</div>
        <div class="kpi-val" style="color:#0D2C5A;">${activeQueue.length}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Completed / No-Show</div>
        <div class="kpi-val" style="color:#0F172A;">${completedCount} / ${noShowCount}</div>
      </div>
    </div>`;

  const station1Triage = `
    ${kpiHeader}
    <div class="stage-card">
      <div class="eyebrow">STATION 1 · APPOINTMENT TRIAGE</div>
      <h2 class="stage-card-title">Incoming Student Booking Requests (${pending.length})</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th>REF &amp; STUDENT</th>
            <th>SERVICE &amp; PREFERRED SLOT</th>
            <th>SYMPTOMS &amp; CONTACT</th>
            <th>STATUS</th>
            <th>TRIAGE DECISION</th>
          </tr>
        </thead>
        <tbody>
          ${
            pending.length === 0
              ? `<tr><td colspan="5" style="text-align:center;color:#64748B;padding:24px;">No pending booking requests in triage inbox.</td></tr>`
              : pending
                  .map((a) => {
                    const parsed = parseSymptomsAndSchedule(a.symptoms_or_intent, a.created_at);
                    return `
                      <tr>
                        <td>
                          <div class="cell-main">${esc(a.appointment_ref_id)} · ${esc(a.users?.full_name || 'Student')}</div>
                          <div class="cell-sub">NIM: ${esc(a.users?.student_nim || '-')}</div>
                        </td>
                        <td>
                          <div class="cell-main">${esc(a.service_categories?.name || 'Consultation')} (${esc(a.clinic_schedules?.room_name || 'Room A')})</div>
                          <div class="cell-sub">${esc(parsed.slotLabel)}</div>
                        </td>
                        <td>
                          <div>${esc(parsed.cleanSymptoms)}</div>
                          <div class="cell-sub">WA: ${esc(a.users?.phone || '-')}</div>
                        </td>
                        <td><span class="status-pill pill-amber">PENDING</span></td>
                        <td>
                          <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            <button type="button" data-triage-approve="${a.appointment_id}" class="btn-action btn-green">Approve</button>
                            <button type="button" data-triage-resched="${a.appointment_id}" class="btn-action btn-soft">Reschedule</button>
                            <button type="button" data-triage-reject="${a.appointment_id}" class="btn-action btn-crimson">Reject</button>
                          </div>
                        </td>
                      </tr>`;
                  })
                  .join('')
          }
        </tbody>
      </table>
    </div>`;

  const station2CheckInWalkIn = `
    ${kpiHeader}
    <div class="stage-card" style="margin-bottom:22px;">
      <div class="eyebrow">RECEPTION DESK · 15-MINUTE ARRIVAL GRACE RULE</div>
      <h2 class="stage-card-title">Pre-Booked Check-In Queue (${awaitingCheckIn.length})</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th>REF &amp; STUDENT</th>
            <th>ASSIGNED ROOM &amp; SLOT</th>
            <th>STATUS</th>
            <th>CHECK-IN &amp; GRACE ENFORCEMENT</th>
          </tr>
        </thead>
        <tbody>
          ${
            awaitingCheckIn.length === 0
              ? `<tr><td colspan="4" style="text-align:center;color:#64748B;padding:24px;">No approved patients waiting for reception check-in.</td></tr>`
              : awaitingCheckIn
                  .map((a) => {
                    const parsed = parseSymptomsAndSchedule(a.symptoms_or_intent, a.created_at);
                    return `
                      <tr>
                        <td>
                          <div class="cell-main">${esc(a.appointment_ref_id)} · ${esc(a.users?.full_name || 'Student')}</div>
                          <div class="cell-sub">NIM: ${esc(a.users?.student_nim || '-')}</div>
                        </td>
                        <td>
                          <div class="cell-main">${esc(a.clinic_schedules?.room_name || 'Room A')} · ${esc(a.service_categories?.name || 'Consultation')}</div>
                          <div class="cell-sub">${esc(parsed.slotLabel)}</div>
                        </td>
                        <td><span class="status-pill pill-green">APPROVED</span></td>
                        <td>
                          <div style="display:flex;gap:8px;">
                            <button type="button" data-checkin-ontime="${a.appointment_id}" class="btn-action btn-navy">Check-In On-Time → Issue Ticket</button>
                            <button type="button" data-checkin-noshow="${a.appointment_id}" class="btn-action btn-danger-soft">&gt;15m Late · No-Show</button>
                          </div>
                        </td>
                      </tr>`;
                  })
                  .join('')
          }
        </tbody>
      </table>
    </div>

    <div class="stage-card">
      <div class="eyebrow">UNSCHEDULED ARRIVAL &amp; EMERGENCY OVERRIDE</div>
      <h2 class="stage-card-title">Register Walk-In Student</h2>
      <form id="walkin-form">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
          <div class="field-group">
            <label class="field-label">Student Full Name</label>
            <input id="wlk-name" class="field-input" type="text" required placeholder="Enter student full name" />
          </div>
          <div class="field-group">
            <label class="field-label">Student ID (NIM)</label>
            <input id="wlk-nim" class="field-input" type="text" required placeholder="e.g. 001202300088" />
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px;">
          <div class="field-group" style="margin:0;">
            <label class="field-label">Target Clinic Service &amp; Room</label>
            <select id="wlk-schedule" class="field-input">
              ${snapshot.schedules.map((s) => `<option value="${s.schedule_id}">${esc(s.service_categories?.name)} (${esc(s.room_name)})</option>`).join('')}
            </select>
          </div>
          <div class="field-group" style="margin:0;">
            <label class="field-label">Triage Priority Level</label>
            <select id="wlk-priority" class="field-input">
              <option value="Normal">Normal Priority (Standard FIFO Queue)</option>
              <option value="Emergency">Emergency Priority (#1 Queue Override)</option>
            </select>
          </div>
        </div>
        <button type="submit" class="btn-submit-auth" style="background:#DC2626;">Issue Walk-In Queue Ticket →</button>
      </form>
    </div>`;

  const station3LiveQueue = `
    ${kpiHeader}
    <div class="stage-card">
      <div class="eyebrow">REAL-TIME CLINICAL FLOW</div>
      <h2 class="stage-card-title">Active Live Queue Board (${activeQueue.length})</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th>POS &amp; TICKET</th>
            <th>PATIENT &amp; NIM</th>
            <th>SERVICE &amp; ROOM</th>
            <th>ARRIVAL TYPE</th>
            <th>PRIORITY</th>
            <th>EST. WAIT</th>
            <th>STATUS</th>
          </tr>
        </thead>
        <tbody>
          ${
            activeQueue.length === 0
              ? `<tr><td colspan="7" style="text-align:center;color:#64748B;padding:24px;">Active queue is currently empty.</td></tr>`
              : activeQueue
                  .map((t, idx) => {
                    const name = t.users?.full_name || t.walkin_student_name || 'Student';
                    const nim = t.users?.student_nim || t.walkin_student_nim || '-';
                    const dur = t.clinic_schedules?.service_categories?.default_duration_min || 15;
                    const estMins = t.status === 'in_service' ? 0 : (idx + 1) * dur;
                    return `
                      <tr>
                        <td class="cell-main" style="font-size:15px;color:#0D2C5A;">#${idx + 1} · ${t.ticket_code}</td>
                        <td>
                          <div class="cell-main">${esc(name)}</div>
                          <div class="cell-sub">NIM: ${esc(nim)}</div>
                        </td>
                        <td>
                          <div class="cell-main">${esc(t.clinic_schedules?.service_categories?.name || 'Consultation')}</div>
                          <div class="cell-sub">${esc(t.clinic_schedules?.room_name || 'Room A')}</div>
                        </td>
                        <td>${t.arrival_type}</td>
                        <td><span class="status-pill ${t.priority_level === 'Emergency' ? 'pill-red' : 'pill-navy'}">${t.priority_level}</span></td>
                        <td class="cell-main">~${estMins} mins</td>
                        <td><span class="status-pill ${t.status === 'in_service' ? 'pill-green' : 'pill-amber'}">${t.status}</span></td>
                      </tr>`;
                  })
                  .join('')
          }
        </tbody>
      </table>
    </div>`;

  const station4MasterSchedules = `
    ${kpiHeader}
    <div class="grid-2-booking">
      <div class="stage-card">
        <div class="eyebrow">CAPACITY CONFIGURATION</div>
        <h2 class="stage-card-title">Create Clinic Schedule Block</h2>

        <form id="schedule-form">
          <div class="field-group">
            <label class="field-label">Service Category</label>
            <input id="sch-cat-name" list="category-list" class="field-input" type="text" required placeholder="e.g. Eye & Vision Check" />
            <datalist id="category-list">
              ${snapshot.categories.map((c) => `<option value="${esc(c.name)}"></option>`).join('')}
            </datalist>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div class="field-group">
              <label class="field-label">Practitioner Name</label>
              <input id="sch-doc" class="field-input" type="text" required placeholder="Dr. Hendra Wijaya" />
            </div>
            <div class="field-group">
              <label class="field-label">Consultation Room</label>
              <input id="sch-room" class="field-input" type="text" required placeholder="Room D" />
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div class="field-group">
              <label class="field-label">Open Time</label>
              <input id="sch-start" class="field-input" type="time" value="08:00" required />
            </div>
            <div class="field-group">
              <label class="field-label">Close Time</label>
              <input id="sch-end" class="field-input" type="time" value="16:00" required />
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px;">
            <div class="field-group" style="margin:0;">
              <label class="field-label">Pre-Booked Capacity</label>
              <input id="sch-booked-cap" class="field-input" type="number" min="1" max="50" value="10" required />
            </div>
            <div class="field-group" style="margin:0;">
              <label class="field-label">Walk-In Buffer Slots</label>
              <input id="sch-walkin-cap" class="field-input" type="number" min="0" max="30" value="4" required />
            </div>
          </div>

          <button type="submit" class="btn-submit-auth">Save Master Schedule</button>
        </form>
      </div>

      <div class="stage-card">
        <div class="eyebrow">ACTIVE WINDOWS</div>
        <h2 class="stage-card-title">Configured Master Schedules</h2>

        <table class="data-table">
          <thead>
            <tr>
              <th>SERVICE</th>
              <th>PRACTITIONER &amp; ROOM</th>
              <th>HOURS</th>
              <th>SLOT ALLOCATION</th>
            </tr>
          </thead>
          <tbody>
            ${
              snapshot.schedules.length === 0
                ? `<tr><td colspan="4" style="text-align:center;color:#64748B;padding:24px;">No master schedules configured yet.</td></tr>`
                : snapshot.schedules
                    .map(
                      (s) => `
                      <tr>
                        <td class="cell-main">${esc(s.service_categories?.name || 'Consultation')}</td>
                        <td>
                          <div class="cell-main">${esc(s.practitioner_display_name)}</div>
                          <div class="cell-sub">${esc(s.room_name)}</div>
                        </td>
                        <td>${s.start_time.slice(0, 5)} – ${s.end_time.slice(0, 5)}</td>
                        <td>
                          <div class="cell-sub" style="color:#0F172A;">Booked Cap: <strong>${s.booked_capacity}</strong></div>
                          <div class="cell-sub">Walk-In Buffer: <strong>${s.walkin_buffer_capacity}</strong></div>
                        </td>
                      </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>`;

  const station5WorkloadAudit = `
    ${kpiHeader}
    <div class="grid-2-booking">
      <div class="stage-card">
        <div class="eyebrow">CAPACITY ANALYTICS</div>
        <h2 class="stage-card-title">Session Workload Utilization</h2>

        <table class="data-table">
          <thead>
            <tr>
              <th>SERVICE CATEGORY</th>
              <th>BOOKED USED</th>
              <th>WALK-IN USED</th>
              <th>UTILIZATION</th>
            </tr>
          </thead>
          <tbody>
            ${
              snapshot.schedules.length === 0
                ? `<tr><td colspan="4" style="text-align:center;color:#64748B;padding:24px;">No session workload data available.</td></tr>`
                : snapshot.schedules
                    .map((s) => {
                      const info = getScheduleSlotsInfo(s, snapshot.appointments, snapshot.tickets);
                      const bookedCap = Number(s.booked_capacity) || 0;
                      const walkinCap = Number(s.walkin_buffer_capacity) || 0;
                      const bookedUsed =
                        info.bookedUsed !== undefined
                          ? Number(info.bookedUsed)
                          : Math.max(0, bookedCap - (Number(info.bookedRemaining) || 0));
                      const walkinUsed =
                        info.walkinUsed !== undefined
                          ? Number(info.walkinUsed)
                          : Math.max(0, walkinCap - (Number(info.walkinRemaining) || 0));

                      const totalCap = Math.max(1, bookedCap + walkinCap);
                      const totalUsed = bookedUsed + walkinUsed;
                      const pct = Math.min(100, Math.round((totalUsed / totalCap) * 100));
                      return `
                        <tr>
                          <td class="cell-main">${esc(s.service_categories?.name || 'Consultation')}</td>
                          <td>${bookedUsed} / ${bookedCap}</td>
                          <td>${walkinUsed} / ${walkinCap}</td>
                          <td class="cell-main">${pct}%</td>
                        </tr>`;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>

      <div class="stage-card">
        <div class="eyebrow">SYSTEM TRACEABILITY</div>
        <h2 class="stage-card-title">Automated Audit Trail</h2>

        <div class="audit-trail-stack">
          ${
            snapshot.logs.length === 0
              ? `<p style="color:#64748B;font-size:13.5px;">No automated audit events recorded yet.</p>`
              : snapshot.logs
                  .slice(0, 10)
                  .map((l) => {
                    const actorLabel = l.users?.full_name ? esc(l.users.full_name) : 'Clinic Staff';
                    return `
                      <div class="audit-entry-card">
                        <div class="audit-entry-text">
                          <strong>${actorLabel}:</strong> [${esc(l.entity_type.toUpperCase())} #${l.entity_id}] ${esc(l.previous_status || 'INIT')} → <strong>${esc(l.new_status)}</strong>
                        </div>
                        <div class="audit-entry-time">${new Date(l.logged_at).toLocaleTimeString('en-US')}</div>
                      </div>`;
                  })
                  .join('')
          }
        </div>
      </div>
    </div>`;

  let activeStationHtml = station1Triage;
  if (staffPage === 'checkin-walkin') activeStationHtml = station2CheckInWalkIn;
  else if (staffPage === 'live-queue') activeStationHtml = station3LiveQueue;
  else if (staffPage === 'master-schedules') activeStationHtml = station4MasterSchedules;
  else if (staffPage === 'workload-audit') activeStationHtml = station5WorkloadAudit;

  return `
    <div class="portal-shell">
      ${renderPortalTopbar('Lane 2 · Clinic Staff Operations')}
      <div class="portal-body">
        <aside class="portal-sidebar">
          <div>
            <div class="sidebar-section-label">OPERATIONS STATIONS</div>
            <nav class="sidebar-nav">
              <button type="button" data-staff-page="triage" class="sidebar-btn ${staffPage === 'triage' ? 'active' : ''}">
                <span class="sidebar-btn-left">📥 1. Triage Inbox</span>
                <span class="sidebar-count">${pending.length}</span>
              </button>
              <button type="button" data-staff-page="checkin-walkin" class="sidebar-btn ${staffPage === 'checkin-walkin' ? 'active' : ''}">
                <span class="sidebar-btn-left">🪪 2. Check-In &amp; Walk-In</span>
              </button>
              <button type="button" data-staff-page="live-queue" class="sidebar-btn ${staffPage === 'live-queue' ? 'active' : ''}">
                <span class="sidebar-btn-left">🚦 3. Live Queue Board</span>
                <span class="sidebar-count">${activeQueue.length}</span>
              </button>
              <button type="button" data-staff-page="master-schedules" class="sidebar-btn ${staffPage === 'master-schedules' ? 'active' : ''}">
                <span class="sidebar-btn-left">🗓 4. Master Schedules</span>
              </button>
              <button type="button" data-staff-page="workload-audit" class="sidebar-btn ${staffPage === 'workload-audit' ? 'active' : ''}">
                <span class="sidebar-btn-left">📊 5. Workload &amp; Audit</span>
              </button>
            </nav>
          </div>

          <div class="guardrail-card">
            <div class="guardrail-title">Automated Guardrails Active</div>
            <ul class="guardrail-list">
              <li>• 15-min arrival grace rule</li>
              <li>• Emergency priority override</li>
              <li>• Real-time audit logging</li>
            </ul>
          </div>
        </aside>

        <main class="portal-stage">
          ${activeStationHtml}
        </main>
      </div>
    </div>`;
}

/* =========================================================
   LANE 3: MEDICAL PRACTITIONER PORTAL (2 PAGES)
   ========================================================= */
function renderPractitionerPortal() {
  const activeQueue = sortActiveQueue(snapshot.tickets);
  const inServiceTicket = activeQueue.find((t) => t.status === 'in_service') || null;
  const waitingTickets = activeQueue.filter((t) => t.status === 'waiting');
  const completedTickets = snapshot.tickets.filter((t) => t.status === 'completed');

  const doctorQueuePage = `
    <div class="grid-4">
      <div class="kpi-card"><div class="kpi-label">In Consultation</div><div class="kpi-val" style="color:#0D2C5A;">${inServiceTicket ? 1 : 0}</div></div>
      <div class="kpi-card"><div class="kpi-label">Waiting in Queue</div><div class="kpi-val" style="color:#D97706;">${waitingTickets.length}</div></div>
      <div class="kpi-card"><div class="kpi-label">Emergency Cases</div><div class="kpi-val" style="color:#DC2626;">${activeQueue.filter((t) => t.priority_level === 'Emergency').length}</div></div>
      <div class="kpi-card"><div class="kpi-label">Completed Sessions</div><div class="kpi-val" style="color:#16A34A;">${completedTickets.length}</div></div>
    </div>

    ${
      inServiceTicket
        ? `<div class="stage-card" style="margin-bottom:22px;border-left:5px solid #DC2626;">
            <div class="eyebrow">CURRENTLY IN CONSULTATION ROOM</div>
            <h2 class="stage-card-title" style="margin-bottom:8px;">
              ${inServiceTicket.ticket_code} — ${esc(inServiceTicket.users?.full_name || inServiceTicket.walkin_student_name || 'Student')}
              <span class="status-pill ${inServiceTicket.priority_level === 'Emergency' ? 'pill-red' : 'pill-navy'}" style="margin-left:8px;">${inServiceTicket.priority_level}</span>
            </h2>
            <p style="font-size:13px;color:#475569;margin-bottom:14px;">
              NIM: <strong>${esc(inServiceTicket.users?.student_nim || inServiceTicket.walkin_student_nim || '-')}</strong> · Room: <strong>${esc(inServiceTicket.clinic_schedules?.room_name || 'Room A')}</strong>
            </p>
            <div class="field-group">
              <label class="field-label">Clinical Diagnosis, Examination Findings &amp; Prescription (Rx)</label>
              <textarea id="notes-${inServiceTicket.ticket_id}" class="field-input" rows="3" placeholder="Enter clinical findings, diagnosis, and prescribed medication..."></textarea>
            </div>
            <button type="button" data-complete-ticket="${inServiceTicket.ticket_id}" class="btn-action btn-green" style="padding:10px 18px;font-size:13px;">
              Save Clinical Notes &amp; Complete Consultation ✓
            </button>
          </div>`
        : ''
    }

    <div class="stage-card">
      <div class="eyebrow">PATIENT QUEUE</div>
      <h2 class="stage-card-title">Waiting Patients Ready for Consultation (${waitingTickets.length})</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th>TICKET</th>
            <th>PATIENT &amp; NIM</th>
            <th>SERVICE &amp; ROOM</th>
            <th>ARRIVAL &amp; PRIORITY</th>
            <th>CLINICAL ACTION</th>
          </tr>
        </thead>
        <tbody>
          ${
            waitingTickets.length === 0
              ? `<tr><td colspan="5" style="text-align:center;color:#64748B;padding:24px;">No patients currently waiting in queue.</td></tr>`
              : waitingTickets
                  .map((t) => {
                    const name = t.users?.full_name || t.walkin_student_name || 'Student';
                    const nim = t.users?.student_nim || t.walkin_student_nim || '-';
                    return `
                      <tr>
                        <td class="cell-main" style="font-size:16px;color:#0D2C5A;">${t.ticket_code}</td>
                        <td>
                          <div class="cell-main">${esc(name)}</div>
                          <div class="cell-sub">NIM: ${esc(nim)}</div>
                        </td>
                        <td>
                          <div class="cell-main">${esc(t.clinic_schedules?.service_categories?.name || 'Consultation')}</div>
                          <div class="cell-sub">${esc(t.clinic_schedules?.room_name || 'Room A')}</div>
                        </td>
                        <td>
                          <span class="status-pill ${t.priority_level === 'Emergency' ? 'pill-red' : 'pill-navy'}">${t.priority_level}</span>
                          <div class="cell-sub">${t.arrival_type}</div>
                        </td>
                        <td>
                          <button type="button" data-admit-ticket="${t.ticket_id}" class="btn-action btn-navy">Admit to Room →</button>
                        </td>
                      </tr>`;
                  })
                  .join('')
          }
        </tbody>
      </table>
    </div>`;

  const doctorCompletedPage = `
    <div class="stage-card">
      <div class="eyebrow">MEDICAL CONSULTATION LOG</div>
      <h2 class="stage-card-title">Completed Patient Sessions &amp; Clinical Notes (${completedTickets.length})</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th>TICKET</th>
            <th>PATIENT</th>
            <th>CLINICAL DIAGNOSIS &amp; RX NOTES</th>
            <th>COMPLETED AT</th>
          </tr>
        </thead>
        <tbody>
          ${
            completedTickets.length === 0
              ? `<tr><td colspan="4" style="text-align:center;color:#64748B;padding:24px;">No completed consultations recorded yet.</td></tr>`
              : completedTickets
                  .map((t) => {
                    const name = t.users?.full_name || t.walkin_student_name || 'Student';
                    const noteObj = snapshot.consultations.find((c) => c.ticket_id === t.ticket_id);
                    return `
                      <tr>
                        <td class="cell-main">${t.ticket_code}</td>
                        <td class="cell-main">${esc(name)}</td>
                        <td>${esc(noteObj?.clinical_notes || '-')}</td>
                        <td class="cell-sub">${t.completed_at ? new Date(t.completed_at).toLocaleString('id-ID') : '-'}</td>
                      </tr>`;
                  })
                  .join('')
          }
        </tbody>
      </table>
    </div>`;

  return `
    <div class="portal-shell">
      ${renderPortalTopbar('Lane 3 · Medical Practitioner Portal')}
      <div class="portal-body">
        <aside class="portal-sidebar">
          <div>
            <div class="sidebar-section-label">PRACTITIONER MENU</div>
            <nav class="sidebar-nav">
              <button type="button" data-doctor-page="queue" class="sidebar-btn ${doctorPage === 'queue' ? 'active' : ''}">
                <span class="sidebar-btn-left">🩺 Consultation Queue</span>
                <span class="sidebar-count">${activeQueue.length}</span>
              </button>
              <button type="button" data-doctor-page="completed" class="sidebar-btn ${doctorPage === 'completed' ? 'active' : ''}">
                <span class="sidebar-btn-left">📄 Completed Records</span>
                <span class="sidebar-count">${completedTickets.length}</span>
              </button>
            </nav>
          </div>

          <div class="guardrail-card">
            <div class="guardrail-title">Clinical Priority Rule</div>
            <div class="policy-text">
              Emergency priority tickets automatically jump to #1 in the consultation queue. Log clinical notes to complete each session.
            </div>
          </div>
        </aside>

        <main class="portal-stage">
          ${doctorPage === 'queue' ? doctorQueuePage : doctorCompletedPage}
        </main>
      </div>
    </div>`;
}

/* =========================================================
   LANE 4: PUBLIC LOBBY WAITING DISPLAY
   ========================================================= */
function renderLobbyView() {
  const ordered = sortActiveQueue(snapshot.tickets);
  const serving = ordered.filter((t) => t.status === 'in_service');
  const waiting = ordered.filter((t) => t.status === 'waiting');

  return `
    <div class="lobby-wrap">
      <div class="lobby-top">
        <div class="brand-header">
          ${LOGO_BOX}
          <div>
            <div style="font-size:11px;font-weight:700;color:#FDA4AF;letter-spacing:1px;">PRESIDENT UNIVERSITY MEDICAL CENTER</div>
            <h1 style="font-size:22px;margin-top:2px;">CampusCare Live Waiting Display</h1>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:14px;">
          <span style="font-size:16px;font-weight:700;color:#93C5FD;">${new Date().toLocaleTimeString('id-ID')} WIB</span>
          <button id="btn-close-lobby" type="button" class="btn-action btn-crimson">Exit Display</button>
        </div>
      </div>

      <div class="grid-2">
        <div>
          <div style="font-size:12px;font-weight:700;color:#FDA4AF;margin-bottom:12px;">NOW SERVING IN CONSULTATION ROOMS (${serving.length})</div>
          ${
            serving.length === 0
              ? `<div style="background:rgba(255,255,255,0.04);border:1px dashed rgba(255,255,255,0.2);border-radius:14px;padding:34px;text-align:center;color:#CBD5E1;">No active patient inside consultation rooms right now.</div>`
              : serving
                  .map((t) => {
                    const name = t.users?.full_name || t.walkin_student_name || 'Student';
                    const room = t.clinic_schedules?.room_name || 'Room A';
                    const svc = t.clinic_schedules?.service_categories?.name || 'Consultation';
                    return `
                      <div class="lobby-serving-box">
                        <div>
                          <div style="font-size:34px;font-weight:800;">${t.ticket_code}</div>
                          <div style="font-size:15px;color:#E2E8F0;margin-top:4px;">${esc(name)} · ${esc(svc)}</div>
                        </div>
                        <div style="text-align:right;">
                          <div style="font-size:11px;color:#93C5FD;font-weight:700;">PROCEED TO</div>
                          <div style="font-size:24px;font-weight:800;">${esc(room)}</div>
                        </div>
                      </div>`;
                  })
                  .join('')
          }
        </div>

        <div>
          <div style="font-size:12px;font-weight:700;color:#FDA4AF;margin-bottom:12px;">UP NEXT IN QUEUE (${waiting.length} WAITING)</div>
          ${
            waiting.length === 0
              ? `<div style="background:rgba(255,255,255,0.04);border:1px dashed rgba(255,255,255,0.2);border-radius:14px;padding:34px;text-align:center;color:#CBD5E1;">Waiting queue is currently empty.</div>`
              : waiting
                  .map((t, idx) => {
                    const dur = t.clinic_schedules?.service_categories?.default_duration_min || 15;
                    const waitEst = (idx + 1) * dur;
                    const room = t.clinic_schedules?.room_name || 'Room A';
                    return `
                      <div class="lobby-wait-box">
                        <div>
                          <div style="font-size:17px;font-weight:700;">
                            ${t.ticket_code}
                            ${t.priority_level === 'Emergency' ? '<span class="status-pill pill-red" style="margin-left:8px;">EMERGENCY</span>' : ''}
                          </div>
                          <div style="font-size:12.5px;color:#94A3B8;margin-top:2px;">Assigned: ${esc(room)}</div>
                        </div>
                        <div style="font-size:15px;font-weight:700;color:#93C5FD;">~${waitEst} mins</div>
                      </div>`;
                  })
                  .join('')
          }
        </div>
      </div>
    </div>`;
}

/* =========================================================
   EVENT BINDINGS & RENDER LOOP
   ========================================================= */
function syncAuthDraft() {
  const nameEl = document.getElementById('reg-name');
  const nimEl = document.getElementById('reg-nim');
  const phoneEl = document.getElementById('reg-phone');
  const emailEl = document.getElementById('auth-email');
  const pwEl = document.getElementById('auth-password');
  if (nameEl) formDraft.fullName = nameEl.value;
  if (nimEl) formDraft.nim = nimEl.value;
  if (phoneEl) formDraft.phone = phoneEl.value;
  if (emailEl) formDraft.email = emailEl.value;
  if (pwEl) formDraft.password = pwEl.value;
}

function attachEvents() {
  document.querySelectorAll('[data-role]').forEach((btn) => {
    btn.onclick = () => {
      syncAuthDraft();
      selectedRole = btn.dataset.role;
      renderApp();
    };
  });

  const btnSwitchMode = document.getElementById('btn-switch-authmode');
  if (btnSwitchMode) {
    btnSwitchMode.onclick = () => {
      syncAuthDraft();
      authMode = authMode === 'login' ? 'register' : 'login';
      renderApp();
    };
  }

  const btnTogglePw = document.getElementById('btn-toggle-pw');
  if (btnTogglePw) {
    btnTogglePw.onclick = () => {
      syncAuthDraft();
      showPassword = !showPassword;
      renderApp();
    };
  }

  document.querySelectorAll('[data-student-page]').forEach((btn) => {
    btn.onclick = () => {
      studentPage = btn.dataset.studentPage;
      renderApp();
    };
  });

  document.querySelectorAll('[data-staff-page]').forEach((btn) => {
    btn.onclick = () => {
      staffPage = btn.dataset.staffPage;
      renderApp();
    };
  });

  document.querySelectorAll('[data-doctor-page]').forEach((btn) => {
    btn.onclick = () => {
      doctorPage = btn.dataset.doctorPage;
      renderApp();
    };
  });

  const authForm = document.getElementById('auth-form');
  if (authForm) {
    authForm.onsubmit = async (e) => {
      e.preventDefault();
      syncAuthDraft();
      const submitBtn = document.getElementById('auth-submit-btn');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Connecting...';
      }

      const email = document.getElementById('auth-email').value.trim();
      const password = document.getElementById('auth-password').value;
      const nimEl = document.getElementById('reg-nim');
      const studentNim = nimEl ? nimEl.value.trim() : null;

      if (authMode === 'register') {
        const fullName = document.getElementById('reg-name').value.trim();
        const phone = document.getElementById('reg-phone')?.value.trim() || null;

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName, role: selectedRole, student_nim: studentNim, phone } },
        });
        if (error) {
          if (submitBtn) submitBtn.disabled = false;
          return notify(error.message, 'error');
        }
        if (!data.session) {
          authMode = 'login';
          renderApp();
          return notify('Account created! Please sign in now.', 'success');
        }
        const profile = await loadUserProfile(data.user, {
          full_name: fullName,
          role: selectedRole,
          student_nim: studentNim,
          phone,
        });
        if (profile) {
          formDraft = { fullName: '', nim: '', phone: '', email: '', password: '' };
          notify(`Welcome to CampusCare, ${profile.full_name}!`, 'success');
          await refreshData(true);
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          if (submitBtn) submitBtn.disabled = false;
          return notify(error.message, 'error');
        }
        const profile = await loadUserProfile(data.user, { role: selectedRole, student_nim: studentNim });
        if (profile) {
          formDraft.password = '';
          notify(`Signed in as ${profile.full_name}`, 'success');
          await refreshData(true);
        }
      }
    };
  }

  const btnLobby = document.getElementById('btn-open-lobby');
  if (btnLobby) btnLobby.onclick = () => { showLobbyDisplay = true; renderApp(); };

  const btnCloseLobby = document.getElementById('btn-close-lobby');
  if (btnCloseLobby) btnCloseLobby.onclick = () => { showLobbyDisplay = false; renderApp(); };

  const btnRefresh = document.getElementById('btn-refresh-db');
  if (btnRefresh) btnRefresh.onclick = () => { refreshData(true); notify('Synced with Supabase', 'info'); };

  const btnSignOut = document.getElementById('btn-signout');
  if (btnSignOut) {
    btnSignOut.onclick = async () => {
      await supabase.auth.signOut();
      currentUser = null;
      studentPage = 'book';
      staffPage = 'triage';
      doctorPage = 'queue';
      renderApp();
    };
  }

  // Student Page 1 -> Submit Appointment
  const bookForm = document.getElementById('student-book-form');
  if (bookForm) {
    bookForm.onsubmit = async (e) => {
      e.preventDefault();
      const scheduleId = Number(document.getElementById('book-schedule').value);
      const prefDate = document.getElementById('book-date').value;
      const prefTime = document.getElementById('book-time').value;
      const phone = document.getElementById('book-phone').value.trim();
      const rawSymptoms = document.getElementById('book-symptoms').value.trim();

      const sch = snapshot.schedules.find((s) => s.schedule_id === scheduleId);
      if (!sch) return notify('Please select a valid clinic session.', 'error');

      if (phone && phone !== currentUser.phone) {
        await supabase.from('users').update({ phone }).eq('user_id', currentUser.user_id);
        currentUser.phone = phone;
      }

      const refCode = `REQ-${Math.floor(100 + Math.random() * 900)}`;
      const formattedSymptoms = `[${prefDate} ${prefTime}] ${rawSymptoms}`;

      const { data, error } = await supabase
        .from('appointments')
        .insert({
          appointment_ref_id: refCode,
          student_id: currentUser.user_id,
          schedule_id: scheduleId,
          category_id: sch.category_id,
          symptoms_or_intent: formattedSymptoms,
          status: 'Pending',
        })
        .select()
        .single();

      if (error) return notify(error.message, 'error');
      await logAudit('appointment', data.appointment_id, currentUser.user_id, null, 'Pending');
      studentPage = 'my-requests';
      notify(`Appointment ${refCode} submitted!`, 'success');
      await refreshData(true);
    };
  }

  // Student Page 2 -> Accept Reschedule
  document.querySelectorAll('[data-accept-resched]').forEach((btn) => {
    btn.onclick = async () => {
      const id = Number(btn.dataset.acceptResched);
      const newSch = Number(btn.dataset.newSch);
      await supabase
        .from('appointments')
        .update({ schedule_id: newSch, proposed_schedule_id: null, status: 'Approved', disposition_note: 'Reschedule accepted by student' })
        .eq('appointment_id', id);
      await logAudit('appointment', id, currentUser.user_id, 'Rescheduled', 'Approved');
      notify('New schedule accepted!', 'success');
      await refreshData(true);
    };
  });

  // Staff Triage Actions
  document.querySelectorAll('[data-triage-approve]').forEach((btn) => {
    btn.onclick = async () => {
      const id = Number(btn.dataset.triageApprove);
      await supabase
        .from('appointments')
        .update({ status: 'Approved', disposition_note: 'Verified active PresUniv student status' })
        .eq('appointment_id', id);
      await logAudit('appointment', id, currentUser.user_id, 'Pending', 'Approved');
      notify('Appointment approved', 'success');
      await refreshData(true);
    };
  });

  document.querySelectorAll('[data-triage-resched]').forEach((btn) => {
    btn.onclick = async () => {
      const id = Number(btn.dataset.triageResched);
      const altSch = snapshot.schedules[0]?.schedule_id || null;
      await supabase
        .from('appointments')
        .update({ status: 'Rescheduled', proposed_schedule_id: altSch, disposition_note: 'Alternative slot proposed by clinic triage' })
        .eq('appointment_id', id);
      await logAudit('appointment', id, currentUser.user_id, 'Pending', 'Rescheduled');
      notify('Reschedule proposal sent to student', 'info');
      await refreshData(true);
    };
  });

  document.querySelectorAll('[data-triage-reject]').forEach((btn) => {
    btn.onclick = async () => {
      const id = Number(btn.dataset.triageReject);
      await supabase
        .from('appointments')
        .update({ status: 'Rejected', disposition_note: 'Slot unavailable' })
        .eq('appointment_id', id);
      await logAudit('appointment', id, currentUser.user_id, 'Pending', 'Rejected');
      notify('Appointment rejected', 'info');
      await refreshData(true);
    };
  });

  // Staff Check-In & 15-Min Rule
  document.querySelectorAll('[data-checkin-ontime]').forEach((btn) => {
    btn.onclick = async () => {
      const id = Number(btn.dataset.checkinOntime);
      const apt = snapshot.appointments.find((a) => a.appointment_id === id);
      const nextNum = String(snapshot.tickets.length + 1).padStart(3, '0');
      const ticketCode = `Q-${nextNum}`;

      await supabase.from('appointments').update({ checked_in_at: new Date().toISOString() }).eq('appointment_id', id);
      const { data: tkt, error } = await supabase
        .from('queue_tickets')
        .insert({
          ticket_code: ticketCode,
          appointment_id: id,
          student_id: apt.student_id,
          schedule_id: apt.schedule_id,
          arrival_type: 'Pre-Booked',
          priority_level: 'Normal',
          status: 'waiting',
        })
        .select()
        .single();

      if (error) return notify(error.message, 'error');
      await logAudit('queue_ticket', tkt.ticket_id, currentUser.user_id, 'Approved', `waiting (${ticketCode})`);
      notify(`Checked in! Ticket ${ticketCode} issued.`, 'success');
      await refreshData(true);
    };
  });

  document.querySelectorAll('[data-checkin-noshow]').forEach((btn) => {
    btn.onclick = async () => {
      const id = Number(btn.dataset.checkinNoshow);
      const apt = snapshot.appointments.find((a) => a.appointment_id === id);
      const nextNum = String(snapshot.tickets.length + 1).padStart(3, '0');
      const ticketCode = `NS-${nextNum}`;

      const { data: tkt } = await supabase
        .from('queue_tickets')
        .insert({
          ticket_code: ticketCode,
          appointment_id: id,
          student_id: apt.student_id,
          schedule_id: apt.schedule_id,
          arrival_type: 'Pre-Booked',
          priority_level: 'Normal',
          status: 'no_show',
          is_late_flagged: true,
        })
        .select()
        .single();

      await supabase
        .from('appointments')
        .update({ status: 'Rejected', disposition_note: 'Marked No-Show (>15m grace window)' })
        .eq('appointment_id', id);
      if (tkt) await logAudit('queue_ticket', tkt.ticket_id, currentUser.user_id, 'Approved', 'no_show (>15m late)');
      notify('Marked No-Show (>15m rule) & slot released.', 'info');
      await refreshData(true);
    };
  });

  // Walk-In & Emergency
  const walkinForm = document.getElementById('walkin-form');
  if (walkinForm) {
    walkinForm.onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('wlk-name').value.trim();
      const nim = document.getElementById('wlk-nim').value.trim();
      const scheduleId = Number(document.getElementById('wlk-schedule').value);
      const priority = document.getElementById('wlk-priority').value;
      const prefix = priority === 'Emergency' ? 'E' : 'Q';
      const nextNum = String(snapshot.tickets.length + 1).padStart(3, '0');
      const ticketCode = `${prefix}-${nextNum}`;

      const { data: tkt, error } = await supabase
        .from('queue_tickets')
        .insert({
          ticket_code: ticketCode,
          walkin_student_name: name,
          walkin_student_nim: nim,
          schedule_id: scheduleId,
          arrival_type: 'Walk-In',
          priority_level: priority,
          status: 'waiting',
        })
        .select()
        .single();

      if (error) return notify(error.message, 'error');
      await logAudit('queue_ticket', tkt.ticket_id, currentUser.user_id, null, `Walk-In ${ticketCode} (${priority})`);
      notify(`Walk-In ticket ${ticketCode} (${priority}) issued!`, 'success');
      await refreshData(true);
    };
  }

  // Station 4: Save Master Schedule
  const schForm = document.getElementById('schedule-form');
  if (schForm) {
    schForm.onsubmit = async (e) => {
      e.preventDefault();
      const catName = document.getElementById('sch-cat-name').value.trim();
      const docName = document.getElementById('sch-doc').value.trim();
      const roomName = document.getElementById('sch-room').value.trim();
      const startTime = document.getElementById('sch-start').value;
      const endTime = document.getElementById('sch-end').value;
      const bookedCap = Number(document.getElementById('sch-booked-cap').value) || 10;
      const walkinCap = Number(document.getElementById('sch-walkin-cap').value) || 4;

      let matchedCat = snapshot.categories.find(
        (c) => c.name.toLowerCase() === catName.toLowerCase()
      );

      if (!matchedCat) {
        const { data: newCat, error: catErr } = await supabase
          .from('service_categories')
          .insert({
            name: catName,
            default_duration_min: 15,
            description: 'Campus clinic service',
          })
          .select()
          .single();

        if (catErr) return notify(`Category error: ${catErr.message}`, 'error');
        matchedCat = newCat;
      }

      const { data, error } = await supabase
        .from('clinic_schedules')
        .insert({
          category_id: matchedCat.category_id,
          practitioner_display_name: docName,
          room_name: roomName,
          start_time: startTime,
          end_time: endTime,
          booked_capacity: bookedCap,
          walkin_buffer_capacity: walkinCap,
        })
        .select()
        .single();

      if (error) return notify(error.message, 'error');
      await logAudit('clinic_schedule', data.schedule_id, currentUser.user_id, null, `Configured ${catName} (${roomName})`);
      notify(`Master schedule for ${catName} (${roomName}) saved!`, 'success');
      await refreshData(true);
    };
  }

  // Practitioner Admit & Complete
  document.querySelectorAll('[data-admit-ticket]').forEach((btn) => {
    btn.onclick = async () => {
      const id = Number(btn.dataset.admitTicket);
      await supabase
        .from('queue_tickets')
        .update({ status: 'in_service', called_at: new Date().toISOString(), practitioner_id: currentUser.user_id })
        .eq('ticket_id', id);
      await logAudit('queue_ticket', id, currentUser.user_id, 'waiting', 'in_service');
      notify('Patient admitted to consultation room', 'success');
      await refreshData(true);
    };
  });

  document.querySelectorAll('[data-complete-ticket]').forEach((btn) => {
    btn.onclick = async () => {
      const id = Number(btn.dataset.completeTicket);
      const notes = document.getElementById(`notes-${id}`)?.value.trim() || 'Routine clinical consultation completed.';
      await supabase.from('consultations').insert({
        ticket_id: id,
        practitioner_id: currentUser.user_id,
        clinical_notes: notes,
      });
      await supabase
        .from('queue_tickets')
        .update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('ticket_id', id);
      await logAudit('queue_ticket', id, currentUser.user_id, 'in_service', 'completed');
      notify('Consultation completed & clinical notes saved!', 'success');
      await refreshData(true);
    };
  });
}

function renderApp() {
  const root = document.getElementById('app') || document.body;
  try {
    if (!isSupabaseConfigured) {
      root.innerHTML = `<div style="padding:32px;font-family:Inter,sans-serif;">Missing .env Supabase configuration.</div>`;
      return;
    }
    if (showLobbyDisplay) {
      root.innerHTML = renderLobbyView();
    } else if (!currentUser) {
      root.innerHTML = renderAuthView();
    } else if (currentUser.role === 'clinic_staff') {
      root.innerHTML = renderStaffPortal();
    } else if (currentUser.role === 'practitioner') {
      root.innerHTML = renderPractitionerPortal();
    } else {
      root.innerHTML = renderStudentPortal();
    }
    attachEvents();
  } catch (err) {
    console.error('Render error:', err);
    root.innerHTML = `<div style="padding:32px;font-family:Inter,sans-serif;color:#DC2626;"><strong>UI Render Error:</strong> ${esc(err.message)}</div>`;
  }
}

async function init() {
  if (!isSupabaseConfigured) {
    renderApp();
    return;
  }
  try {
    const { data } = await supabase.auth.getSession();
    if (data?.session?.user) {
      await loadUserProfile(data.session.user);
    }
  } catch (err) {
    console.error(err);
  }
  await refreshData(true);
  setInterval(() => refreshData(false), 20000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}