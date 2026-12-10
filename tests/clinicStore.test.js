import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Mock localStorage agar clinicStore dapat dijalankan di Node.js test runner
const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => (storage.has(key) ? storage.get(key) : null),
  setItem: (key, val) => storage.set(key, String(val)),
  removeItem: (key) => storage.delete(key),
  clear: () => storage.clear(),
};

const {
  DEMO_ACCOUNTS,
  getState,
  resetDemoState,
  getScheduleAvailability,
  submitBooking,
  respondToReschedule,
  triageAppointment,
  checkInAppointment,
  markAsNoShow,
  registerWalkIn,
  updateQueueStatus,
  getOrderedActiveQueue,
} = await import("../src/services/clinicStore.js");

describe("Campus Clinic Core Business Rules & Queue Engine", () => {
  beforeEach(() => {
    resetDemoState();
  });

  it("TC-01: Mahasiswa berhasil submit booking valid dan mendapat Reference ID unik", () => {
    const stateBefore = getState();
    const today = stateBefore.schedules[0].date;
    const availBefore = getScheduleAvailability(stateBefore, "sch-1");

    const created = submitBooking({
      student: DEMO_ACCOUNTS.student,
      scheduleId: "sch-1",
      preferredDate: today,
      preferredTime: "11:00",
      phone: "08123456789",
      symptoms: "Kontrol tekanan darah rutin",
    });

    assert.match(created.reference_code, /^APT-\d{4}-[A-Z0-9]{4}$/);
    assert.equal(created.status, "Pending");

    const availAfter = getScheduleAvailability(getState(), "sch-1");
    assert.equal(availAfter.bookedLeft, availBefore.bookedLeft - 1);
  });

  it("TC-02: Sistem menolak booking di luar jam operasional klinik", () => {
    const today = getState().schedules[0].date;

    assert.throws(
      () =>
        submitBooking({
          student: DEMO_ACCOUNTS.student,
          scheduleId: "sch-1",
          preferredDate: today,
          preferredTime: "21:30",
          symptoms: "Konsultasi malam",
        }),
      /Outside operational window/
    );
  });

  it("TC-03: Sistem mencegah double-booking pada tanggal dan jam yang sama", () => {
    const today = getState().schedules[0].date;

    assert.throws(
      () =>
        submitBooking({
          student: DEMO_ACCOUNTS.student,
          scheduleId: "sch-1",
          preferredDate: today,
          preferredTime: "09:00",
          symptoms: "Booking ganda",
        }),
      /Double-booking prevented/
    );
  });

  it("TC-04: Alur Triage Reschedule oleh staf dan persetujuan oleh mahasiswa", () => {
    const triaged = triageAppointment("apt-103", {
      decision: "Rescheduled",
      proposedTime: "13:30",
      note: "Dokter ada tindakan pagi, dipindah ke siang.",
    });
    assert.equal(triaged.status, "Rescheduled");
    assert.equal(triaged.proposed_time, "13:30");

    const accepted = respondToReschedule("apt-103", true);
    assert.equal(accepted.status, "Approved");
    assert.equal(accepted.preferred_time, "13:30");
  });

  it("TC-05: Aturan Grace Period 15 menit menandai keterlambatan dan disposisi No-Show", () => {
    const res = checkInAppointment("apt-101", { simulateLateOver15Min: true });
    assert.equal(res.flaggedLate, true);
    assert.equal(res.appointment.is_late_flagged, true);

    markAsNoShow("apt-101");
    const updated = getState().appointments.find((a) => a.id === "apt-101");
    assert.equal(updated.queue_status, "no_show");
  });

  it("TC-06: Injeksi tiket Emergency memotong antrean normal dan menghitung ulang estimasi tunggu", () => {
    const emgTicket = registerWalkIn({
      studentName: "Raka Wijaya",
      studentNim: "2024101055",
      scheduleId: "sch-1",
      priorityLevel: "Emergency",
      symptoms: "Sesak napas akut",
    });

    assert.match(emgTicket.ticket_code, /^EMG-\d{3}$/);

    const queue = getOrderedActiveQueue(getState());
    assert.equal(queue[0].ticket_code, emgTicket.ticket_code);
    assert.equal(queue[0].estimated_wait_min, 0);
    assert.equal(queue[1].ticket_code, "Q-001");
    assert.equal(queue[1].estimated_wait_min, 15);
  });

  it("TC-07: Praktisi memanggil pasien dan menyelesaikan sesi konsultasi", () => {
    updateQueueStatus("apt-102", "in_service", { actor: "dr. Hendra Pratama" });
    let apt = getState().appointments.find((a) => a.id === "apt-102");
    assert.equal(apt.queue_status, "in_service");

    updateQueueStatus("apt-102", "completed", {
      clinicalNotes: "Diberikan analgesik dan edukasi istirahat.",
      actor: "dr. Hendra Pratama",
    });
    apt = getState().appointments.find((a) => a.id === "apt-102");
    assert.equal(apt.queue_status, "completed");
    assert.ok(apt.completed_at);
  });
});