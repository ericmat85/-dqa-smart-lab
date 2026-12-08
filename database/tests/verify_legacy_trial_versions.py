"""Legacy drafts and signed reviews after a catalog revision. Rollback-only fixtures."""
import json
from pathlib import Path
import unittest

base=Path(__file__).with_name('verify_admin_outsourced_flow.py')
exec(compile(base.read_text().split('result=unittest.TextTestRunner')[0],str(base),'exec'),globals())
TRIAL='a3000000-0000-0000-0000-000000000001'
CHANGE=f"RESET ROLE;UPDATE dqa_business.trial_definitions SET specification_version='CATALOG-R2' WHERE id='{TRIAL}';"
INTERNAL=f"RESET ROLE;UPDATE dqa_business.requests SET form_details=form_details||jsonb_build_object('priority','一般') WHERE id='{REQ}';"
def edit(data):
    return 'RESET ROLE;'+w['auth'](2)+f"SELECT dqa_business.update_request_draft('{T}','{REQ}',revision,{w['literal'](data)}) FROM dqa_business.requests WHERE id='{REQ}';"

class LegacyVersionTests(unittest.TestCase):
    def run_case(self,sql,expected,deny=False):
        r=execute('\n\\set VERBOSITY verbose\n'+sql,'REAL')
        if deny:
            self.assertNotEqual(r.returncode,0)
            self.assertIn('PT409: '+expected,r.stderr)
        else:
            self.assertEqual(r.returncode,0,r.stderr)
            self.assertEqual(r.stdout.strip().splitlines()[-1],expected)

    def test_other_draft_edits_preserve_old_version(self):
        self.run_case(CHANGE+edit({'product_code':'NEW-PART'})+f"SELECT product_code,trial_snapshot->>'version'<>'CATALOG-R2' FROM dqa_business.requests WHERE id='{REQ}';",'NEW-PART|t')

    def test_same_id_does_not_silently_upgrade_and_stale_confirmation_cannot_win(self):
        for extra in [{},{'reviewed_trial_version':'CATALOG-R1'}]:
            with self.subTest(extra=extra):
                self.run_case(CHANGE+edit({'trial_id':TRIAL,**extra}),'DRAFT_TRIAL_VERSION_REVIEW_REQUIRED',True)

    def test_stale_draft_blocked_at_submission_and_reviewed_one_succeeds(self):
        self.run_case(CHANGE+request('SUBMIT',1),'DRAFT_TRIAL_VERSION_REVIEW_REQUIRED',True)
        self.run_case(CHANGE+edit({'trial_id':TRIAL,'reviewed_trial_version':'CATALOG-R2','specification':'試驗總工時：250 小時','acceptance':'合成判定'})+request('SUBMIT',1)+f"SELECT payload->'trial_snapshot'->>'version' FROM dqa_business.request_document_versions WHERE request_id='{REQ}';",'CATALOG-R2')

    def test_drift_after_signature_allows_return_but_blocks_internal_approval(self):
        prefix=INTERNAL+request('SUBMIT',1)+CHANGE
        self.run_case(prefix+request('MANAGER_APPROVE',2),'SIGNED_TRIAL_VERSION_REVIEW_REQUIRED',True)
        self.run_case(prefix+request('RETURN',2)+f"SELECT status FROM dqa_business.requests WHERE id='{REQ}';",'RETURNED')

    def test_signed_outsourced_request_can_still_proceed(self):
        self.run_case(request('SUBMIT',1)+CHANGE+request('MANAGER_APPROVE',2)+f"SELECT status FROM dqa_business.requests WHERE id='{REQ}';",'AWAITING_LMS_REVIEW')

if __name__=='__main__':
    result=unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(LegacyVersionTests))
    Path(w['a'].result).write_text(json.dumps({'passed':result.wasSuccessful(),'tests':result.testsRun}))
    raise SystemExit(not result.wasSuccessful())
