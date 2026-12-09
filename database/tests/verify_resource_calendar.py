"""Compare the planner's month view with real reservations in a rollback-only fixture."""
import json
import unittest
from pathlib import Path

source = Path(__file__).with_name('verify_confirm_schedule.py')
exec(compile(source.read_text().split('\nclass Tests', 1)[0], str(source), 'exec'))

SIBLING = 'ed000000-0000-4000-8000-000000000001'
OBSERVER = 'ec000000-0000-4000-8000-000000000001'


def signed_sibling():
    return p['other_request']().split('SELECT dqa_business.save_preapproval_sample_number', 1)[0]


def snapshot(phase, observer=OBSERVER):
    # Three Taipei months cover the search horizon and any end falling in the following month.
    return f"""RESET ROLE; SET LOCAL TIME ZONE 'Asia/Taipei'; {w['auth'](2)}
      SELECT 'MONTH ' || jsonb_build_array('{phase}', m, m + interval '1 month',
        dqa_business.schedule_resource_calendar('{T}','{observer}','equipment','{p["EQ"]}',m::date))::text
      FROM generate_series(date_trunc('month','{p["START"]}'::timestamptz),
        date_trunc('month','{p["START"]}'::timestamptz) + interval '2 months', interval '1 month') m;
      RESET ROLE;
      SELECT 'RESERVATIONS ' || jsonb_build_array('{phase}',coalesce(jsonb_agg(
        jsonb_build_array(s.request_id, e.reserve_from, e.reserve_until) ORDER BY e.reserve_from),'[]'))::text
      FROM dqa_business.schedule_equipment e JOIN dqa_business.schedules s
        ON s.tenant_id=e.tenant_id AND s.id=e.schedule_id
      WHERE e.tenant_id='{T}' AND e.equipment_id='{p["EQ"]}' AND e.released_at IS NULL;"""


class CalendarTests(unittest.TestCase):
    def verify_lifecycle(self, batch_mode):
        from datetime import datetime

        setup = signed_sibling().replace('ed000000-', 'ec000000-')
        if batch_mode:
            setup += signed_sibling()
            booking = confirm_pair(SIBLING)
        else:
            booking = confirmed(p['plan']())
        sql = setup + snapshot('before') + booking + snapshot('confirmed') + snapshot('own', REQ)
        sql += p['review'](3, 'RETURN', 22) + snapshot('returned')
        if not batch_mode:
            # A different signed request can actually confirm the identical released slot.
            sql += confirmed(p['plan'](oid=45)).replace(REQ, OBSERVER) + snapshot('rebooked', OBSERVER)
        result = internal(sql)
        self.assertEqual(result.returncode, 0, result.stderr)

        reservations = {}
        months = {}
        for line in result.stdout.splitlines():
            if line.startswith('RESERVATIONS '):
                phase, rows = json.loads(line.removeprefix('RESERVATIONS '))
                reservations[phase] = {request_id: (datetime.fromisoformat(a), datetime.fromisoformat(b))
                                       for request_id, a, b in rows}
                self.assertEqual(len(rows), len(reservations[phase]))
            if line.startswith('MONTH '):
                phase, first, end, entries = json.loads(line.removeprefix('MONTH '))
                months.setdefault(phase, []).append((datetime.fromisoformat(first), datetime.fromisoformat(end), entries))

        self.assertEqual(reservations['before'], {})
        expected_cases = {REQ, SIBLING} if batch_mode else {REQ}
        self.assertEqual(set(reservations['confirmed']), expected_cases)
        self.assertEqual(reservations['own'], reservations['confirmed'])
        booked = reservations['confirmed'][REQ]
        self.assertLess(*booked)
        if batch_mode:
            sibling = reservations['confirmed'][SIBLING]
            self.assertLess(*sibling)
            self.assertTrue(booked[1] <= sibling[0] or sibling[1] <= booked[0])
            self.assertEqual(reservations['returned'], {SIBLING: sibling})
        else:
            self.assertEqual(reservations['returned'], {})
            self.assertEqual(reservations['rebooked'], {OBSERVER: booked})

        for phase, active in reservations.items():
            visible = dict(active)
            if phase in ('own','rebooked'):
                del visible[REQ if phase == 'own' else OBSERVER]
            self.assertEqual(len(months[phase]), 3)
            for first, end, entries in months[phase]:
                expected = sorted((max(a, first), min(b, end)) for a, b in visible.values()
                                  if first < b and a < end)
                self.assertTrue(all(row['kind'] == 'booking' for row in entries))
                actual = sorted((datetime.fromisoformat(row['begins']), datetime.fromisoformat(row['ends']))
                                for row in entries)
                self.assertEqual(actual, expected, (phase, first))

    def test_single_confirm_return_and_same_slot_rebooking(self):
        self.verify_lifecycle(False)

    def test_batch_confirm_and_return_preserve_sibling_booking(self):
        self.verify_lifecycle(True)

    def test_calendar_requires_planning_access_to_the_request(self):
        sql = request('SUBMIT', 1) + request('MANAGER_APPROVE', 2)
        sql += 'RESET ROLE;' + w['auth'](4) + f"""
            SELECT dqa_business.schedule_resource_calendar('{T}','{REQ}','equipment',
                '{p["EQ"]}',date_trunc('month','{p["START"]}'::date)::date);"""
        result = execute(sql, 'REAL')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('PLANNING_ACCESS_DENIED', result.stderr)


if __name__ == '__main__':
    result = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(CalendarTests))
    Path(w['a'].result).write_text(json.dumps({'passed': result.wasSuccessful(), 'tests': result.testsRun}))
    raise SystemExit(not result.wasSuccessful())
