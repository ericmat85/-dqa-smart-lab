"""One-click reservations use the same synthetic requests as the approval regressions."""
from pathlib import Path
import unittest
source = Path(__file__).with_name('verify_admin_outsourced_flow.py')
exec(compile(source.read_text().split('\nclass Tests', 1)[0], str(source), 'exec'))

def confirmed(sql):
    return sql.replace('execute_schedule_draft(', 'confirm_schedule(').replace('execute_schedule_batch(', 'confirm_schedule_batch(')

def internal(sql):
    setup = f"""RESET ROLE;UPDATE dqa_business.requests SET form_details=form_details||jsonb_build_object('priority','一般') WHERE id='{REQ}';
        INSERT INTO dqa_business.equipment(id,tenant_id,legacy_id,name,category,space_units,daily_hours,operational_status)
        VALUES('{p["EQ"]}','{T}','EQ-CONFIRM','恆溫恆濕機 合成','溫濕度試驗',6,24,'IDLE');"""
    revision = f"(SELECT revision FROM dqa_business.memberships WHERE id='{OWN}')"
    sql = sql.replace(p['EX'], OWN)
    sql = sql.replace("p:=dqa_business.preview_schedule_draft(", "c:=jsonb_set(c,'{data,executor_revision}',to_jsonb("+revision+"));p:=dqa_business.preview_schedule_draft(")
    for n in [1,3,4]:
        sql = sql.replace(w['auth'](n), w['auth'](2))
    return execute(setup + request('SUBMIT',1) + request('MANAGER_APPROVE',2) + sql, 'REAL')

def confirm_pair(other):
    return f"""RESET ROLE;{w['auth'](2)}
            SELECT dqa_business.prepare_schedule_batch('{T}','{BATCH}', jsonb_build_object(
                'expected_member','{OWN}', 'options',jsonb_build_object(
                    'earliest','{p["START"]}', 'latest',('{p["START"]}'::date+31)::text),
                'selection',jsonb_agg(jsonb_build_object(
                    'request_id',q.id,'expected_request_revision',q.revision,'expected_draft_revision',0,
                    'sample_space_units',1,'equipment_count',1,'sample_code','') ORDER BY q.id)))
            FROM dqa_business.requests q WHERE q.tenant_id='{T}' AND q.id IN ('{REQ}','{other}');
            SELECT dqa_business.confirm_schedule_batch('{T}','{BATCH}');"""

class Tests(unittest.TestCase):
    def check(self, result, expected):
        self.assertEqual(result.returncode, 0, result.stderr[-3500:])
        self.assertEqual(result.stdout.strip().splitlines()[-1], expected)

    def test_manual_reserves_before_signature_and_replays(self):
        command = confirmed(p['plan']())
        replay = command
        call = replay[replay.index('PERFORM dqa_business.confirm_schedule('):replay.index('END $t$;')]
        replay = replay.replace(call, call + call)
        self.check(internal(replay + f"""RESET ROLE; SELECT q.request_review_level,s.status,count(e.*)
          FROM dqa_business.requests q JOIN dqa_business.schedules s ON s.request_id=q.id
          LEFT JOIN dqa_business.schedule_equipment e ON e.schedule_id=s.id AND e.released_at IS NULL
          WHERE q.id='{REQ}' GROUP BY q.request_review_level,s.status;"""), '0|PENDING_APPROVAL|1')

    def test_other_booking_conflicts_immediately(self):
        result = internal(confirmed(p['plan']()) + p['other_request']().split("SELECT dqa_business.save_preapproval_sample_number")[0] + p['plan']().replace('ef000000-0000-4000-8000-', 'ed000000-0000-4000-8000-'))
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('PLANNING_RESOURCE_CONFLICT', result.stderr)

    def test_numbering_and_two_signatures_adopt_same_reservation(self):
        self.check(internal(confirmed(p['plan']()) + p['number']() + p['review'](3,'LMS_APPROVE',12,p['FIRST'],'2') + p['review'](4,'LMS_APPROVE',13) + f"""RESET ROLE; SELECT s.status, s.id=(o.result->>'schedule_id')::uuid
            FROM dqa_business.schedules s JOIN dqa_private.schedule_draft_operations o ON o.id='{w['op'](11)}' WHERE s.request_id='{REQ}';"""), 'AWAITING_RECEIPT|t')

    def test_completed_prior_job_does_not_invalidate_the_same_booking(self):
        plan = confirmed(p['plan']())
        cycle = f"""RESET ROLE; UPDATE dqa_business.equipment SET operational_status='IN_USE' WHERE id='{p["EQ"]}';
            UPDATE dqa_business.equipment SET operational_status='IDLE' WHERE id='{p["EQ"]}';"""
        approve = p['number']() + p['review'](3,'LMS_APPROVE',12,p['FIRST'],'2') + p['review'](4,'LMS_APPROVE',13)
        self.check(internal(plan + cycle + approve + f"RESET ROLE; SELECT status FROM dqa_business.schedules WHERE request_id='{REQ}';"), 'AWAITING_RECEIPT')

    def test_catalog_edit_or_unavailable_machine_still_requires_replanning(self):
        for change, reason in [("space_units=space_units+1",'REVISION_CONFLICT'), ("operational_status='MAINTENANCE'",'PLANNING_EQUIPMENT_REQUIRED')]:
            with self.subTest(change=change):
                altered = f"RESET ROLE; UPDATE dqa_business.equipment SET {change} WHERE id='{p['EQ']}';"
                result = internal(confirmed(p['plan']()) + altered + p['number']())
                self.assertNotEqual(result.returncode, 0)
                self.assertIn(reason, result.stderr)

    def test_first_level_return_releases(self):
        self.check(internal(confirmed(p['plan']()) + p['review'](3,'RETURN',22) + f"""RESET ROLE; SELECT s.status,e.released_at IS NOT NULL FROM dqa_business.schedules s JOIN dqa_business.schedule_equipment e ON e.schedule_id=s.id WHERE s.request_id='{REQ}';"""),'CANCELLED|t')

    def test_second_level_return_releases(self):
        sql = confirmed(p['plan']()) + p['number']() + p['review'](3,'LMS_APPROVE',12,p['FIRST'],'2') + p['review'](4,'RETURN',13)
        self.check(internal(sql + f"""RESET ROLE; SELECT s.status,e.released_at IS NOT NULL FROM dqa_business.schedules s JOIN dqa_business.schedule_equipment e ON e.schedule_id=s.id WHERE s.request_id='{REQ}';"""),'CANCELLED|t')

    def test_reconfirm_edits_one_existing_reservation(self):
        sql = confirmed(p['plan']()) + confirmed(p['plan'](oid=44))
        self.check(internal(sql + f"""RESET ROLE;SELECT count(DISTINCT s.id),count(e.*) FROM dqa_business.schedules s JOIN dqa_business.schedule_equipment e ON e.schedule_id=s.id AND e.released_at IS NULL WHERE s.request_id='{REQ}';"""),'1|1')

    def test_legacy_approved_outsourced_case(self):
        prefix = f"RESET ROLE; UPDATE dqa_private.preapproval_cutover SET enabled=false WHERE tenant_id='{T}';"
        approved = request('SUBMIT',1) + request('MANAGER_APPROVE',2) + request('LMS_APPROVE',3) + request('LMS_APPROVE',4)
        command = confirmed(batch()).replace("'sample_code',''", "'sample_code','SYN-001'")
        self.check(execute(prefix + approved + command + f"""RESET ROLE;SELECT q.status,s.status,count(e.*) FROM dqa_business.requests q JOIN dqa_business.schedules s ON s.request_id=q.id LEFT JOIN dqa_business.schedule_equipment e ON e.schedule_id=s.id WHERE q.id='{REQ}' GROUP BY q.status,s.status;""", 'REAL'),'AWAITING_LAB_RECEIPT|AWAITING_RECEIPT|0')

    def test_two_selected_internal_requests_reserve_once_in_a_batch(self):
        other = 'ed000000-0000-4000-8000-000000000001'
        setup = p['other_request']().split('SELECT dqa_business.save_preapproval_sample_number', 1)[0]
        sql = setup + confirm_pair(other) + f"""
            SELECT dqa_business.confirm_schedule_batch('{T}','{BATCH}');
            RESET ROLE;
            SELECT count(*), count(DISTINCT s.request_id), count(DISTINCT s.id),
                   bool_and(s.status='PENDING_APPROVAL' AND item->>'scope'='CONFIRMED'
                       AND (item->>'reserved')::boolean AND s.request_id=(item->>'request_id')::uuid
                       AND e.equipment_id='{p["EQ"]}' AND e.released_at IS NULL),
                   NOT (min(e.reserve_until)>max(e.reserve_from))
            FROM dqa_private.schedule_batch_operations o CROSS JOIN LATERAL jsonb_array_elements(o.results) item
            JOIN dqa_business.schedules s ON s.id=(item->>'schedule_id')::uuid
            JOIN dqa_business.schedule_equipment e ON e.schedule_id=s.id
            WHERE o.id='{BATCH}' AND o.tenant_id='{T}';"""
        self.check(internal(sql), '2|2|2|t|t')

    def test_batch_reservation_failure_rolls_back_all_changes(self):
        preview = batch().split('SELECT dqa_business.execute_schedule_batch')[0]
        sql = request('SUBMIT',1) + request('MANAGER_APPROVE',2) + preview
        sql += f"""RESET ROLE; UPDATE dqa_private.human_workflow_policy SET enabled=false WHERE tenant_id='{T}';""" + w['auth'](2) + f"""
            DO $test$ BEGIN
                PERFORM dqa_business.confirm_schedule_batch('{T}','{BATCH}');
                RAISE EXCEPTION 'unexpected booking';
            EXCEPTION WHEN raise_exception THEN
                IF SQLERRM <> 'PLANNING_ACCESS_DENIED' THEN RAISE; END IF;
            END $test$;
            RESET ROLE;SELECT state,
                NOT EXISTS(SELECT 1 FROM dqa_business.schedules WHERE request_id='{REQ}'),
                NOT EXISTS(SELECT 1 FROM dqa_business.schedule_drafts WHERE request_id='{REQ}')
                FROM dqa_private.schedule_batch_operations WHERE id='{BATCH}';"""
        self.check(execute(sql, 'REAL'), 'PLANNED|t|t')

    def test_another_account_cannot_confirm_a_preview(self):
        preview = batch().split('SELECT dqa_business.execute_schedule_batch')[0]
        sql = request('SUBMIT',1) + request('MANAGER_APPROVE',2) + preview + 'RESET ROLE;' + w['auth'](3)
        result = execute(sql + f"SELECT dqa_business.confirm_schedule_batch('{T}','{BATCH}');")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('BATCH_ACCESS_DENIED', result.stderr)

    def test_outsourced_batch_reserves_only_real_executor_and_replays(self):
        for kind in ['REAL', 'VIRTUAL']:
            prefix = request('SUBMIT',1) + request('MANAGER_APPROVE',2) + confirmed(batch())
            self.check(execute(prefix + f"""SELECT dqa_business.confirm_schedule_batch('{T}','{BATCH}'); RESET ROLE;
                SELECT count(s.id),bool_and(s.status='PENDING_APPROVAL'),o.results->0->>'reserved',count(e.*)
                FROM dqa_private.schedule_batch_operations o JOIN dqa_business.schedules s ON s.id=(o.results->0->>'schedule_id')::uuid
                LEFT JOIN dqa_business.schedule_equipment e ON e.schedule_id=s.id WHERE o.id='{BATCH}' GROUP BY o.results;""", kind), '1|t|' + str(kind=='REAL').lower() + '|0')

result = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(Tests))
Path(w['a'].result).write_text(json.dumps({'passed': result.wasSuccessful(), 'tests': result.testsRun}))
raise SystemExit(not result.wasSuccessful())
