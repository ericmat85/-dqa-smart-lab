"""Exercise signed catalog-only simulations, supplier bookings and the physical booking guard."""
from pathlib import Path
import json
import unittest

base = Path(__file__).with_name('verify_admin_outsourced_flow.py')
exec(compile(base.read_text().split('result=unittest.TextTestRunner')[0], str(base), 'exec'), globals())
manual = Tests().manual_plan

def plan_custom(kind, priority, method, signed_hours=True):
    trial = 'a3000000-0000-0000-0000-000000000001'
    external = priority == '委外'
    spec = '試驗總工時：72 小時。' if signed_hours else '工時待確認'
    setup = f"""RESET ROLE;
        UPDATE dqa_business.trial_definitions SET profile_code='UNVERIFIED',duration_hours=72 WHERE id='{trial}';
        INSERT INTO dqa_private.trial_type_settings(tenant_id,trial_id,test_type,actor)
            VALUES('{T}','{trial}','POWERED_PLACEMENT','{OWN}');
        INSERT INTO dqa_business.equipment(id,tenant_id,legacy_id,name,category,space_units,daily_hours)
            VALUES('{p['EQ']}','{T}','EQ-SIM','合成供電設備','合成設備',6,24);
        INSERT INTO dqa_private.trial_editor_settings VALUES('{T}','{trial}',jsonb_build_object('equipment_ids',jsonb_build_array('{p['EQ']}'::text)));
        UPDATE dqa_business.requests SET specification='{spec}',form_details=form_details||jsonb_build_object('priority','{priority}') WHERE id='{REQ}';"""
    command = manual(external) if method == 'manual' else batch().replace("'equipment_count',0","'equipment_count',"+str(int(not external)))
    command = command.replace('execute_schedule_draft(', 'confirm_schedule(').replace('execute_schedule_batch(', 'confirm_schedule_batch(')
    verify = f"""RESET ROLE;SELECT (s.plan->>'hours_per_batch')::int,s.status,count(a.*)
        FROM dqa_business.schedules s LEFT JOIN dqa_business.schedule_equipment a ON a.schedule_id=s.id
        WHERE s.request_id='{REQ}' GROUP BY s.id;"""
    return execute(setup+request('SUBMIT',1)+request('MANAGER_APPROVE',2)+command+verify,kind)

class CustomPlacementTests(unittest.TestCase):
    def test_simulation_and_supplier_confirm_without_physical_equipment(self):
        for kind, priority in [('VIRTUAL','一般'),('VIRTUAL','委外'),('REAL','委外')]:
            for method in ['manual','batch']:
                with self.subTest(kind=kind,priority=priority,method=method):
                    r=plan_custom(kind,priority,method)
                    self.assertEqual(r.returncode,0,r.stderr)
                    self.assertEqual(r.stdout.strip().splitlines()[-1],'72|PENDING_APPROVAL|0')
    def test_unverified_internal_physical_trial_stays_blocked(self):
        r=plan_custom('REAL','一般','manual')
        self.assertNotEqual(r.returncode,0)
        self.assertIn('PLANNING_TRIAL_UNVERIFIED',r.stderr)
    def test_unsigned_duration_is_not_inferred_from_catalog(self):
        r=plan_custom('VIRTUAL','一般','manual',signed_hours=False)
        self.assertNotEqual(r.returncode,0)
        self.assertIn('PLANNING_DURATION_REQUIRED',r.stderr)

if __name__=='__main__':
    result=unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(CustomPlacementTests))
    Path(w['a'].result).write_text(json.dumps({'passed':result.wasSuccessful(),'tests':result.testsRun}))
    raise SystemExit(not result.wasSuccessful())
