import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchClinicSnapshot,
  logAudit,
  getScheduleSlotsInfo,
  sortActiveQueue,
} from '../src/services/clinicStore.js';
import { normalizeSupabaseUrl } from '../src/services/supabase.js';

test('Campus Clinic Core Business Rules & Queue Engine', async (t) => {
  await t.test('TC-01: Modul clinicStore mengekspor seluruh fungsi produksi Supabase', () => {
    assert.equal(typeof fetchClinicSnapshot, 'function');
    assert.equal(typeof logAudit, 'function');
    assert.equal(typeof getScheduleSlotsInfo, 'function');
    assert.equal(typeof sortActiveQueue, 'function');
  });

  await t.test('TC-02: Perhitungan kapasitas slot booking dan walk-in buffer berjalan akurat', () => {
    const schedule = {
      schedule_id: 1,
      booked_capacity: 12,
      walkin_buffer_capacity: 5,
    };

    const emptyInfo = getScheduleSlotsInfo(schedule, [], []);
    assert.equal(emptyInfo.bookedRemaining, 12);
    assert.equal(emptyInfo.walkinRemaining, 5);

    const appointments = [
      { schedule_id: 1, status: 'Approved' },
      { schedule_id: 1, status: 'Pending' },
      { schedule_id: 1, status: 'Rejected' },
    ];
    const tickets = [
      { schedule_id: 1, arrival_type: 'Walk-In', status: 'waiting' },
    ];

    const usedInfo = getScheduleSlotsInfo(schedule, appointments, tickets);
    assert.equal(usedInfo.bookedRemaining, 10);
    assert.equal(usedInfo.walkinRemaining, 4);
  });

  await t.test('TC-03: Antrean aktif hanya menyertakan status waiting dan in_service', () => {
    const tickets = [
      { ticket_id: 1, ticket_code: 'Q-001', priority_level: 'Normal', status: 'waiting', created_at: '2026-12-12T08:00:00Z' },
      { ticket_id: 2, ticket_code: 'Q-002', priority_level: 'Normal', status: 'completed', created_at: '2026-12-12T07:30:00Z' },
      { ticket_id: 3, ticket_code: 'NS-001', priority_level: 'Normal', status: 'no_show', created_at: '2026-12-12T07:45:00Z' },
    ];

    const active = sortActiveQueue(tickets);
    assert.equal(active.length, 1);
    assert.equal(active[0].ticket_code, 'Q-001');
  });

  await t.test('TC-04: Tiket Emergency memotong urutan antrean Normal (Priority Override)', () => {
    const tickets = [
      { ticket_id: 1, ticket_code: 'Q-001', priority_level: 'Normal', status: 'waiting', created_at: '2026-12-12T08:00:00Z' },
      { ticket_id: 2, ticket_code: 'Q-002', priority_level: 'Normal', status: 'waiting', created_at: '2026-12-12T08:02:00Z' },
      { ticket_id: 3, ticket_code: 'E-001', priority_level: 'Emergency', status: 'waiting', created_at: '2026-12-12T08:05:00Z' },
    ];

    const ordered = sortActiveQueue(tickets);
    assert.equal(ordered[0].ticket_code, 'E-001');
    assert.equal(ordered[1].ticket_code, 'Q-001');
    assert.equal(ordered[2].ticket_code, 'Q-002');
  });

  await t.test('TC-05: Normalisasi URL Supabase membersihkan spasi, tanda kutip, dan protokol', () => {
    assert.equal(normalizeSupabaseUrl('project.supabase.co'), 'https://project.supabase.co');
    assert.equal(normalizeSupabaseUrl('"https://project.supabase.co/"'), 'https://project.supabase.co');
    assert.equal(normalizeSupabaseUrl(''), '');
  });
});