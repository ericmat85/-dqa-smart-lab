"""Month views use the same physical reservations as the planner. Rollback only."""
import json
import unittest
from pathlib import Path

base = Path(__file__).with_name('verify_admin_outsourced_flow.py')
exec(compile(base.read_text().split('result=unittest.TextTestRunner')[0],str(base),'exec'),globals())
EQUIPMENT='a4000000-0000-0000-0000-000000000001'
OPERATOR='a2000000-0000-0000-0000-000000000003'
SCHEDULE='a8000000-0000-0000-0000-000000000001'
SIGNED=request('SUBMIT',1)+request('MANAGER_APPROVE',2)

def lookup(kind,resource,month='2027-01-01',actor=2):
    return ('RESET ROLE;'+w['auth'](actor)+
        f"SELECT dqa_business.schedule_resource_calendar('{T}','{REQ}','{kind}','{resource}','{month}');")

class CalendarTests(unittest.TestCase):
    def entries(self,setup,kind,resource,month='2027-01-01'):
        r=execute(SIGNED+'RESET ROLE;'+setup+lookup(kind,resource,month),'REAL')
        self.assertEqual(r.returncode,0,r.stderr)
        return json.loads(r.stdout.strip().splitlines()[-1])

    def test_project_sibling_compound_booking_including_held_gap(self):
        projects=helpers('verify_project_requests.py')
        project=projects['G']
        command=projects['command'](2,False)
        scheduled=w['op'](131)
        for gap in [0,3]:
            next_day=5+gap
            segments=[dict(label='Humidity',equipment_id=EQUIPMENT,starts_at='2027-01-04T00:00:00+08',ends_at='2027-01-05T00:00:00+08'),
                      dict(label='Cooling',equipment_id=EQUIPMENT,starts_at=f'2027-01-{next_day:02d}T00:00:00+08',ends_at=f'2027-01-{next_day+1:02d}T00:00:00+08')]
            setup=projects['prepare'](command)+projects['execute'](command)+f"""
              RESET ROLE;
              UPDATE dqa_business.schedule_equipment SET released_at=now() WHERE schedule_id='{SCHEDULE}';
              SELECT dqa_private.human_permit('{T}','{w['op'](132)}','schedules','{scheduled}',NULL,'BOOKED');
              INSERT INTO dqa_business.schedules(tenant_id,id,legacy_id,request_id,status,executor_member_id,starts_at,ends_at,plan)
              SELECT '{T}','{scheduled}','SCH-SIBLING',id,'BOOKED','{OPERATOR}','2027-01-04T00:00:00+08',
               '2027-01-{next_day+1:02d}T00:00:00+08',jsonb_build_object('compound','{{}}'::jsonb,'segments',{w['literal'](segments)})
               FROM dqa_business.requests WHERE project_group_id='{project}' AND project_item_index=2;
              INSERT INTO dqa_business.schedule_equipment(tenant_id,schedule_id,equipment_id,reserve_from,reserve_until,allocated_units,sample_quantity)
               VALUES('{T}','{scheduled}','{EQUIPMENT}','2027-01-04T00:00:00+08','2027-01-{next_day+1:02d}T00:00:00+08',1,1);
            """
            for kind,resource in [('equipment',EQUIPMENT),('person',OPERATOR)]:
                with self.subTest(gap=gap,kind=kind):
                    rows=self.entries(setup,kind,resource)
                    row=next(r for r in rows if r['item']==2)
                    self.assertEqual((row['project'],row['item']),('合成專案',2))
                    self.assertEqual([s['label'] for s in row['stages']],['Humidity','Cooling'])
                    from datetime import datetime
                    self.assertEqual((datetime.fromisoformat(row['ends'])-datetime.fromisoformat(row['begins'])).days,next_day-3)

    def test_released_equipment_and_virtual_people_leave_no_occupancy(self):
        self.assertEqual(self.entries(f"UPDATE dqa_business.schedule_equipment SET released_at=now() WHERE schedule_id='{SCHEDULE}';",'equipment',EQUIPMENT),[])
        r=execute(SIGNED+f"RESET ROLE;SELECT dqa_private.human_permit('{T}','{w['op'](132)}','schedules','{w['op'](131)}',NULL,'BOOKED');INSERT INTO dqa_business.schedules(tenant_id,id,legacy_id,request_id,status,execution_kind,executor_member_id,starts_at,ends_at) VALUES('{T}','{w['op'](131)}','SCH-SIM','{REQ}','BOOKED','VIRTUAL','{OWN}','2027-01-04','2027-01-05');"+lookup('person',OWN),'VIRTUAL')
        self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(json.loads(r.stdout.strip().splitlines()[-1]),[])

    def test_non_planner_cannot_read_calendar(self):
        r=execute(SIGNED+lookup('equipment',EQUIPMENT,actor=4),'REAL')
        self.assertNotEqual(r.returncode,0)
        self.assertIn('PLANNING_ACCESS_DENIED',r.stderr)

    def test_internal_version_drift_blocks_batch_and_writes_no_reservations(self):
        setup=Tests().revised_emc().replace("profile_code='EMC'","profile_code='HIGH_HUMIDITY'").replace("試驗總工時：2 小時","試驗總工時：250 小時")
        setup+=f"INSERT INTO dqa_business.equipment(id,tenant_id,legacy_id,name,category,space_units,daily_hours) VALUES('{p['EQ']}','{T}','EQ-CAL-TEST','恆溫恆濕試驗機','環境試驗箱',8,24);"
        preview=batch().split('SELECT dqa_business.execute_schedule_batch')[0].replace("'equipment_count',0","'equipment_count',1")
        r=execute(setup+preview+f"RESET ROLE; SELECT payload->0->>'reason_code', (SELECT count(*) FROM dqa_business.schedules WHERE request_id='{REQ}') FROM dqa_private.schedule_batch_operations WHERE id='{BATCH}';",'REAL')
        self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(r.stdout.strip().splitlines()[-1],'PLANNING_TRIAL_VERSION_CHANGED|0')

    def test_return_and_resubmit_rebinds_current_trial_and_preserves_signed_original(self):
        trial='a3000000-0000-0000-0000-000000000001'
        setup=Tests().revised_emc().replace("profile_code='EMC'","profile_code='HIGH_HUMIDITY'").replace('試驗總工時：2 小時','試驗總工時：250 小時')
        setup+=request('RETURN',70)+f"""
          SELECT dqa_business.update_request_draft('{T}','{REQ}',q.revision,
            jsonb_build_object('trial_id','{trial}','reviewed_trial_version','NEW-CATALOG','specification','更新條件。試驗總工時：250 小時','acceptance','合成判定')) FROM dqa_business.requests q WHERE q.id='{REQ}';"""
        setup+=request('SUBMIT',71)+request('MANAGER_APPROVE',72)
        setup+=f"RESET ROLE; INSERT INTO dqa_business.equipment(id,tenant_id,legacy_id,name,category,space_units,daily_hours) VALUES('{p['EQ']}','{T}','EQ-CAL-TEST','恆溫恆濕試驗機','環境試驗箱',8,24);"
        confirmed=Tests().manual_plan(external=False).replace('execute_schedule_draft(','confirm_schedule(')
        r=execute(setup+confirmed+f"""RESET ROLE;
          SELECT count(DISTINCT payload->'trial_snapshot'->>'version'),
          (SELECT status FROM dqa_business.schedules WHERE request_id='{REQ}')
          FROM dqa_business.request_document_versions WHERE request_id='{REQ}';""",'REAL')
        self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(r.stdout.strip().splitlines()[-1],'2|PENDING_APPROVAL')

if __name__=='__main__':
    result=unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(CalendarTests))
    Path(w['a'].result).write_text(json.dumps({'passed':result.wasSuccessful(),'tests':result.testsRun}))
    raise SystemExit(not result.wasSuccessful())
