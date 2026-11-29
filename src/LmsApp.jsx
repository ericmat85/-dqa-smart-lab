import BusinessText from './BusinessText.jsx';
import {businessSearchText} from './businessText.mjs';
import {includesLocalized} from './localizedSearch.mjs';
import {uiLocale,readUiPreferences} from './uiPreferences.mjs';
import BatchScheduleDialog from './BatchScheduleDialog.jsx';
import {pendingScheduleBatch} from './useBatchScheduling.js';
import {batchRowReason,changeBatchSelection,BATCH_SCHEDULE_LIMIT} from './batchScheduling.mjs';
import {compareSchedulePriority} from './schedulingCalendar.mjs';
import {firstReviewFingerprint,reviewGateDecision} from './firstReviewAIGate.mjs';
import AccountOverviewStats from './AccountOverviewStats.jsx';
import RequestIdentifier from './RequestIdentifier.jsx';
import ScheduleRequestDetails from './ScheduleRequestDetails.jsx';
import './ScheduleEditorLayout.css';
import RequestInformation,{RequestInformationHistory} from './RequestInformation.jsx';
import {registerLV1Demo} from './lv1DemoCommand.mjs';
import {PREAPPROVAL_DERIVED} from './templateStageFields.mjs';
import {DocumentMappingPage} from './DocumentCellMappingSettings.jsx';
import PreapprovalReview,{PreapprovalSignedPlan} from './PreapprovalReview.jsx';
import TemplateStageForm from './TemplateStageForm.jsx';
import {stageCommandFields,stageFormKey} from './templateStageFormState.mjs';
import FinancePage from './FinancePage.jsx';
import {canStopBusinessSchedule} from './trialCompletion.mjs';
import {humanCommand,pendingHumanOperation} from './businessHumanClient.mjs';
import ExecutionKindBadge from './ExecutionKindBadge.jsx';
import {isVirtualRequest} from './requestExecutionKind.mjs';
import useSharedSchedulePreview from './useSharedSchedulePreview.js';
import {businessClient} from './businessClient.mjs';
import {businessAIEnabled,askBusinessAI,reviewBusinessRequest} from './businessAIClient.mjs';
import BusinessAccountEntry from './BusinessAccountEntry.jsx';
import {BusinessBookButton,BusinessHumanPending} from './BusinessHumanControls.jsx';
import {originalHumanSource} from './originalBusiness.mjs';
import {scheduleDraftCommand,prepareSharedDraftForm} from './sharedScheduleDrafts.mjs';
import {scheduleDraftReferences,resourceCan} from './originalBusiness.mjs';
import useResourceMutation from './useResourceMutation.js';
import ResourceOperationNotice from './ResourceOperationNotice.jsx';
import {requestAction} from './requestWorkflowClient.mjs';
import {originalBusinessEnabled,originalBusinessAccount,loginOriginalBusiness,logoutOriginalBusiness,originalBusinessError} from './originalBusiness.mjs';
import {appStorage} from './originalBusiness.mjs';
import RequestCloseIcon from './RequestCloseIcon.jsx';
import LmsHeaderActionLabel from './LmsHeaderActionLabel.jsx';
import {AdminModuleNav} from './AdminCenterCards.jsx';
import {requireE2Enabled,applyE2Settings} from './e2PlanningSettings.mjs';
import {beginE2Activity,finishE2Activity,draftE2Activity} from './e2Activity.mjs';
import {prepareScheduleTrialForm,prepareManualTrialForm,schedulingErrorMessage} from './scheduleTrialInput.mjs';
import {reviewE1Request} from './e1Review.mjs';
import {askE2Scheduling,e2ProviderUnavailableMessage} from './e2PreviewClient.mjs';
import {canonicalE2,e2SampleEvidence,describeE2Reason,describeE2CoverageIssue,makeE2Context,makeE2Draft,validateE2Applied} from './e2Scheduling.mjs';
import AiReviewProgress from './AiReviewProgress.jsx';
import AdminCenterModule from './AdminCenterModule.jsx';
import {ADMIN_MODULES,AI_ENGINE_PAGES} from './adminCenterData.mjs';
import {canViewAdmin} from './adminCenterStore.mjs';
import './AccountRolePolish.css';
import CatalogSearchToolbar from './CatalogSearchToolbar.jsx';
import ScheduleGanttBoard from './ScheduleGanttBoard.jsx';
import {shiftGanttDate} from './scheduleGantt.mjs';
import CompactDialog from './CompactDialog.jsx';
import {deleteDemoAccount} from './accountManagement.mjs';
import './WorkspaceExpansion.css';
import ScheduleSummaryIcon from './ScheduleSummaryIcon.jsx';
import WorkspaceMenuToggle from './WorkspaceMenuToggle.jsx';
import useSidebarMobile from './useSidebarMobile.js';
import WorkspaceSidebarBrand from './WorkspaceSidebarBrand.jsx';
import './WorkspacePageHeader.css';
import EnterpriseLoginLayout from './EnterpriseLoginLayout.jsx';
import HelpTip from './HelpTip.jsx';
import AssistantIcon from './AssistantIcon.jsx';
import {startSession,endSession} from './idleSessions.mjs';
import ScheduleEditStatus from './ScheduleEditStatus.jsx';
import useManagementPreferences from './useManagementPreferences.js';
import {equipmentActivity} from './equipmentActivity.mjs';
import LoginCredentials from './LoginCredentials.jsx';
import './EnterpriseLms.css';
import './LmsCompactWorkspace.css';
import LmsSidebarIcon from './LmsSidebarIcon.jsx';
import {PORTAL_TITLES} from './portalLabels.mjs';
import CompanyBrandLogo from './CompanyBrandLogo.jsx';
import {canControlTrial,isActiveTrial,trialPauseAvailability} from './trialPermissions.mjs';
import {setTrialPaused} from './trialControls.mjs';
import ReportArchive from './ReportArchive.jsx';
import {canOpenReportArchive} from './reportArchive.mjs';
import useSystemTheme from './useSystemTheme.js';
import SystemHeaderActions from './SystemHeaderActions.jsx';
import useReportSnapshot from './useReportSnapshot.js';
import './CompanyLogo.css';
import {getRequestDate} from './requestDate.mjs';
import {caseResetVersion} from './resetCases.mjs';
import LabOperationApproval from './LabOperationReviews.jsx';
import {requestApprovalRows,requestActionLabel} from './requestApprovalRows.mjs';
import useLabSnapshot from './useLabSnapshot.js';
import {requestInformation} from './labData.mjs';
import IntelligentAssistant from './IntelligentAssistant.jsx';
import RoleSettings from './RoleSettings.jsx';
import BusinessAccountManagement from './BusinessAccountManagement.jsx';
import {BUILTIN_ROLES,readCustomRoles,canAccessLmsPage} from './customRoles.mjs';
import './ManagementPages.css';
import LiveDashboard from './LiveDashboard.jsx';
import {labNotificationCounts} from './labNotifications.mjs';
import LabReports from './LabReports.jsx';
import LabSettings from './LabSettings.jsx';
import useLabView from './useLabView.js';
import {DEMO_SCHEDULES} from './demoSchedules.mjs';
import {ALL_DEMO_REQUESTS} from './demoLmsRequests.mjs';
import {PaginatedTable} from './Pagination.jsx';
import StopScheduleDialog from './StopScheduleDialog.jsx';
import {stopRequestSchedules,readCancellationOverrides} from './requestCancellation.mjs';
import useScheduleLifecycle from './useScheduleLifecycle.js';
import {effectiveScheduleStatus} from './scheduleProgress.mjs';
import {subscribeScheduleClock,scheduleClockSnapshot,scheduleServerSnapshot} from './scheduleClock.mjs';
import ScheduleTimeline from './ScheduleTimeline.jsx';
import ScheduleViews from './ScheduleViews.jsx';
import ScheduleArrangement from './ScheduleArrangement.jsx';
import {readScheduleEquipment,validateSchedule,dateOnly,SCHEDULE_KEY,EQUIPMENT_KEY} from './scheduleEquipment.mjs';
import MaterialsPage from './MaterialsPage.jsx';
import EquipmentPage from './EquipmentPage.jsx';
import RequestInfoModal from './RequestInfoModal.jsx';
import { resolveScheduleRequest } from './scheduleRequest.mjs';
import { reviewElectronicRequest, readElectronicRequestsForLms as readApprovedRequestsForLms } from './electronicReview.mjs';
import { getSignatureHistory } from './signatureHistory.mjs';


import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import "./LmsApp.css";
import './LoginEntry.css';
import {accessSystem,canManageAccounts,canReview} from "./demoPermissions.mjs";
import ApprovalSignature from "./ApprovalSignature.jsx";
import { createDemoApprovalSignature } from "./demoApprovalSignature.mjs";
import { readDemoAccounts } from "./demoAccounts.mjs";
import { readStoredRequests, writeStoredRequests, mergeImportedRequests } from "./requestStorage.mjs";



const INITIAL_FORM = {

  name: "",

  email: "",

  role: "實驗室工程師",

  department: "DQA 實驗室",

  supervisorId: "",

  password: "",

  confirmPassword: "",

};



const NAV_ITEMS = [

  { id: "dashboard", label: "儀錶板" },

  { id: "requests", label: "試驗委託" },

  { id: "schedule", label: "排程管理" },

  { id: "equipment", label: "設備管理" },

  { id: "maintenance", label: "物料管理" },
  { id: "finance", label: "財務管理" },

  { id: "archive", label: "資料庫" },

  { id: "reports", label: "報表分析" },

  { id: "settings", label: "系統管理" },

];



const DEMO_PASSWORD = "demo1234";







function CompanyBrand({dark=false}) { return <CompanyBrandLogo dark={dark}/>; }

function ThemeToggle({ dark, onToggle }) {

  return (

    <button

      type="button"

      className="theme-toggle"

      onClick={onToggle}

      aria-label="切換深色或淺色模式"

    >

      <span data-theme-symbol={dark?"moon":"sun"}>{dark ? "☾" : "☀"}</span>

      <span>{dark ? "深色模式" : "淺色模式"}</span>

      <span className={`toggle-track ${dark ? "is-dark" : ""}`}>

        <span className="toggle-thumb" />

      </span>

    </button>

  );

}



function Footer() {

  return (

    <footer className="footer">

      <span>DQA SMART LAB AI</span>

      <span>競賽展示版 · 使用虛構資料</span>

    </footer>

  );

}



function HomePage({ dark, onToggle, onEnter }) {

  const systems = [

    {

      id: "lms",

      number: "01",

      icon: "▥",

      title: "DQA LMS",

      subtitle: "實驗室管理系統",

      description: "設備管理、試驗排程、設備保養、物料管理與報表分析。",

      color: "blue",

    },

    {

      id: "request",

      number: "02",

      icon: "▤",

      title: "電子委託單系統",

      subtitle: "Electronic Test Request",

      description: "電子信賴性評價委託、設備借出與歸還、提交委託需求。",

      color: "green",

    },

    {

      id: "lab",

      number: "03",

      icon: "⚙",

      title: "造隆實驗室系統",

      subtitle: "給實驗室人員使用",

      description: "日常作業、試驗執行、數據記錄與內部管理功能。",

      color: "orange",

    },

    {

      id: "validation",

      number: "04",

      icon: "☑",

      title: "驗證計畫",

      subtitle: "Validation Planning",

      description: "建立產品驗證計畫、設定試驗項目、追蹤進度與管理驗證結果。",

      color: "purple",

    },

  ];



  return (

    <div className={`app home-page ${dark ? "theme-dark" : "theme-light"}`}>

      <header className="home-header">

        <CompanyBrand dark={dark}/>

        <ThemeToggle dark={dark} onToggle={onToggle} />

      </header>



      <section className="hero">

        <p className="eyebrow">DQA LAB SYSTEM</p>

        <h1>造隆實驗室整合系統</h1>

        <p className="hero-subtitle">

          整合資源 · 提升效率 · 支援產品可靠度驗證

        </p>

      </section>



      <main className="systems">

        <div className="system-grid">

          {systems.map((system) => (

            <article

              key={system.id}

              className={`system-card card-${system.color}`}

            >

              <button

                type="button"

                className="card-main"

                onClick={() => onEnter(system)}

              >

                <div className="card-heading">

                  <div className="system-icon">{system.icon}</div>

                  <div className="card-title-group">

                    <h2>{system.title}</h2>

                    <p className="system-subtitle">{system.subtitle}</p>

                  </div>

                </div>



                <p className="system-description">{system.description}</p>



                <div className="card-footer">

                  <span>進入系統</span>

                  <span className="arrow-circle">→</span>

                </div>

              </button>

            </article>

          ))}

        </div>

      </main>



      <Footer />

    </div>

  );

}



export function LoginPage({

  system,

  dark,

  onToggle,

  onLogin,

  onBack,

  preview = false,

}) {

  const [email, setEmail] = useState(() => originalBusinessEnabled()?"":system.id === "lms" ? "level1@example.com" : "");

  const [password, setPassword] = useState(() => originalBusinessEnabled()?"":system.id === "lms" ? DEMO_PASSWORD : "");

  const [error, setError] = useState("");
  const loginPending=useRef(false);





  async function handleSubmit(event) {

    event.preventDefault();

    if (preview) return;

    setError("");





    if (!email.trim() || !password) {

      setError("請輸入電子郵件及密碼。");

      return;

    }



    if(loginPending.current)return;loginPending.current=true;try{await onLogin(email.trim().toLowerCase(), password, setError);}finally{loginPending.current=false;}

  }



  return (

    <div data-system={system.id} className={`app login-page entry-login ${dark ? "theme-dark" : "theme-light"}`}>
      <EnterpriseLoginLayout system={system.id} dark={dark} onToggle={onToggle}>
      <div className="login-card unified-login-form">




        <h1>{PORTAL_TITLES[system.id]||system.title}</h1>
        {preview&&<p className="enterprise-preview-note" role="status">設計品質管理目前為展示入口，尚未開放登入。</p>}



        <form onSubmit={handleSubmit}>

          <LoginCredentials accountId="login-email" passwordId="login-password" account={email} password={password} onAccountChange={setEmail} onPasswordChange={setPassword} disabled={preview}/>

          {error && (

            <p className="form-error" role="alert">

              {error}

            </p>

          )}



          <button type="submit" className="login-submit" disabled={preview}>

            {preview ? "暫未開放" : "登入系統"} <span>→</span>

          </button>

        </form>





        {originalBusinessEnabled()&&!preview&&<BusinessAccountEntry/>}
        <button type="button" className="back-button" onClick={onBack}>

          ← 返回系統首頁

        </button>

      </div>



      </EnterpriseLoginLayout>


    </div>

  );

}



function Sidebar({ active, onNavigate, onHome, open, currentUser }) {

  return (

    <>

      {open && (

        <button

          type="button"

          className="sidebar-overlay"

          aria-label="關閉選單"

          onClick={() => onNavigate(active)}

        />

      )}



      <aside id="lms-navigation" className={`sidebar ${open ? "sidebar-open" : ""}`}>

        <WorkspaceSidebarBrand className="sidebar-brand live-sidebar-brand colong-sidebar-brand"/>



        <nav className="sidebar-nav">

          {NAV_ITEMS.filter(item=>(canAccessLmsPage(currentUser,item.id)||(item.id==='settings'&&canManageAccounts(currentUser)))&&(item.id!=='archive'||canOpenReportArchive(currentUser,'lms'))&&(item.id!=='accounts'||canManageAccounts(currentUser))).map((item, index) => (

            <div

              key={item.id}

              className={index === 6 ? "nav-group-separated" : ""}

            >

              <button

                type="button"

                className={`nav-item ${

                  active === item.id ? "active" : ""

                }`}

                onClick={() => onNavigate(item.id)}

              >

                <span aria-hidden="true" className="nav-icon"><LmsSidebarIcon name={item.id}/></span>

                <span>{item.label}</span>

              </button>

            </div>

          ))}

        </nav>



        <button

          type="button"

          className="logout-button"
          aria-label="回到首頁"

          onClick={onHome}

        >

          <span className="nav-icon"><LmsSidebarIcon name="dashboard"/></span> 回到首頁

        </button>

      </aside>

    </>

  );

}



function DashboardTopbar({dark,onToggle,onMenu,onLogout,onNavigate,currentUser,notificationCounts={pendingReview:0,unscheduled:0,conflicts:0},sidebarExpanded,children}){
 return <header className="dashboard-topbar"><WorkspaceMenuToggle className="menu-button" label="切換側邊欄" controls="lms-navigation" expanded={sidebarExpanded} onClick={onMenu}/>{children}<SystemHeaderActions compactTheme dark={dark} onToggle={onToggle} account={currentUser} onLogout={onLogout} notifications={[
 {title:'待審查試驗委託',detail:'等待主管審核委託內容與報告',count:notificationCounts.pendingReview,icon:'✓',onClick:()=>onNavigate?.('requests','待審查')},
 {title:'待排程試驗',detail:'等待安排設備與試驗時間',count:notificationCounts.unscheduled,icon:'◷',onClick:()=>onNavigate?.('schedule','未排程')},
 {title:'排程衝突',detail:'設備或時段重疊，需要確認',count:notificationCounts.conflicts,icon:'!',onClick:()=>onNavigate?.('schedule','有衝突')}
 ]}/></header>;
}

function AccountManagement({ accounts, setAccounts,currentUser,onBack,backLabel='返回系統管理' }) {
  const [roles,setRoles]=useState(()=>readCustomRoles());
  const [roleSettingsOpen,setRoleSettingsOpen]=useState(false);
  const [roleCreateNonce,setRoleCreateNonce]=useState(0);
  const [deleteTarget,setDeleteTarget]=useState(null),[deleteError,setDeleteError]=useState('');

  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState(INITIAL_FORM);

  const [formError, setFormError] = useState("");

  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("全部");
  const [roleFilter,setRoleFilter]=useState('');



  const enabledCount = accounts.filter(

    (account) => account.status === "啟用中"

  ).length;



  const disabledCount = accounts.length - enabledCount;



  const filteredAccounts = accounts.filter((account) => {

    const keyword = search.trim().toLowerCase();



    const matchesSearch =

      !keyword ||

      includesLocalized(account.name,keyword) ||

      includesLocalized(account.email,keyword) ||

      includesLocalized(account.department,keyword);



    const matchesFilter =

      filter === "全部" || account.status === filter;



    return matchesSearch && matchesFilter && (!roleFilter||account.role===roleFilter);

  });



  function updateField(event) {

    const { name, value } = event.target;



    setFormData((previous) => ({

      ...previous,

      [name]: value,

    }));



    setFormError("");

    setNotice("");

  }



  function resetForm() {

    setFormData(INITIAL_FORM);

    setEditingId(null);

    setFormError("");

    setShowForm(false);

  }



  function openNewAccountForm() {

    setFormData(INITIAL_FORM);

    setEditingId(null);

    setFormError("");

    setNotice("");

    setShowForm(true);

  }



  function openEditForm(account) {

    setFormData({

      name: account.name,

      email: account.email,

      role: account.role,

      department: account.department,

      supervisorId: account.supervisorId || "",

      password: "",

      confirmPassword: "",

    });



    setEditingId(account.id);

    setFormError("");

    setNotice("");

    setShowForm(true);

  }



  function handleSubmit(event) {

    event.preventDefault();

    setFormError("");

    setNotice("");



    const name = formData.name.trim();

    const email = formData.email.trim().toLowerCase();

    const department = formData.department.trim();



    if (!name || !email || !department) {

      setFormError("請完整填寫姓名、電子郵件及所屬部門。");

      return;

    }



    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;



    if (!emailPattern.test(email)) {

      setFormError("請輸入有效的電子郵件地址。");

      return;

    }



    const duplicated = accounts.some(

      (account) =>

        account.email.toLowerCase() === email &&

        account.id !== editingId

    );



    if (duplicated) {

      setFormError("此電子郵件已經建立帳號，請使用其他電子郵件。");

      return;

    }



    if (!editingId && formData.password.length < 12) {

      setFormError("密碼至少需要 12 個字元。");

      return;

    }



    if (

      formData.password &&

      formData.password.length < 12

    ) {

      setFormError("新密碼至少需要 12 個字元。");

      return;

    }



    if (

      formData.password !== formData.confirmPassword

    ) {

      setFormError("兩次輸入的密碼不一致，請重新確認。");

      return;

    }



    if (editingId) {

      setAccounts((previous) =>

        previous.map((account) =>

          account.id === editingId

            ? {

                ...account,

                name,

                email,

                role: formData.role,

                supervisorId: formData.supervisorId || "",

                department,

              }

            : account

        )

      );



      setNotice(

        "帳號資料已在本次 Demo 畫面更新。"

      );

    } else {

      const newAccount = {

        id: `U${Date.now()}`,

        name,

        email,

        role: formData.role,

        supervisorId: formData.supervisorId || "",

        department,

        status: "啟用中",

        lastLogin: "尚未登入",

      };



      setAccounts((previous) => [

        ...previous,

        newAccount,

      ]);



      setNotice(

        "帳號已加入清單。展示登入統一使用測試密碼 demo1234，表單密碼不會儲存。"

      );

    }



    resetForm();

  }



  function toggleAccountStatus(account) {

    const nextStatus =

      account.status === "啟用中" ? "已停用" : "啟用中";



    setAccounts((previous) =>

      previous.map((item) =>

        item.id === account.id

          ? { ...item, status: nextStatus }

          : item

      )

    );



    setNotice(

      `${account.name} 的展示狀態已改為「${nextStatus}」。`

    );

  }



  return (

    <section className="panel account-management">

      <div className="account-page-heading">

        <div>

          <div className="help-title-row"><h2><LmsSidebarIcon name="accounts"/>帳號與權限管理</h2><p className="account-inline-help">集中管理使用者、角色與功能權限，從帳號指派到簽核層級一次完成。</p></div>

        </div>



        <div className="account-heading-actions"><button type="button" className="primary-button" onClick={()=>{setRoleSettingsOpen(true);setRoleCreateNonce(n=>n+1);}}><LmsHeaderActionLabel icon="add">建立新角色</LmsHeaderActionLabel></button>{onBack&&backLabel!=='返回系統管理'&&<button type="button" className="template-btn secondary account-back-button" onClick={onBack}><LmsHeaderActionLabel icon="back">{backLabel}</LmsHeaderActionLabel></button>}<button

          type="button"

          className="primary-button"

          onClick={()=>{setRoleSettingsOpen(false);openNewAccountForm();}}

        >

          <LmsHeaderActionLabel icon="add">＋ 新增帳號</LmsHeaderActionLabel>

        </button></div>

      </div>




<AccountOverviewStats total={accounts.length} enabled={enabledCount} disabled={disabledCount}/>

      <div className="workspace-tab-toolbar account-access-toolbar"><div className="schedule-view-tabs account-access-tabs" role="tablist" aria-label="帳號與權限管理">
        {[[false,'帳號清單',accounts.length],[true,'角色與權限',BUILTIN_ROLES.length+roles.length]].map(([key,label,count])=><button type="button" key={label} role="tab" id={key?'access-tab-roles':'access-tab-accounts'} aria-selected={roleSettingsOpen===key} aria-controls={key?'access-panel-roles':'access-panel-accounts'} tabIndex={roleSettingsOpen===key?0:-1} onClick={()=>{setRoleSettingsOpen(key);if(key!==roleSettingsOpen)setRoleCreateNonce(0);}} onKeyDown={event=>{if(['ArrowRight','ArrowLeft','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?false:event.key==='End'?true:!roleSettingsOpen;setRoleSettingsOpen(next);if(next!==roleSettingsOpen)setRoleCreateNonce(0);document.getElementById(next?'access-tab-roles':'access-tab-accounts')?.focus();}}}><strong>{label}</strong><span>{count}</span></button>)}
      </div>{!roleSettingsOpen&&<CatalogSearchToolbar kind="帳號" label="搜尋帳號" placeholder="搜尋姓名、電子郵件或部門..." value={search} onChange={setSearch} onClear={()=>{setSearch('');setRoleFilter('');setFilter('全部');}} className="account-toolbar"><select aria-label="依角色篩選" value={roleFilter} onChange={event=>setRoleFilter(event.target.value)}><option value="">全部角色</option>{[...BUILTIN_ROLES,...roles.map(role=>role.name)].map(name=><option key={name}>{name}</option>)}</select><select

          className="account-role-filter"

          value={filter}

          onChange={(event) => setFilter(event.target.value)}

          aria-label="依狀態篩選"

        >

          <option value="全部">全部帳號</option>

          <option value="啟用中">啟用中</option>

          <option value="已停用">已停用</option>

        </select></CatalogSearchToolbar>}</div>
      <div id="access-panel-roles" role="tabpanel" aria-labelledby="access-tab-roles" hidden={!roleSettingsOpen}>{roleSettingsOpen&&<RoleSettings key={roleCreateNonce} initialCreate={roleCreateNonce>0} hideCreateAction embedded roles={roles} accounts={accounts} onClose={()=>setRoleSettingsOpen(false)} onSave={setRoles}/>}</div>
      <div id="access-panel-accounts" role="tabpanel" aria-labelledby="access-tab-accounts" hidden={roleSettingsOpen}>
      {notice && (

        <div className="account-notice" role="status">

          <span>{notice}</span>

          <button

            type="button"

            onClick={() => setNotice("")}

            aria-label="關閉訊息"

          >

            ×

          </button>

        </div>

      )}



      {showForm && (

        <CompactDialog title={editingId?"編輯帳號":"新增帳號"} onClose={resetForm}><form className="account-form" onSubmit={handleSubmit}>





          <div className="account-form-grid">

            <label>

              姓名

              <input

                type="text"

                name="name"

                value={formData.name}

                onChange={updateField}

                placeholder="請輸入姓名"

                autoComplete="name"

                required

              />

            </label>



            <label>

              登入帳號（電子郵件）

              <input

                type="email"

                name="email"

                value={formData.email}

                onChange={updateField}

                placeholder="例如：level0@example.com"

                autoComplete="username"

                required

              />

            </label>



            <label>

              角色

              <select

                name="role"
                aria-label="角色"

                value={formData.role}

                onChange={updateField}

                required

              >

                <option value="實驗室工程師">實驗室工程師</option>
                <option value="實驗室副工程師">實驗室副工程師</option>
                <option value="委託者">委託者</option>
                <option value="委託者主管">委託者主管</option>
                <option value="一階主管">一階主管</option>
                <option value="二階主管">二階主管</option>
                <option value="三階主管">三階主管</option>
                <option value="系統管理員">系統管理員</option>
                <option value="檢視者">檢視者</option>{roles.map(role=><option key={role.id} value={role.name}>{role.name}</option>)}

              </select>

            </label>



            {formData.role === "委託者" && <label>直屬委託者主管<select name="supervisorId" value={formData.supervisorId || ""} onChange={updateField}><option value="">尚未設定</option>{accounts.filter(a => a.id !== editingId && a.role === "委託者主管" && a.status === "啟用中").map(a => <option key={a.id} value={a.id}>{a.name}（{a.email}）</option>)}</select><small>委託送出時自動交由此主管簽核。</small></label>}

            <label>

              所屬部門

              <input

                type="text"

                name="department"

                value={formData.department}

                onChange={updateField}

                placeholder="例如：DQA 實驗室"

                required

              />

            </label>



            <label>

              {editingId ? "變更密碼（選填）" : "設定密碼"}

              <input

                type="password"

                name="password"

                value={formData.password}

                onChange={updateField}

                placeholder={

                  editingId

                    ? "不修改請留空"

                    : "至少 12 個字元"

                }

                autoComplete="new-password"

                minLength={12}

                required={!editingId}

              />

            </label>



            <label>

              確認密碼

              <input

                type="password"

                name="confirmPassword"

                value={formData.confirmPassword}

                onChange={updateField}

                placeholder="請再次輸入密碼"

                autoComplete="new-password"

                minLength={12}

                required={!editingId || !!formData.password}

              />

            </label>

          </div>



          <p className="account-inline-help">

            登入帳號以電子郵件為準。密碼欄位目前僅供表單驗證展示；

            正式環境必須由後端安全處理，不可儲存明文密碼。

          </p>



          {formError && (

            <p className="form-error" role="alert">

              {formError}

            </p>

          )}



          <div className="account-form-actions">

            <button type="submit" className="primary-button">

              {editingId ? "儲存修改" : "建立帳號"}

            </button>



            <button

              type="button"

              className="account-cancel-button"

              onClick={resetForm}

            >

              取消

            </button>

          </div>

        </form></CompactDialog>

      )}







      <div className="table-scroll">

        <PaginatedTable resetKey={`${search}:${filter}:${roleFilter}`} className="account-table">

          <thead>

            <tr>

              <th>使用者</th>

              <th>登入帳號（電子郵件）</th>

              <th>角色</th>

              <th>所屬部門</th>

              <th>狀態</th>

              <th>最後登入</th>

              <th>操作</th>

            </tr>

          </thead>



          <tbody>

            {filteredAccounts.map((account) => (

              <tr key={account.id}>

                <td>

                  <div className="account-user-cell">

                    <span className="account-avatar">

                      {account.name.slice(0, 1)}

                    </span>

                    <div>

                      <strong>{account.name}</strong>

                      <small>{account.id}</small>

                    </div>

                  </div>

                </td>



                <td>{account.email}</td>



                <td>

                  <span className="account-role-pill">

                    {account.role}

                  </span><small className="account-role-scope">{roles.find(role=>role.name===account.role)?`${roles.find(role=>role.name===account.role).pages.length} 個功能頁面 · ${roles.find(role=>role.name===account.role).level?'第 '+roles.find(role=>role.name===account.role).level+' 階審查':'一般角色'}`:'系統內建角色'}</small>

                </td>



                <td>{account.department}</td>



                <td>

                  <span

                    className={`account-status ${

                      account.status === "啟用中"

                        ? "enabled"

                        : "disabled"

                    }`}

                  >

                    <i />

                    {account.status}

                  </span>

                </td>



                <td>{account.lastLogin}</td>



                <td>

                  <div className="account-row-actions">

                    <button

                      type="button"

                      onClick={() => openEditForm(account)}

                    >

                      編輯

                    </button>



                    <button

                      type="button"

                      onClick={() => toggleAccountStatus(account)}

                    >

                      {account.status === "啟用中"

                        ? "停用"

                        : "啟用"}

                    </button><button type="button" disabled={account.id===currentUser?.id} onClick={()=>{setDeleteTarget(account);setDeleteError('');}}>刪除</button>

                  </div>

                </td>

              </tr>

            ))}



            {filteredAccounts.length === 0 && (

              <tr>

                <td colSpan={7} className="account-empty">

                  找不到符合條件的帳號。

                </td>

              </tr>

            )}

          </tbody>

        </PaginatedTable>

      </div>



      <p className="account-inline-help">

        Demo 帳號、角色與權限供流程展示，保存於目前瀏覽器；

        正式帳號驗證與權限控管需由後端服務執行。

      </p>

      </div>
    {deleteTarget&&<CompactDialog title="刪除帳號" onClose={()=>setDeleteTarget(null)}><div className="account-delete-confirm"><p>確認刪除 {deleteTarget.name}（{deleteTarget.email}）？此帳號將無法登入，既有操作歷史仍保留。</p>{deleteError&&<p role="alert">{deleteError}</p>}<div className="account-form-actions"><button type="button" className="account-cancel-button" onClick={()=>setDeleteTarget(null)}>取消</button><button type="button" className="primary-button" onClick={()=>{try{const next=deleteDemoAccount(readDemoAccounts(),deleteTarget.id,currentUser?.id);setAccounts(next);setNotice(`帳號 ${deleteTarget.name} 已刪除。`);setDeleteTarget(null);}catch(error){setDeleteError(error.message);}}}>確認刪除</button></div></div></CompactDialog>}</section>

  );

}



function RequestsPage({ onPendingReviewCountChange = () => {}, currentUser,subPage=null,onExit }) {
 const workflow=useResourceMutation({endpoint:'/workflow',storagePrefix:'dqa-request-workflow-pending-v1'}),reviewContext=useRef(null);
 const requestResetEpoch=useRef(caseResetVersion());
 const reportRows=useReportSnapshot();
 const approvalSnapshot=useLabSnapshot();
 const [requestStatusFilter,setRequestStatusFilter]=useState('all');
 const [approvalOperationId,setApprovalOperationId]=useState(null);
 const [approvalInfo,setApprovalInfo]=useState(null);

 const [requests,setRequests] = useState(() => {
   return originalBusinessEnabled()?readStoredRequests([]):mergeImportedRequests(readStoredRequests(ALL_DEMO_REQUESTS), readApprovedRequestsForLms());
 });
 useEffect(() => {
   const refresh = () => setRequests(old => {
     return originalBusinessEnabled()?readStoredRequests([]):mergeImportedRequests(readCancellationOverrides(old), readApprovedRequestsForLms());
   });
   window.addEventListener("focus", refresh);
   window.addEventListener("storage", refresh);
   window.addEventListener("dqa:request-updated", refresh);
   return () => { window.removeEventListener("focus", refresh); window.removeEventListener("storage", refresh); window.removeEventListener("dqa:request-updated", refresh); };
 }, []);
 const [storageError, setStorageError] = useState("");
 useEffect(() => {
   if(originalBusinessEnabled()||requestResetEpoch.current!==caseResetVersion())return;
   // Report the result of synchronizing with browser storage.
   // eslint-disable-next-line react-hooks/set-state-in-effect
   setStorageError(writeStoredRequests(requests) ? "" : "簽核資料尚未儲存：瀏覽器空間不足或禁止儲存，請勿關閉此頁並先釋出空間。");
 }, [requests]);
 const [selected,setSelected] = useState(null);
 const [selectedFromHistory,setSelectedFromHistory] = useState(false);
 const [modalMode,setModalMode] = useState("view");
 const [search,setSearch] = useState("");
 const [comment,setComment] = useState("");
 const [reviewSignature,setReviewSignature] = useState("");
 const [templateStageState,setTemplateStageState]=useState(null);
 const lv1FieldFill=useRef(null);
 const registerFieldDemo=useCallback(handler=>{lv1FieldFill.current=handler;return()=>{if(lv1FieldFill.current===handler)lv1FieldFill.current=null;};},[]);
 const [reviewMode,setReviewMode] = useState("draw");
 const [reviewInputVersion,setReviewInputVersion] = useState(0);
 const [notice,setNotice] = useState("");
 const [aiReview,setAiReview] = useState(null);
 const [aiReviewEnabled,setAiReviewEnabled]=useState(false),[aiAcknowledged,setAiAcknowledged]=useState('');
 const latestReview=useRef(null);
 const [aiReviewing,setAiReviewing] = useState(false);
 const aiReviewOperation=useRef(null);useEffect(()=>()=>aiReviewOperation.current?.abort(),[selected]);
 const [aiProgress,setAiProgress] = useState(0);
 const aiReviewButton=useRef(null);
 const [showHistory,setShowHistory] = useState(subPage==='history');
 const [historyFilter,setHistoryFilter] = useState("完成");
 const approvalRows=requestApprovalRows(requests,approvalSnapshot.labOperations,approvalSnapshot.schedules,approvalSnapshot.borrows,reportRows);
 const pendingCount=approvalRows.filter(row=>row.status==='待審查').length;
 const reviewTabs=[['all','全部委託',approvalRows.length],...['待審查','待核准','待審核'].map(status=>[status,status,approvalRows.filter(row=>row.status===status).length])];
 const activeReviewTab=Math.max(0,reviewTabs.findIndex(([key])=>key===requestStatusFilter));
 function reviewTabKeyDown(event,index){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();
  const next=event.key==='Home'?0:event.key==='End'?reviewTabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+reviewTabs.length)%reviewTabs.length;
  setRequestStatusFilter(reviewTabs[next][0]);document.getElementById(`request-review-tab-${next}`)?.focus();
 }
 useEffect(() => {
   onPendingReviewCountChange(pendingCount);
 }, [pendingCount, onPendingReviewCountChange]);
 const current = requests.find(r=>r.id===selected);
 const reviewSource=approvalSnapshot.electronic.find(r=>r.id===current?.id)||current;
 const aiFingerprint=firstReviewFingerprint({actor:currentUser?.id,request:reviewSource,stage:templateStageState,signature:reviewSignature,comment,enabled:aiReviewEnabled});
 useLayoutEffect(()=>{latestReview.current={fingerprint:aiFingerprint,id:current?.id,enabled:aiReviewEnabled};},[aiFingerprint,current?.id,aiReviewEnabled]);
 useEffect(()=>{setAiReview(null);setAiAcknowledged('');aiReviewOperation.current?.abort();},[aiFingerprint]);
 useEffect(()=>{setAiReviewEnabled(false);setAiAcknowledged('');return()=>{aiReviewOperation.current?.abort();latestReview.current=null;};},[currentUser?.id]);
 useEffect(()=>{if(!selected){reviewContext.current=null;return;}if(reviewContext.current?.id!==selected){const r=requests.find(v=>v.id===selected);reviewContext.current={id:selected,revision:r?.sourceRevision};}},[selected,requests]);
 useEffect(() => {
   if (!selected || !selectedFromHistory) return;
   const preventEscapeClose = (event) => {
     if (event.key === "Escape") {
       event.preventDefault();
       event.stopPropagation();
       event.stopImmediatePropagation();
     }
   };
   document.addEventListener("keydown", preventEscapeClose, true);
   return () => document.removeEventListener("keydown", preventEscapeClose, true);
 }, [selected, selectedFromHistory]);
 const update = (id,fn)=>setRequests(old=>old.map(r=>r.id===id?fn(r):r));
 const stamp=()=>new Date().toLocaleString(uiLocale(),{hour12:false});
 async function runAIReview(request,fingerprint){
  if(!request||aiReviewOperation.current)return null;const controller=new AbortController();aiReviewOperation.current=controller;setAiReviewing(true);setAiProgress(0);setAiReview(null);setAiAcknowledged('');
  try{
   if(originalBusinessEnabled()&&!businessAIEnabled())throw Error('此版本尚未啟用 AI 模型，本次未核准。');
   const source=approvalSnapshot.electronic.find(r=>r.id===request.id)||request;
   const result=businessAIEnabled()?await reviewBusinessRequest({...source,databaseId:request.databaseId||source.databaseId,sourceRevision:request.sourceRevision||source.sourceRevision},{signal:controller.signal,firstReview:request.preapprovalWorkflow?{expected_plan_revision:templateStageState.planRevision,sample_revision:templateStageState.sampleRevision,review_fields:templateStageState.fields}:undefined}):reviewE1Request(source,{report:reportRows.find(r=>r.requestId===request.id)});
   if(controller.signal.aborted||latestReview.current?.fingerprint!==fingerprint)return null;
   const checked={...result,id:request.id,fingerprint};setAiReview(checked);setAiProgress(100);return checked;
  }catch(error){if(!controller.signal.aborted)setNotice(error.message);return null;}finally{if(aiReviewOperation.current===controller){aiReviewOperation.current=null;setAiReviewing(false);}}
 }
 function fillDemoReview() {
   const fail=message=>({ok:false,message});
   if(!current||selectedFromHistory||modalMode!=='review'||current.status!=='待審查'||current.approval!==0)return fail('請先開啟待一階審查案件的「LV1審查」視窗。');
   const source=approvalSnapshot.electronic.find(r=>r.id===current.id)||current;
   if(!isVirtualRequest(source))return fail('此指令只適用虛擬委託，真實委託請由審查人員自行核對填寫。');
   if(!canReview(currentUser,{...current,approvals:current.approvalRecords||[]}))return fail('目前帳號沒有本案的一階審查權限。');
   if(workflow.locked||aiReviewing)return fail('目前操作尚未完成，請先確認處理結果。');
   if(originalBusinessEnabled()&&(source.sourceRevision!==current.sourceRevision||reviewContext.current?.revision!==current.sourceRevision))return fail('案件版本已更新，請重新開啟一階審查。');
   const manual=Object.entries(templateStageState?.fields||{}).some(([key,value])=>!PREAPPROVAL_DERIVED.includes(key)&&(Array.isArray(value)?value.length:!!value));
   if((reviewSignature||comment.trim()||manual)&&!window.confirm('Demo 填入會覆蓋目前未送出的檢核資料、簽名與審查意見，是否繼續？'))return fail('已取消填入，原內容保留。');
   if(originalBusinessEnabled()&&!lv1FieldFill.current?.())return fail('請等待一階資料讀取完成，並關閉其他編輯視窗後再填入。');
   setReviewInputVersion(version=>version+1);setReviewMode('upload');setReviewSignature(createDemoApprovalSignature());
   setComment('DEMO 測試：已確認委託內容與試驗需求，僅供審查流程展示。');
   const message='已填入合成檢核資料、Demo 簽名與審查意見。請確認排程、樣品編號及內容後再送出；尚未儲存或核准。';setNotice(message);return {ok:true,message};
 }
 useEffect(()=>registerLV1Demo({actorId:currentUser?.id,run:fillDemoReview}));

 async function decide(returnIt){ if(!current||aiReviewing)return;
   if(!returnIt&&current.approval===0){
    try{
     if(!canReview(currentUser,{...current,approvals:current.approvalRecords||[]}))throw Error('目前帳號沒有本案的一階審查權限。');
     if(!reviewSignature)throw Error('請先完成電子簽名。');
     if(originalBusinessEnabled())stageCommandFields(templateStageState,stageFormKey(reviewSource.documentVersionId,'LMS_1'));
     const fingerprint=aiFingerprint;let checked=aiReview;
     if(reviewGateDecision({enabled:aiReviewEnabled,fingerprint,result:checked,acknowledged:aiAcknowledged})==='CHECK'){
      checked=await runAIReview(current,fingerprint);if(!checked||latestReview.current?.fingerprint!==fingerprint)return;
     }
     if(reviewGateDecision({enabled:aiReviewEnabled,fingerprint,result:checked,acknowledged:aiAcknowledged})==='CONFIRM'){setNotice('AI 已列出待確認疑點，請逐項核對並勾選確認，再按核准。');return;}
    }catch(error){setNotice(error.message);return;}
   }
   if(originalBusinessEnabled()){
     if(workflow.locked)return;const expectedRevision=reviewContext.current?.revision;if(!expectedRevision){setNotice('請重新開啟案件後簽核。');return;}
     try{if(await workflow.submit(requestAction(current,returnIt?'RETURN':'LMS_APPROVE',{signature:reviewSignature,comment,expectedRevision,planRevision:!returnIt&&current.preapprovalWorkflow&&current.approval===0?templateStageState?.planRevision:undefined,templateFields:!returnIt&&current.approval===0?stageCommandFields(templateStageState,stageFormKey((approvalSnapshot.electronic.find(r=>r.id===current.id)||current).documentVersionId,'LMS_1')):undefined}),'簽核結果已保存至資料庫。')){setRequests(readStoredRequests([]));setComment('');setReviewSignature('');setReviewInputVersion(v=>v+1);setSelected(null);}}catch(e){setNotice(e.code==='TEMPLATE_STAGE_LOCAL_VALIDATION'?e.message:originalBusinessError(e));}return;
   }
   if (current.source === 'electronic-request') {
     try {
       const result = reviewElectronicRequest({id:current.id, accountId:currentUser?.id, expectedRevision:current.sourceRevision, returnIt, signature:reviewSignature, comment});
       setRequests(old => mergeImportedRequests(old, readApprovedRequestsForLms()));
       window.dispatchEvent(new Event('dqa:review-updated'));
       setNotice(returnIt ? '已退回電子委託，委託者可補件重送。' : result.lmsReview.approval >= 2 ? '雙階審查完成，電子委託已更新為待排程。' : '第一階已核准並同步，等待第二階主管審查。');
       setComment(''); setReviewSignature(''); setReviewMode('draw');
       setReviewInputVersion(version => version + 1);
       if (returnIt || result.lmsReview.approval >= 2) setSelected(null);
     } catch (error) { setNotice(error.message || '無法儲存審查結果，請檢查瀏覽器空間後重試。'); }
     return;
   }
 if(!canReview(currentUser,{...current,participantIds:current.applicant===currentUser?.name?[currentUser.id]:[],approvals:current.approvalRecords||[]})){setNotice("此帳號無權審核本案件，或已參與本案件的審查。");return;} if(!returnIt&&!reviewSignature){setNotice("請先完成電子簽名。");return;} if(returnIt&&!comment.trim()){setNotice("退回原因必填。");return;}  const level=current.approval+1; const action=returnIt?`第${level}階主管退回：${comment||"請補充資料"}`:`第${level}階主管核准`; update(current.id,r=>({...r,status:returnIt?"退回":level>=2?"完成":"待審查",approval:returnIt?0:level,approvalRecords:[...(r.approvalRecords||[]),{stage:level,actorId:currentUser.id,action:returnIt?"退回":"核准",at:new Date().toISOString()}],signatureRecords:[...getSignatureHistory(r),{stage:level,actor:currentUser.name,comment:comment.trim(),actorId:currentUser.id,signature:reviewSignature,at:new Date().toISOString(),decision:returnIt?"退回":"核准"}],history:[...r.history,`${stamp()} ${action}`]})); setNotice(returnIt?"已退回申請人補件；重新送出後將由第一階主管重新審查。":level>=2?"兩階主管皆已核准，委託狀態更新為完成。":"第一階主管已核准，等待第二階主管審查。"); setComment(""); setReviewSignature("");setReviewMode("draw"); if(returnIt||level>=2)setSelected(null); else setSelected(current.id); }
 const visible=approvalRows.filter(r=>(requestStatusFilter==='all'||r.status===requestStatusFilter)&&includesLocalized(`${r.id} ${r.productCode||''} ${r.title} ${businessSearchText('request',r)} ${r.department} ${r.applicant}`,search));
 const historical=requests.filter(r=>(historyFilter==="完成"?["完成","已完成","已結案"].includes(r.status):r.status===historyFilter)&&includesLocalized(`${r.id} ${r.productCode||""} ${r.title} ${businessSearchText('request',r)} ${r.department} ${r.applicant}`,search));
 function leaveRequestDetail(){setSelected(null);setAiReview(null);if(selectedFromHistory){setSelectedFromHistory(false);setShowHistory(true);}}
 return <section className="panel generic-page lms-compact-requests"><div className={subPage?"template-page has-request-subpage":"template-page"}><div className="template-heading"><div><div className="help-title-row"><h2><LmsSidebarIcon name="requests"/>試驗委託管理</h2><HelpTip>本頁顯示待審查、待核准與報告待審核委託；已完成、取消及退回案件請至歷史委託查詢。</HelpTip></div></div><a className="template-btn secondary request-history-button" href="/lms/requests/history" target="_blank" rel="opener"><LmsHeaderActionLabel icon="history">歷史委託</LmsHeaderActionLabel></a></div>
 <div className="workspace-tab-toolbar request-review-toolbar"><div className="schedule-view-tabs request-review-tabs workspace-primary-tabs" role="tablist" aria-label="委託審查分類">{reviewTabs.map(([key,label,count],index)=><button type="button" role="tab" key={key} id={`request-review-tab-${index}`} aria-selected={requestStatusFilter===key} aria-controls="request-review-panel" tabIndex={requestStatusFilter===key?0:-1} onClick={()=>setRequestStatusFilter(key)} onKeyDown={event=>reviewTabKeyDown(event,index)}><strong>{label}</strong><span>{count}</span></button>)}</div><CatalogSearchToolbar kind="委託" placeholder="搜尋委託編號、產品代碼、試驗項目、部門…" value={search} onChange={setSearch} onClear={()=>setSearch('')}/></div>
 {approvalOperationId&&<LabOperationApproval operationId={approvalOperationId} currentUser={currentUser} onClose={()=>setApprovalOperationId(null)}/>}
 {approvalInfo&&<RequestInfoModal account={currentUser} request={approvalInfo} onClose={()=>setApprovalInfo(null)}/>}
 {storageError && <div className="template-notice" role="alert">{storageError}<button type="button" onClick={() => setStorageError(writeStoredRequests(requests) ? "" : storageError)}>重試儲存</button></div>}
 <ResourceOperationNotice operation={workflow} onSaved={()=>setSelected(null)}/>
 {notice&&<div className="template-notice">{notice}<button className="notice-close" onClick={()=>setNotice("")}>×</button></div>}
 <section id="request-review-panel" role="tabpanel" aria-labelledby={`request-review-tab-${activeReviewTab}`} tabIndex={0}>
 <div className="template-table-wrap"><PaginatedTable resetKey={`${search}:${historyFilter}:${requestStatusFilter}`} className="template-table"><thead><tr>{["委託編號","產品代碼","試驗項目","委託部門","申請人","優先順序","提交日期","狀態","操作"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{visible.map(r=><tr key={r.operationId||r.id}><td><button type="button" className="request-id-link" onClick={()=>{if(r.reportId){setApprovalInfo(requestInformation(r,approvalSnapshot));return;}if(r.operationId?.startsWith('borrow:')){setApprovalOperationId(r.operationId);return;}if(r.operationId){setApprovalInfo({...requestInformation(r,approvalSnapshot),status:'待核准'});return;}setSelected(r.id);setReviewSignature("");setReviewMode("draw");setSelectedFromHistory(false);setModalMode(r.status==="待審查"?"review":"view");setComment("");setAiReview(null)}} title={`查看 ${r.id} 委託單細節`}><RequestIdentifier>{r.id}</RequestIdentifier></button></td><td>{r.productCode||"—"}</td><td><BusinessText kind="request" row={r} field="title"/></td><td>{r.department}</td><td>{r.applicant}</td><td>{r.priority}</td><td>{r.submitted}</td><td><span className={`template-status status-${r.status}`}>{r.status}</span></td><td><button className="template-btn secondary" style={{padding:"7px 10px"}} onClick={()=>{if(r.operationId){setApprovalOperationId(r.operationId);return;}setSelected(r.id);setReviewSignature("");setReviewMode("draw");setSelectedFromHistory(false);setModalMode(r.status==="待審查"?"review":"view");setComment("");setAiReview(null);}}>{requestActionLabel(r)}</button></td></tr>)}</tbody></PaginatedTable>{!visible.length&&<div className="template-empty">沒有符合條件的委託</div>}</div></section>
 <div className="template-info">顯示委託審查、申請核准與二／三階報告審核；已結案報告可在案件歷程查閱。</div>
 {showHistory&&<div className="workspace-subpage"><section className="workspace-subpage-panel history-modal" role="region" aria-labelledby="history-modal-title"><div className="request-modal-header"><div><div className="help-title-row"><h3 id="history-modal-title"><LmsSidebarIcon name="requests"/>歷史委託</h3><HelpTip>查詢已完成、取消及退回的委託單；此處僅供檢視。</HelpTip></div></div><button className="request-modal-close" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",textAlign:"center",lineHeight:1,padding:0}} aria-label="關閉歷史委託" onClick={()=>subPage?onExit():setShowHistory(false)}><RequestCloseIcon/></button></div><div className="request-modal-body"><div className="workspace-tab-toolbar workspace-history-toolbar"><span className="workspace-history-label">委託紀錄</span><CatalogSearchToolbar kind="歷史委託" placeholder="搜尋委託編號、產品代碼、試驗項目、部門…" value={search} onChange={setSearch} onClear={()=>{setSearch('');setHistoryFilter('完成');}} className="history-toolbar"><select aria-label="歷史委託狀態" className="template-select" value={historyFilter} onChange={e=>setHistoryFilter(e.target.value)}>{["完成","取消","退回"].map(x=><option key={x} value={x}>{x}</option>)}</select></CatalogSearchToolbar></div><div className="template-table-wrap history-table-wrap"><PaginatedTable resetKey={`${search}:${historyFilter}`} className="template-table"><thead><tr>{["委託編號","產品代碼","試驗項目","委託部門","申請人","提交日期","狀態","操作"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{historical.map(r=><tr key={r.id}><td><button type="button" className="request-id-link" onClick={()=>{setSelected(r.id);setSelectedFromHistory(true);setModalMode("view");setComment("");setAiReview(null);if(!subPage)setShowHistory(false)}}><RequestIdentifier>{r.id}</RequestIdentifier></button></td><td>{r.productCode||"—"}</td><td><BusinessText kind="request" row={r} field="title"/></td><td>{r.department}</td><td>{r.applicant}</td><td>{r.submitted}</td><td><span className={`template-status status-${r.status}`}>{r.status}</span></td><td><button className="template-btn secondary" style={{padding:"7px 10px"}} onClick={()=>{setSelected(r.id);setSelectedFromHistory(true);setModalMode("view");setComment("");setAiReview(null);if(!subPage)setShowHistory(false)}}>查看</button></td></tr>)}</tbody></PaginatedTable>{!historical.length&&<div className="template-empty">此分類目前沒有歷史委託</div>}</div></div></section></div>}
 {aiReviewing&&current&&modalMode==='review'&&<AiReviewProgress live={businessAIEnabled()} progress={aiProgress} returnFocus={aiReviewButton} onCancel={()=>{aiReviewOperation.current?.abort();setAiReviewing(false);setAiProgress(0);}}/>}
 {current&&<div className="request-modal-backdrop" role="presentation" onMouseDown={e=>{if(!workflow.busy&&!selectedFromHistory&&e.target===e.currentTarget)setSelected(null)}}><section className="request-modal request-info-detail-modal" role="dialog" aria-modal="true" aria-labelledby="request-modal-title"><div className="request-modal-header"><div><div className="help-title-row"><h3 id="request-modal-title" aria-label={`${current.id}｜${current.title}`}><span className="request-info-id">{current.id}</span><span className="request-info-divider">｜</span><span className="request-info-name">{current.title}</span></h3><ExecutionKindBadge request={current}/></div></div><div className="request-modal-header-actions">{modalMode==="review"&&current.approval===0&&<button type="button" role="switch" aria-checked={aiReviewEnabled} aria-label="AI 審查" ref={aiReviewButton} className={`template-btn ai-review-button ai-review-switch ${aiReviewEnabled?"is-on":"secondary"}`} disabled={aiReviewing||workflow.locked} onClick={()=>{setAiReviewEnabled(value=>!value);setAiAcknowledged('');}}><AssistantIcon/><span>AI 審查</span><span className="ai-switch-track" aria-hidden="true"><span/></span><small>{aiReviewEnabled?"開啟":"關閉"}</small></button>}{selectedFromHistory?<button type="button" className="template-btn secondary" onClick={()=>{setSelected(null);setSelectedFromHistory(false);setAiReview(null);setShowHistory(true);}}><LmsHeaderActionLabel icon="back">回上一頁</LmsHeaderActionLabel></button>:null}</div><button type="button" className="request-modal-close request-review-close" aria-label="關閉視窗" disabled={workflow.busy} onClick={leaveRequestDetail}><RequestCloseIcon/></button></div><div className="request-modal-body"><ResourceOperationNotice operation={workflow} onSaved={()=>setSelected(null)}/>{notice && <div className="template-info" role="status">{notice}</div>}{modalMode==="review"&&aiReviewEnabled&&aiReview&&aiReview.id===current.id&&aiReview.fingerprint===aiFingerprint&&<section className="ai-review-results" aria-live="polite"><div className="ai-review-results-heading"><div><span className="ai-review-eyebrow">DQA SMART REVIEW · {aiReview.mode}</span><h4>AI 審查結果</h4><p>{aiReview.summary}</p></div><button type="button" className="ai-review-dismiss" onClick={()=>setAiReview(null)} aria-label="關閉 AI 審查結果">×</button></div><div className="ai-review-metrics"><span>{aiReview.real_ai?'來源項目':'檢查欄位'} <strong>{aiReview.checkedFields}</strong></span><span>待確認項目 <strong>{aiReview.findings.length}</strong></span><span>檢查時間 <strong>{aiReview.createdAt}</strong></span></div>{aiReview.findings.length===0?<div className="ai-review-empty"><strong>未發現明顯缺漏</strong><HelpTip>這只代表目前規則檢查未發現明顯問題，不代表試驗規格已獲正式認可。</HelpTip></div>:<div className="ai-review-finding-list">{aiReview.findings.map((finding,index)=><article className={`ai-review-finding ${finding.level}`} key={`${finding.title}-${index}`}><span className="ai-review-finding-icon">{finding.level==="error"?"!":"△"}</span><div><strong>{finding.title}</strong><p>{finding.detail}</p></div><span className="ai-review-level">{finding.level==="error"?"需補正":"待確認"}</span></article>)}</div>}{aiReview.findings.length>0&&<label className="ai-review-acknowledgement"><input type="checkbox" checked={aiAcknowledged===aiFingerprint} onChange={event=>setAiAcknowledged(event.target.checked?aiFingerprint:'')}/>我已逐項核對以上疑點，確認可繼續核准。</label>}<p className="ai-review-disclaimer">{aiReview.real_ai?'已由 AI 模型檢查本版委託、目前排程、樣品編號與檢核資料；疑點由審查人確認，簽名真偽仍須人工核對。':'目前為隔離示範環境的規則檢查，未呼叫 AI 模型。'}內容變更後須重新檢查，系統不會自動核准。</p></section>}<RequestInformation request={approvalSnapshot.electronic.find(row=>row.id===current.id)||current} account={currentUser}>{current.status === "待審查" && <section className="request-form-preview" inert={originalBusinessEnabled()&&workflow.locked||undefined}><h4>電子簽名與審核</h4>{originalBusinessEnabled()&&current.preapprovalWorkflow&&current.approval>0&&<PreapprovalSignedPlan request={approvalSnapshot.electronic.find(r=>r.id===current.id)||current} actorId={currentUser.id}/>}{originalBusinessEnabled()&&current.approval===0&&(current.preapprovalWorkflow?<PreapprovalReview key={current.documentVersionId} request={approvalSnapshot.electronic.find(r=>r.id===current.id)||current} actorId={currentUser.id} onState={setTemplateStageState} onDemoReady={registerFieldDemo} disabled={workflow.locked}/>:<TemplateStageForm key={(approvalSnapshot.electronic.find(r=>r.id===current.id)||current).documentVersionId} documentId={(approvalSnapshot.electronic.find(r=>r.id===current.id)||current).documentVersionId} stage="LMS_1" actorId={currentUser.id} onState={setTemplateStageState} onDemoReady={registerFieldDemo} disabled={workflow.locked}/>)}<ApprovalSignature key={`${current.id}-${current.approval}-${reviewInputVersion}`} accountId={currentUser?.id} mode={reviewMode} onModeChange={setReviewMode} value={reviewSignature} onChange={setReviewSignature} onError={setNotice} /><label className="comment-label">審查意見（退回時請填寫）<textarea className="template-input" value={comment} onChange={e=>setComment(e.target.value)} placeholder="例如：請補充測試條件、樣品數量或規格依據" rows={3}/></label><div className="template-form-actions"><button type="button" className="template-btn" disabled={workflow.locked||!canReview(currentUser,{...current, approvals:current.approvalRecords || []})} onClick={()=>decide(false)}>核准第 {current.approval+1} 階</button><button type="button" className="template-btn danger" disabled={workflow.locked||!canReview(currentUser,{...current, approvals:current.approvalRecords || []})} onClick={()=>decide(true)}>退回委託</button></div></section>}</RequestInformation><RequestInformationHistory request={approvalSnapshot.electronic.find(row=>row.id===current.id)||current} account={currentUser}/></div></section></div>}
 </div></section>;
}

function readSavedSchedules(fallback){
 try{const data=JSON.parse(appStorage().getItem(SCHEDULE_KEY)||'null');return Array.isArray(data)&&data.every(row=>row?.id&&row?.requestId)?data:fallback;}catch{return fallback;}
}
function SchedulePage({ currentUser, accounts = [], initialFilter = null, onScheduleCountsChange = () => {},subPage=null,onExit }){
 const planning=useResourceMutation({endpoint:"/planning",storagePrefix:"dqa-schedule-draft-pending-v1"});
 const stopping=useResourceMutation({endpoint:"/execution",storagePrefix:"dqa-schedule-stop-pending-v1"});
 const [scheduleFilter,setScheduleFilter]=useState(initialFilter || "未排程");
 const [scheduleSearch,setScheduleSearch]=useState("");
 const [batchSelected,setBatchSelected]=useState([]),[batchRows,setBatchRows]=useState([]),[batchOpen,setBatchOpen]=useState(false);
 const [notice,setNotice]=useState("");
 const [requestInfo, setRequestInfo] = useState(null);
 const openRequestInfo = row => {
   try {
     const stored = JSON.parse(appStorage().getItem('dqa-request-demo-v2') || '[]');
     setRequestInfo(resolveScheduleRequest(row, Array.isArray(stored) ? stored : []));
   } catch { setRequestInfo(resolveScheduleRequest(row)); }
 };
 const [scheduleMessage,setScheduleMessage]=useState('');
 const [e2Applied,setE2Applied]=useState(null);
 const [businessE2Candidates,setBusinessE2Candidates]=useState(null),[applyingAICandidate,setApplyingAICandidate]=useState(false);
 const e2Operation=useRef(null);
 const [equipmentCatalog,setEquipmentCatalog]=useState(()=>{try{return readScheduleEquipment();}catch{return [];}});
 const refreshEquipment=()=>{try{setEquipmentCatalog(readScheduleEquipment());setScheduleMessage('已重新讀取設備狀態。');}catch(error){setEquipmentCatalog([]);setScheduleMessage(error.message);}};
 useEffect(()=>{
   const refresh=()=>{try{setEquipmentCatalog(readScheduleEquipment());}catch(error){setEquipmentCatalog([]);setScheduleMessage(error.message);}};
   const storage=event=>{if(event.key===EQUIPMENT_KEY || event.key===null)refresh();};
   window.addEventListener('focus',refresh);window.addEventListener('storage',storage);window.addEventListener('dqa:equipment-updated',refresh);
   return()=>{window.removeEventListener('focus',refresh);window.removeEventListener('storage',storage);window.removeEventListener('dqa:equipment-updated',refresh);};
 },[]);
 const [showScheduleHistory,setShowScheduleHistory]=useState(subPage==='history');
 const [showGantt,setShowGantt]=useState(subPage==='chart');
 const [ganttTab,setGanttTab]=useState("equipment");
 const [ganttStartDate,setGanttStartDate]=useState(()=>getRequestDate());
 const [ganttDays,setGanttDays]=useState(14);
 const [historyScheduleFilter,setHistoryScheduleFilter]=useState("全部");
 const [editing,setEditing]=useState(null);
 const [showStopDialog,setShowStopDialog]=useState(false);
 const [stopError,setStopError]=useState('');
 async function rejectCancellation(){if(!editing?.pendingCancellation||!canStopBusinessSchedule(currentUser,editing))return;const ok=await stopping.submit(humanCommand('CANCEL_REJECT',editing.requestId,{source:editing.humanSource,comment:'一階主管駁回取消申請，請依原排程完成試驗前流程。'}),'取消申請已駁回。');if(ok){setEditing(null);setSchedulingForm(null);}}
 async function confirmStopSchedule(reason){
   if(!editing)return false;
   if(originalBusinessEnabled()){
    if(!canStopBusinessSchedule(currentUser,editing)||stopping.locked||pendingHumanOperation()){setStopError('目前無中止權限，或有待確認的操作。');return false;}
    const ok=await stopping.submit(humanCommand('STOP',editing.requestId,{source:editing.humanSource,comment:reason}),editing.requestId+' 已中止排程並取消委託。');
    if(ok){setShowStopDialog(false);setEditing(null);setSchedulingForm(null);}return ok;
   }
   try{
     const result=stopRequestSchedules({scheduleId:editing.id,requestId:editing.requestId,actor:currentUser?.name,actorId:currentUser?.id,reason});
     setScheduleRows(result.schedules);setEquipmentCatalog(result.equipment);
     for(const name of ['dqa:schedules-updated','dqa:equipment-updated','dqa:request-updated','dqa:review-updated'])window.dispatchEvent(new Event(name));
     setNotice(editing.requestId+' 已取消，相關排程已中止。');
     setShowStopDialog(false);setEditing(null);setSchedulingForm(null);
     return true;
   }catch(error){setStopError(error.message||'取消委託失敗，請確認瀏覽器空間後重試。');return false;}
 }

 const [scheduleRows,setScheduleRows]=useState(()=>readSavedSchedules(DEMO_SCHEDULES));
 const scheduleNow=useSyncExternalStore(subscribeScheduleClock,scheduleClockSnapshot,scheduleServerSnapshot);
 const displayScheduleRows=scheduleRows.map(row=>({...row,status:effectiveScheduleStatus(row,scheduleNow)})).sort(compareSchedulePriority);
 const activeScheduleRows=displayScheduleRows.filter(row=>!['已完成','已結案'].includes(row.status));
 const batchAllowed=originalBusinessEnabled()&&resourceCan('schedules.plan')&&!subPage,batchPending=originalBusinessEnabled()?pendingScheduleBatch():null;
 function selectBatch(rows,checked){try{setBatchSelected(changeBatchSelection(batchSelected,rows,checked));setNotice('');}catch(e){setNotice(e.message);}}
 const batchSelection=batchAllowed?{ids:new Set(batchSelected),locked:!!batchPending||planning.locked||stopping.locked,reason:batchRowReason,onRow:(row,checked)=>selectBatch([row],checked),onPage:selectBatch}:undefined;
 function openBatch(){if(!batchAllowed||planning.locked||stopping.locked)return;const selected=batchPending?displayScheduleRows.filter(r=>batchPending.ids.includes(r.requestDatabaseId)):displayScheduleRows.filter(r=>batchSelected.includes(r.id));if(!batchPending&&selected.length!==batchSelected.length){setNotice('選取的資料已變更，請清除選取後重新勾選。');return;}setBatchRows(structuredClone(selected));setBatchOpen(true);}
 function batchSaved(result){setScheduleRows(readSavedSchedules([]));const ids=new Set(result.results.map(r=>r.request_id));setBatchSelected(old=>old.filter(id=>!displayScheduleRows.some(r=>r.id===id&&ids.has(r.requestDatabaseId))));setNotice(`已儲存 ${result.results.length} 筆排程草稿${result.blocked_count?`，另有 ${result.blocked_count} 筆待處理`:''}。`);}

 useEffect(()=>{
   const refresh=()=>{try{const raw=appStorage().getItem(SCHEDULE_KEY);if(raw){const rows=JSON.parse(raw);if(Array.isArray(rows))setScheduleRows(old=>JSON.stringify(old)===raw?old:rows);}}catch{setScheduleMessage('無法讀取最新排程資料。');}};
   try{if(appStorage().getItem(SCHEDULE_KEY)===null)appStorage().setItem(SCHEDULE_KEY,JSON.stringify(scheduleRows));}catch{setScheduleMessage('排程初始化儲存失敗，請確認瀏覽器權限與空間。');}
   const storage=event=>{if(event.key===SCHEDULE_KEY||event.key===null)refresh();};
   window.addEventListener('dqa:schedules-updated',refresh);window.addEventListener('storage',storage);
   return()=>{window.removeEventListener('dqa:schedules-updated',refresh);window.removeEventListener('storage',storage);};
 // Initial seed and storage listeners are installed once for this mounted page.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);

 useEffect(() => {
  const counts = {
    unscheduled: displayScheduleRows.filter(row => row.status === "未排程").length,
    conflicts: displayScheduleRows.filter(row => row.status === "有衝突").length,
    scheduled: displayScheduleRows.filter(row => row.status === "已排程").length,
  };
  onScheduleCountsChange(counts);
 }, [displayScheduleRows, onScheduleCountsChange]);
 const [editForm,setEditForm]=useState(null);
 const editFormRef=useRef(null);
 const setSchedulingForm=value=>{editFormRef.current=value;setEditForm(value);};
 const formalBooked=originalBusinessEnabled()&&editing?.businessDatabase&&editing.status!=="未排程";
 const sharedPreview=useSharedSchedulePreview({editing:originalBusinessEnabled()&&!formalBooked?editing:null,form:editForm,references:editing?.planningReferences});
 const displayedScheduleForm=originalBusinessEnabled()&&!formalBooked&&editForm?{...editForm,end:sharedPreview.ready?sharedPreview.plan.end_date:''}:editForm;
 const historyScheduleRows=displayScheduleRows.map(r=>({
  ...r, id:r.id, productCode:r.productCode, sampleCode:r.sampleCode||`SMP-${String(r.requestId||r.id).replace(/[^A-Za-z0-9-]/g,"")}`, title:r.title, eq:r.eq, owner:r.owner,
  time:r.time, end:r.end, status:r.status
 }));
 function latestSchedules(){
   const raw=appStorage().getItem(SCHEDULE_KEY);
   const rows=raw?JSON.parse(raw):scheduleRows;
   if(!Array.isArray(rows))throw Error('排程資料無法讀取，請重新載入。');
   return rows;
 }
 function openEditor(row){
   if(originalBusinessEnabled()&&(!(resourceCan("schedules.plan")||resourceCan("schedules.book"))||planning.locked||stopping.locked)){setNotice("目前無排程草稿編輯權限，或仍有待確認的操作。");return;}
   if(row.preapprovalWorkflow&&row.status==='待二階簽核'){setNotice('一階已簽名，排程不可改寫；需由二階退回後重新安排。');return;}
   if(row.readOnly){setNotice('這筆是舊站匯入的唯讀排程；原狀態已保留，尚未啟用正式排程修改。');return;}
   setE2Applied(null);setBusinessE2Candidates(null);
   const latest=scheduleRows.find(item=>item.id===row.id)||row;
   if(["已完成","已結案"].includes(effectiveScheduleStatus(latest,Date.now()))){setNotice("試驗已結束，不可編輯排程。");return;}
   if(row.status==='取消'){setNotice('此委託已取消，無法重新安排排程。');return;}
   row=scheduleRows.find(item=>item.id===row.id)||row;
   let catalog=[];
   try{catalog=readScheduleEquipment();setEquipmentCatalog(catalog);}catch(error){setScheduleMessage(error.message);}
   const machine=catalog.find(item=>row.equipmentId?item.id===row.equipmentId:item.name===row.eq);
   const executor=accounts.find(item=>row.ownerId?item.id===row.ownerId:item.name===row.owner);
   setEditing(originalBusinessEnabled()?{...row,preapprovalPlanning:row.preapprovalWorkflow===true,planningReferences:scheduleDraftReferences(),humanSource:originalHumanSource(row.requestId)}:row);setStopError('');setScheduleMessage(row.staleSharedDraft?'委託版本已變更；請核對所有條件後重新儲存草稿。':catalog.length?'':'設備台帳無法讀取或尚無設備，請先確認設備管理。');
   const initial={compound:row.compound,equipmentId:machine?.id||'',eq:machine?.name||'',ownerId:executor?.id||'',owner:executor?.name||'',sampleCode:row.preapprovalWorkflow?'':row.sampleCode||('SMP-'+String(row.requestId||row.id).replace(/[^A-Za-z0-9-]/g,'')),time:dateOnly(row.time),end:dateOnly(row.end||row.time),note:row.remarks||'',conditions:row.conditions||{},equipmentIds:row.equipmentIds||[],equipmentCount:row.equipmentCount||1,sampleVolumeLitres:row.sampleVolumeLitres??currentTrialRequest(row.requestId)?.sampleVolumeLitres??(e2SampleEvidence(row.id)?.dimensions_mm?.reduce((a,b)=>a*b,1)/1000000||''),sampleSpaceUnits:row.sampleSpaceUnits??(originalBusinessEnabled()?'':currentTrialRequest(row.requestId)?.sampleSpaceUnits??1),preparationMinutes:row.preparationMinutes||0,cleanupMinutes:row.cleanupMinutes||0};
   try{setSchedulingForm(originalBusinessEnabled()?prepareSharedDraftForm({editing:row,form:initial,equipment:catalog}):prepareManualTrialForm({editing:row,form:initial}));}catch(error){setSchedulingForm(initial);setScheduleMessage(error.message);}
 }
 function currentTrialRequest(requestId=editing?.requestId){
   for(const key of ['dqa-lms-reviews-v1','dqa-request-demo-v2']){const raw=appStorage().getItem(key);if(raw!==null){let rows;try{rows=JSON.parse(raw);}catch{throw new Error('委託資料無法讀取，未以合成範例覆蓋。');}if(!Array.isArray(rows)||!rows.every(row=>row&&typeof row.id==='string'&&(key!=='dqa-lms-reviews-v1'||Array.isArray(row.history))))throw new Error('委託資料格式不完整，請先確認原始資料。');}}
   const list=mergeImportedRequests(readStoredRequests(ALL_DEMO_REQUESTS),readApprovedRequestsForLms());
   return list.find(row=>row.id===requestId)||null;
 }
 async function autoScheduleCurrent({signal,onStage=()=>{}}={}){
  if(originalBusinessEnabled()){
   if(!businessAIEnabled()){setScheduleMessage('目前版本尚未啟用正式帳號 AI 排程。');return;}
   if(!editing||!editForm||e2Operation.current)return;
   if(!Number.isSafeInteger(Number(editForm.sampleSpaceUnits))||Number(editForm.sampleSpaceUnits)<1||Number(editForm.sampleSpaceUnits)>100000){setScheduleMessage('請先填寫每件樣品使用空間 U（1～100000 的整數）。');return;}
   const operation=crypto.randomUUID();e2Operation.current=operation;const before=canonicalE2(editForm);setScheduleMessage('正在核對資料庫來源與可用候選方案…');
   try{const preferences=requireE2Enabled().settings;onStage(0);const tomorrow=new Date(Date.now()+8*3600000+86400000).toISOString().slice(0,10),start=editForm.time&&editForm.time>=tomorrow?editForm.time:tomorrow,latest=new Date(Date.parse(start+'T00:00:00Z')+(preferences.searchDays-1)*86400000).toISOString().slice(0,10);onStage(1);
    const data=await askBusinessAI('E2',{request_id:editing.requestDatabaseId,expected_revision:editing.requestRevision,options:{earliest:start,latest,equipment_count:Number(editForm.equipmentCount||1),sample_space_units:Number(editForm.sampleSpaceUnits),sample_code:editForm.sampleCode||'',preparation_minutes:Number(editForm.preparationMinutes||0),cleanup_minutes:Number(editForm.cleanupMinutes||0)},language:readUiPreferences().language},{signal,operationId:operation});
    if(signal?.aborted||canonicalE2(editFormRef.current)!==before)throw Error('編輯內容已變更，未帶入舊的排程建議。');onStage(2);
    if(!data.candidates?.some(c=>c.id===data.selected_candidate_id))throw Error('未取得通過驗證的候選方案。');
    setBusinessE2Candidates({data,formStamp:before});setScheduleMessage(data.result.summary+' 請選擇候選方案帶入表單。Trace '+data.trace_id);return {status:'candidates'};
   }catch(error){setScheduleMessage(error.message);}finally{e2Operation.current=null;}return;
  }
  if(!editing||!editForm)return;
  if(e2Operation.current){setScheduleMessage('上一筆請求仍在處理，請稍候。');return;}
  const operation=crypto.randomUUID();e2Operation.current=operation;setE2Applied(null);setScheduleMessage('正在讀取試驗與可用資源…');
  const guided=globalThis.__DQA_GUIDED_CASE_ID__===editing.requestId&&window.parent!==window;
  const activityTicket=guided?null:beginE2Activity(currentUser?.id);
  try{
   const originalForm=structuredClone(editForm);
   if(guided){
    onStage(0);const {recommendSchedule}=await import('./scheduleEquipment.mjs');
    if(signal?.aborted)return;
    const equipment=readScheduleEquipment(),rows=latestSchedules();onStage(1);
    const suggestion=recommendSchedule({editing,form:originalForm,equipment,accounts,rows,today:getRequestDate()});
    const draft={...originalForm,...suggestion};onStage(2);
    validateSchedule({editing,form:draft,equipment,accounts,rows,today:getRequestDate()});
    if(signal?.aborted)return;
    setSchedulingForm(draft);setScheduleMessage('導覽規則示範：未呼叫模型。排程建議已帶入表單，確認後按「儲存排程」。');
    return {status:'applied'};
   }
   const preferences=requireE2Enabled();
   const resolved=prepareScheduleTrialForm({editing,form:originalForm,request:currentTrialRequest()});
   const equipment=readScheduleEquipment(),roster=JSON.parse(appStorage().getItem('dqa-shared-demo-accounts-v1')||'null')||accounts;
   const sourceForm=applyE2Settings({editing,form:resolved.form,settings:preferences.settings}),coverageIssues=[],context=makeE2Context({editing,form:sourceForm,equipment,accounts:roster,rows:latestSchedules(),onCoverageIssue:issue=>coverageIssues.push(issue)});
   setSchedulingForm(sourceForm);
   const data=await askE2Scheduling(context,{signal,onStage,idempotencyKey:operation,activityTicket});
   if(signal?.aborted||e2Operation.current!==operation)return;
   if(data.assessment.status!=='PROPOSAL_AVAILABLE'){
    const details=coverageIssues.length?coverageIssues.map(describeE2CoverageIssue):data.assessment.reasons.map(describeE2Reason);
    setScheduleMessage('目前無法提出可查核的排程建議。'+details.filter(text=>!/^[A-Z0-9_]+$/.test(text)).join(' '));return;
   }
   if(data.execution_mode==='RULE_BASED_ONLY'){setScheduleMessage(e2ProviderUnavailableMessage(data.provider_status));return;}
   const candidate=data.assessment.candidates.find(item=>item.id===data.selected_candidate_id);
   if(!candidate){setScheduleMessage('模型未選出可用方案，尚未變更排程。');return;}
   if(canonicalE2(editFormRef.current)!==canonicalE2(sourceForm))throw Object.assign(Error('編輯內容已變更，請重新分析。'),{code:'STALE_INPUT'});
   const fresh=prepareScheduleTrialForm({editing,form:originalForm,request:currentTrialRequest()});
   if(fresh.signature!==resolved.signature)throw new Error('試驗資料已更新，請重新分析。');
   const liveAccounts=JSON.parse(appStorage().getItem('dqa-shared-demo-accounts-v1')||'null')||accounts;
   const approved=makeE2Draft({editing,form:sourceForm,equipment:readScheduleEquipment(),accounts:liveAccounts,rows:latestSchedules(),context,candidate});
   draftE2Activity(activityTicket,'APPLIED');
   setSchedulingForm(approved.form);setE2Applied({...approved,activityTicket,trace:data.trace_id,mode:data.execution_mode,trialSourceForm:originalForm,trialInputSignature:resolved.signature,trialInputProvenance:resolved.provenance});
   setScheduleMessage((data.execution_mode==='MOCK'?'模擬測試：未呼叫真實模型。':'')+'依'+resolved.summary+'完成建議並帶入表單，尚未儲存排程。'+resolved.notes.join(' '));
   return {status:'applied'};
  }catch(error){
   finishE2Activity(activityTicket,{status:signal?.aborted?'CANCELLED':'ERROR',httpStatus:error.httpStatus??error.aiHttpStatus,traceId:error.trace,errorCode:signal?.aborted?'REQUEST_CANCELLED':error.code||error.aiErrorCode||(/E2_DATA_BLOCKED/.test(error.message)?'SYNTHETIC_DATA_BLOCKED':'TRIAL_DATA_INCOMPLETE')});
   draftE2Activity(activityTicket,'REJECTED');
   if(e2Operation.current===operation)setScheduleMessage(signal?.aborted?'已取消等待；不會自動重送。':schedulingErrorMessage(error));
  }
  finally{if(e2Operation.current===operation)e2Operation.current=null;}
 }
 async function applyBusinessCandidate(id){
  if(applyingAICandidate||!businessE2Candidates)return;setApplyingAICandidate(true);
  try{if(canonicalE2(editFormRef.current)!==businessE2Candidates.formStamp)throw Error('表單已修改，請重新分析候選方案。');const c=businessE2Candidates.data.candidates.find(x=>x.id===id);if(!c)throw Error('候選方案不存在。');await businessClient.request('/ai/validate-schedule',{method:'POST',body:{command:c.command}});
   const refs=editing.planningReferences,ids=c.command.data.equipment_ids.map(id=>refs.equipment.find(m=>m.id===id)?.legacy_id);if(ids.some(x=>!x))throw Error('設備來源已更新，請重新開啟。');
   const next={...editForm,equipmentId:ids[0],equipmentIds:ids,equipmentCount:ids.length,ownerId:c.command.data.executor_id,sampleSpaceUnits:c.plan.sample_space_units,time:c.plan.start_date,end:c.plan.end_date,sampleCode:c.plan.sample_code,preparationMinutes:c.plan.preparation_minutes,cleanupMinutes:c.plan.cleanup_minutes};setSchedulingForm(next);setBusinessE2Candidates({...businessE2Candidates,formStamp:canonicalE2(next)});setScheduleMessage('已帶入候選方案 '+id+'。請確認後儲存，尚未保留設備。');
  }catch(error){setScheduleMessage(originalBusinessError(error));}finally{setApplyingAICandidate(false);}
 }
 async function saveSchedule(){
   if(!editing||!editForm)return;
   if(originalBusinessEnabled()){try{if(!sharedPreview.ready)throw Error(sharedPreview.error||'請補齊排程資料，等待後端確認完成日期後再儲存。');if(await planning.submit(sharedPreview.command,"排程草稿已保存至資料庫；尚未保留設備或啟動試驗。")){setScheduleRows(readSavedSchedules([]));setEditing(null);setSchedulingForm(null);}}catch(error){setScheduleMessage(originalBusinessError(error));}return;}
   try{
     const equipment=readScheduleEquipment();setEquipmentCatalog(equipment);
     const rows=latestSchedules(),current=rows.find(row=>row.id===editing.id);
     if(current&&['已完成','已結案'].includes(effectiveScheduleStatus(current,Date.now())))throw Error('試驗已結束，不可儲存排程。');
     if(!current||JSON.stringify(current)!==JSON.stringify(editing))throw Error('此案件排程已更新，請重新開啟編輯。');
     const liveAccounts=JSON.parse(appStorage().getItem('dqa-shared-demo-accounts-v1')||'null')||accounts;
     if(isActiveTrial({...current,status:effectiveScheduleStatus(current,Date.now())})&&!canControlTrial(liveAccounts.find(a=>a.id===currentUser?.id)))throw Error('僅 lv1 一階主管可儲存進行中試驗的排程。');
     if(e2Applied&&prepareScheduleTrialForm({editing,form:e2Applied.trialSourceForm,request:currentTrialRequest()}).signature!==e2Applied.trialInputSignature)throw new Error('試驗資料已更新，請重新分析。');
     const proposal=e2Applied?validateE2Applied({editing,form:editForm,equipment,accounts:liveAccounts,rows,approved:e2Applied}):validateSchedule({editing,form:editForm,equipment,accounts:liveAccounts,rows,today:getRequestDate()});
     if(e2Applied)proposal.e2Review={trace:e2Applied.trace,mode:e2Applied.mode,candidateId:e2Applied.candidate.id,source:'SYNTHETIC_DIMENSION_DOCUMENTS',confirmation:'USER_SAVED_FORM',trialInputProvenance:e2Applied.trialInputProvenance};
     const updated=rows.map(row=>row.id===editing.id?proposal:row);
     try{appStorage().setItem(SCHEDULE_KEY,JSON.stringify(updated));}catch{throw Error('排程儲存失敗，請確認瀏覽器空間與權限後重試。');}
     if(e2Applied)draftE2Activity(e2Applied.activityTicket,'SAVED');
     setScheduleRows(updated);window.dispatchEvent(new Event('dqa:schedules-updated'));setNotice(editing.requestId+' 的排程已儲存在本機，列表與甘特圖已同步。');
     setEditing(null);setSchedulingForm(null);
   }catch(error){setScheduleMessage(schedulingErrorMessage(error));}
 }


 const unscheduled=displayScheduleRows.filter(r=>r.status==="未排程").length;
 const testing=displayScheduleRows.filter(row=>row.status==="試驗中").length;
 const conflicts=displayScheduleRows.filter(r=>r.status==="有衝突").length;
 const scheduled=displayScheduleRows.filter(r=>r.status==="已排程").length;
 const activityPreferences=useManagementPreferences();
 const activity=equipmentActivity(displayScheduleRows,equipmentCatalog,activityPreferences,scheduleNow);

 return <section className="panel generic-page"><div className="template-page"><div className="template-heading schedule-page-heading"><div><div className="help-title-row"><h2><LmsSidebarIcon name="schedule"/>試驗排程管理</h2><HelpTip>按「編輯排程」安排設備或由主管中止；到達排定結束時間後，由執行人確認完成。</HelpTip></div></div><div className="schedule-heading-actions">{originalBusinessEnabled()&&!subPage&&<button type="button" className="management-primary schedule-batch-button" disabled={!batchAllowed||planning.locked||stopping.locked||!batchSelected.length&&!batchPending} title={!batchAllowed?'目前帳號沒有批次排程權限':!batchSelected.length&&!batchPending?'先勾選列表中的待排程案件':''} onClick={openBatch}><AssistantIcon/>{batchPending?'繼續批次排程':'自動化排程'}{!batchPending&&batchSelected.length>0&&<span>（{batchSelected.length}）</span>}</button>}<a className="template-btn schedule-chart-button" href="/lms/schedule/chart" target="_blank" rel="opener"><LmsHeaderActionLabel icon="chart"><svg className="schedule-chart-button-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 4.5v15h16"/><path d="M7 15h3v2H7zM11 10h3v7h-3zM15 6h3v11h-3z"/><path d="M7 15v2M11 10v7M15 6v11"/></svg><span>排程管理圖表</span></LmsHeaderActionLabel></a><a className="template-btn secondary schedule-history-button" href="/lms/schedule/history" target="_blank" rel="opener"><LmsHeaderActionLabel icon="history">歷史排程</LmsHeaderActionLabel></a></div></div><div className="schedule-kpis schedule-kpis-timed summary-tiles"><button type="button" className={`template-kpi schedule-kpi-button summary-tile ${scheduleFilter==="未排程"?"selected":""}`} onClick={()=>setScheduleFilter(scheduleFilter==="未排程"?"全部":"未排程")} aria-pressed={scheduleFilter==="未排程"}><ScheduleSummaryIcon kind="pending"/><span>待排程</span><strong>{unscheduled}</strong></button><button type="button" className={`template-kpi schedule-kpi-button summary-tile ${scheduleFilter==="有衝突"?"selected":""}`} onClick={()=>setScheduleFilter(scheduleFilter==="有衝突"?"全部":"有衝突")} aria-pressed={scheduleFilter==="有衝突"}><ScheduleSummaryIcon kind="conflict"/><span>排程衝突</span><strong>{conflicts}</strong></button><button type="button" className={`template-kpi schedule-kpi-button summary-tile ${scheduleFilter==="已排程"?"selected":""}`} onClick={()=>setScheduleFilter(scheduleFilter==="已排程"?"全部":"已排程")} aria-pressed={scheduleFilter==="已排程"}><ScheduleSummaryIcon kind="scheduled"/><span>已排程</span><strong>{scheduled}</strong></button><button type="button" className={`template-kpi schedule-kpi-button summary-tile ${scheduleFilter==="試驗中"?"selected":""}`} onClick={()=>setScheduleFilter(scheduleFilter==="試驗中"?"全部":"試驗中")} aria-pressed={scheduleFilter==="試驗中"}><ScheduleSummaryIcon kind="running"/><span>試驗中</span><strong>{testing}</strong></button><div className="template-kpi equipment-activity-kpi" tabIndex={0} aria-describedby="schedule-activity-period" title={`台灣時間 ${activity.from} 至 ${activity.to}；依排程時數估算，重疊時段去除重複。`}><ScheduleSummaryIcon kind="activity"/><span>設備稼動率</span><strong>{activity.rate}%</strong><small className="schedule-activity-period" id="schedule-activity-period">統計 {activity.days} 天 · {activity.from} — {activity.to}</small></div></div>{notice&&<div className="template-notice">{notice}<button className="notice-close" onClick={()=>setNotice("")}>×</button></div>}<BusinessHumanPending/><ResourceOperationNotice operation={planning}/>{!showStopDialog&&<ResourceOperationNotice operation={stopping} onSaved={()=>{setEditing(null);setSchedulingForm(null);}}/>}{batchAllowed&&<div className="schedule-batch-selection-bar"><div><strong>已選取 {batchSelected.length} 筆</strong><span className="schedule-batch-selection-note">每批最多 {BATCH_SCHEDULE_LIMIT} 筆，跨頁保留選取</span>{batchPending&&<span>有一批安排待確認，請先開啟批次視窗。</span>}</div><button type="button" className="template-btn secondary" disabled={!batchSelected.length||!!batchPending} onClick={()=>setBatchSelected([])}>取消選取</button></div>}{batchOpen&&<BatchScheduleDialog rows={batchRows} onClose={()=>{setBatchOpen(false);setBatchRows([]);}} onSaved={batchSaved}/>}<ScheduleViews selection={batchSelection} canEdit={!originalBusinessEnabled()||resourceCan("schedules.plan")||resourceCan("schedules.book")} rows={activeScheduleRows} accounts={accounts} equipment={equipmentCatalog} now={scheduleNow} status={scheduleFilter} search={scheduleSearch} onSearch={setScheduleSearch} onClear={()=>{setScheduleSearch('');setScheduleFilter('全部');}} onRequest={openRequestInfo} onEdit={openEditor} /><div className="template-info">{originalBusinessEnabled()?"新流程先在一階確認排程，再編定樣品編號並核對簽名；二階簽核後交執行者做試驗前準備確認。":"點選任一筆「編輯排程」，即可查看對應的試驗委託單內容，並填寫樣品編號、選擇設備、開始日期、預計完成日期及負責工程師。目前為前端 Demo；設備稼動率依區間內試驗排程時數／設備日曆總時數估算，並非實測開機時數；規則僅供流程驗證，尚未接正式資料庫。"}</div></div>
 {showGantt&&<div className="workspace-subpage"><section className="workspace-subpage-panel gantt-modal" role="region" aria-labelledby="schedule-gantt-title"><header className="request-modal-header"><div><div className="help-title-row"><h3 id="schedule-gantt-title"><LmsSidebarIcon name="schedule"/>排程管理圖表</h3><HelpTip>分頁檢視設備或人力排程；可瀏覽過去與未來日期</HelpTip></div></div><button type="button" className="request-modal-close" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",textAlign:"center",lineHeight:1,padding:0}} aria-label="關閉排程管理圖表" onClick={()=>subPage?onExit():setShowGantt(false)}><RequestCloseIcon/></button></header><div className="request-modal-body"><div className="gantt-tabs workspace-primary-tabs" role="tablist" aria-label="甘特圖類型"><button type="button" role="tab" aria-selected={ganttTab==="equipment"} className={ganttTab==="equipment"?"active":""} onClick={()=>setGanttTab("equipment")}>設備排程甘特圖</button><button type="button" role="tab" aria-selected={ganttTab==="people"} className={ganttTab==="people"?"active":""} onClick={()=>setGanttTab("people")}>人力排程甘特圖</button></div><div className="gantt-controls"><button type="button" className="template-btn secondary" onClick={()=>{setGanttStartDate(shiftGanttDate(ganttStartDate,-ganttDays))}}>← 前一段</button><label>起始日期 <input type="date" value={ganttStartDate} onChange={e=>e.target.value&&setGanttStartDate(e.target.value)}/></label><label>顯示天數 <select value={ganttDays} onChange={e=>setGanttDays(Number(e.target.value))}><option value={7}>7 天</option><option value={14}>14 天</option><option value={30}>30 天</option><option value={60}>60 天</option><option value={90}>90 天</option></select></label><button type="button" className="template-btn secondary" onClick={()=>{setGanttStartDate(shiftGanttDate(ganttStartDate,ganttDays))}}>下一段 →</button><button type="button" className="template-btn secondary" onClick={()=>setGanttStartDate(getRequestDate())}>回到今天</button></div><div className="gantt-summary"><span><i className={`gantt-legend ${ganttTab}`}/>{ganttTab==="equipment"?"設備占用時段":"工程師工作時段"}</span><span><i className="gantt-legend conflict"/>衝突／待確認</span><small>{ganttStartDate} 至 {shiftGanttDate(ganttStartDate,ganttDays-1)}（Demo）</small></div><ScheduleGanttBoard rows={displayScheduleRows} equipment={equipmentCatalog} accounts={accounts} kind={ganttTab} date={ganttStartDate} days={ganttDays} now={scheduleNow} onEdit={row=>{if(!subPage)setShowGantt(false);openEditor(row);}}/><div className="gantt-footnote"><strong>排程判讀提醒</strong><HelpTip>可透過起始日期與日期跨度瀏覽任意過去或未來區間；左右切換不受目前 Demo 日期限制。設備與人力共用已儲存排程，包含已完成紀錄；未排程、取消與待核准項目不繪製。暫停順延與台灣日期依排程時間同步。甘特圖依現有排程資料繪製，點擊任務可開啟既有排程編輯。尚未接上正式資料庫的排程衝突計算與最佳化引擎。</HelpTip></div></div></section></div>}
 {showScheduleHistory&&<div className="workspace-subpage"><section className="workspace-subpage-panel history-modal schedule-history-modal" role="region" aria-labelledby="schedule-history-title"><div className="request-modal-header"><div><div className="help-title-row"><h3 id="schedule-history-title"><LmsSidebarIcon name="schedule"/>歷史排程</h3><HelpTip>依排程管理狀態查詢排程紀錄；此處僅供檢視。</HelpTip></div></div><button className="request-modal-close" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",textAlign:"center",lineHeight:1,padding:0}} aria-label="關閉歷史排程" onClick={()=>subPage?onExit():setShowScheduleHistory(false)}><RequestCloseIcon/></button></div><div className="request-modal-body"><div className="workspace-tab-toolbar workspace-history-toolbar"><span className="workspace-history-label">排程紀錄</span><CatalogSearchToolbar kind="歷史排程" placeholder="搜尋委託編號、產品代碼、試驗項目或設備…" value={scheduleSearch} onChange={setScheduleSearch} onClear={()=>{setScheduleSearch('');setHistoryScheduleFilter('全部');}} className="history-toolbar"><select aria-label="歷史排程狀態" className="template-select" value={historyScheduleFilter} onChange={e=>setHistoryScheduleFilter(e.target.value)}>{[{value:"全部",label:"全部"},{value:"已排程",label:"已排程"},{value:"試驗中",label:"試驗中"},{value:"已完成",label:"已完成"},{value:"取消",label:"已取消"},{value:"未排程",label:"待排程"},{value:"有衝突",label:"排程衝突"}].map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select></CatalogSearchToolbar></div><div className="template-table-wrap history-table-wrap"><PaginatedTable resetKey={`${scheduleSearch}:${historyScheduleFilter}`} className="template-table"><thead><tr>{["委託編號","產品代碼","樣品編號","試驗項目","設備","執行人","試驗日程","狀態"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{historyScheduleRows.filter(r=>(historyScheduleFilter==="全部"||r.status===historyScheduleFilter)&&[r.requestId,r.id,r.productCode,r.title,r.eq,r.owner,r.status].some(value=>String(value||"").toLowerCase().includes(scheduleSearch.trim().toLowerCase()))).map(r=><tr key={r.id}><td><button type="button" className="request-id-link" onClick={() => openRequestInfo(r)}>{r.requestId || "未關聯委託"}</button></td><td>{r.productCode||"—"}</td><td>{r.sampleCode||"—"}</td><td><BusinessText kind="request" row={r} field="title"/></td><td>{r.eq}</td><td>{r.owner}</td><td><ScheduleTimeline row={r}/></td><td><span className={`template-status status-${r.status}`}>{r.status==="未排程"?"待排程":r.status==="有衝突"?"排程衝突":r.status}</span></td></tr>)}</tbody></PaginatedTable>{!historyScheduleRows.filter(r=>(historyScheduleFilter==="全部"||r.status===historyScheduleFilter)&&[r.requestId,r.id,r.productCode,r.title,r.eq,r.owner,r.status].some(value=>String(value||"").toLowerCase().includes(scheduleSearch.trim().toLowerCase()))).length&&<div className="template-empty">此分類目前沒有歷史排程</div>}</div></div></section></div>}
 {editing&&editForm&&<div className="request-modal-backdrop schedule-modal-backdrop" onMouseDown={e=>{if(!planning.busy&&!stopping.busy&&e.target===e.currentTarget){setEditing(null);setSchedulingForm(null);}}}><section className="request-modal schedule-edit-modal schedule-editor-surface" role="dialog" aria-modal="true" aria-labelledby="schedule-edit-title"><header className="request-modal-header"><div><h3 id="schedule-edit-title">編輯試驗排程｜<RequestIdentifier>{editing.requestId}</RequestIdentifier></h3><ScheduleEditStatus row={editing} now={scheduleNow}/></div><button className="request-modal-close" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",textAlign:"center",lineHeight:1,padding:0}} aria-label="關閉" disabled={planning.busy||stopping.busy} onClick={()=>{setEditing(null);setSchedulingForm(null);}}><RequestCloseIcon/></button></header><div className="request-modal-body schedule-edit-body"><BusinessHumanPending/>{editing.pendingCancellation&&<section className="template-info" aria-label="取消申請"><strong>執行者申請取消</strong><p>{editing.pendingCancellation.reason}</p>{canStopBusinessSchedule(currentUser,editing)&&<div className="admin-actions"><button type="button" className="template-btn danger" disabled={stopping.locked} onClick={()=>{setStopError('');setShowStopDialog(true);}}>核准取消申請</button><button type="button" className="template-btn secondary" disabled={stopping.locked} onClick={rejectCancellation}>駁回取消申請</button></div>}<ResourceOperationNotice operation={stopping} onSaved={()=>{setEditing(null);setSchedulingForm(null);}}/></section>}<ResourceOperationNotice operation={planning} onSaved={()=>{setEditing(null);setSchedulingForm(null);}}/>{formalBooked&&<div className="template-info" role="status">已正式排程；目前設備、人員與時段供查閱。需中止試驗時，請使用下方「中止排程」。</div>}{originalBusinessEnabled()&&!formalBooked&&<div className="template-info" role="status">共用排程草稿：已簽核數量不變，樣品空間 U 由一階主管在此填寫。儲存會核對目前正式占用，但不保留設備；正式排程啟用前仍須重新檢查。{editing.hasSharedDraft?` 已保存草稿第 ${editing.draftRevision} 版。`:null}</div>}<ScheduleRequestDetails editing={editing}/><div inert={planning.locked||stopping.locked||undefined}><fieldset disabled={formalBooked||stopping.locked} style={{border:0,padding:0,margin:0,minWidth:0}}><ScheduleArrangement editing={editing} form={displayedScheduleForm} planningPreview={sharedPreview} onChange={value=>{setSchedulingForm(value);setE2Applied(null);setBusinessE2Candidates(null);}} modelCandidates={businessE2Candidates?.data} onApplyCandidate={applyBusinessCandidate} applyingCandidate={applyingAICandidate} equipment={equipmentCatalog} accounts={accounts} onRecommend={autoScheduleCurrent} onAutomationSaved={()=>{setScheduleRows(readSavedSchedules([]));setEditing(null);setSchedulingForm(null);setNotice("自動化排程草稿已儲存，請繼續樣品編號與簽核。");}} message={scheduleMessage} onRefresh={refreshEquipment} /></fieldset></div></div><div className="template-form-actions schedule-edit-actions">{<button type="button" className="template-btn secondary" disabled={originalBusinessEnabled()||!trialPauseAvailability(currentUser,editing,scheduleNow).enabled} onClick={()=>{const paused=!editing.pauseStartedAt;if(!window.confirm(paused?'確定暫停試驗？設備將暫停占用，預估結束時間隨暫停時間往後順延。':'確定恢復試驗？暫停期間會計入預估結束時間。'))return;try{setTrialPaused({scheduleId:editing.id,actorId:currentUser?.id,paused});for(const name of ['dqa:schedules-updated','dqa:equipment-updated','dqa:review-updated'])window.dispatchEvent(new Event(name));setEditing(null);setSchedulingForm(null);setNotice(paused?'試驗與設備已暫停。':'試驗與設備已恢復，預估結束時間已順延。');}catch(error){setScheduleMessage(error.message);}}}>{editing.pauseStartedAt?'恢復試驗':'暫停試驗'}</button>}<button type="button" className="template-btn danger" disabled={originalBusinessEnabled()?(!canStopBusinessSchedule(currentUser,editing)||stopping.locked||!!pendingHumanOperation()):isActiveTrial({...editing,status:effectiveScheduleStatus(editing,scheduleNow)})&&!canControlTrial(currentUser)} onClick={()=>{stopping.resetMessages();setStopError('');setShowStopDialog(true);}}>中止排程</button><BusinessBookButton editing={editing} form={displayedScheduleForm} disabled={stopping.locked||formalBooked||originalBusinessEnabled()&&!sharedPreview.ready} onSaved={()=>{setEditing(null);setSchedulingForm(null);setNotice(isVirtualRequest(editing)?"虛擬排程已保存，等待執行人確認接收；不保留實體資源。":"正式預約已保存，等待指派執行人確認接收。");}}/><button className="template-btn schedule-save-button" disabled={formalBooked||stopping.locked||planning.locked||originalBusinessEnabled()&&!sharedPreview.ready||isActiveTrial({...editing,status:effectiveScheduleStatus(editing,scheduleNow)})&&!canControlTrial(currentUser)} onClick={saveSchedule}>{originalBusinessEnabled()?"儲存排程草稿":"儲存排程"}</button></div></section></div>}
 {showStopDialog && editing && <StopScheduleDialog requestId={editing.requestId} onClose={()=>setShowStopDialog(false)} onConfirm={confirmStopSchedule} error={stopError} operation={originalBusinessEnabled()?stopping:null} onSaved={()=>{setShowStopDialog(false);setEditing(null);setSchedulingForm(null);}} />}
 {requestInfo && <RequestInfoModal account={currentUser} request={requestInfo} onClose={() => setRequestInfo(null)} />}</section>;
}

function DashboardPage({
  path,appNavigate,

  dark,

  onToggle,

  onLogout,
  onHome,

  accounts,

  setAccounts,

  currentUser,

}) {

  const lifecycleError=useScheduleLifecycle();
  const requestedPage=path.split('/')[2]||'dashboard';
  const routePage=requestedPage==='accounts'?'settings':requestedPage;
  const settingsModule=requestedPage==='accounts'?'accounts':routePage==='settings'?(path.split('/')[3]||null):null;
  const settingsEngine=settingsModule==='ai'?(path.split('/').slice(4).join('/')||null):null;
  const enginePage=AI_ENGINE_PAGES.find(e=>e.code===settingsEngine);
  useEffect(()=>{if(settingsEngine)document.querySelector('.lms-breadcrumbs [aria-current=page]')?.scrollIntoView({block:'nearest',inline:'end'});},[settingsEngine]);
  const subPage=path.endsWith('/history')?'history':path.endsWith('/chart')?'chart':null;
  const subLabel=subPage==='chart'?'排程管理圖表':routePage==='requests'?'歷史委託':'歷史排程';
  const [active, setActive] = useState(routePage);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const sidebarMobile=useSidebarMobile(900);
  const [notificationFilter, setNotificationFilter] = useState(()=>new URLSearchParams(window.location.search).get('filter'));

  // 全 Dashboard 共用 AI 排程助理，切換側邊頁面時仍保持可用。
  function navigate(id, filter = null) {
    if(id==='accounts'||(id==='settings'&&!canAccessLmsPage(currentUser,'settings')&&canManageAccounts(currentUser))){if(!canManageAccounts(currentUser))return;setActive('settings');setNotificationFilter(null);setSidebarOpen(false);appNavigate('/lms/settings/accounts');return;}
    if(!canAccessLmsPage(currentUser,id))return;
    if(id==='settings'&&filter==='activity'){setActive('settings');setNotificationFilter(null);setSidebarOpen(false);appNavigate('/lms/settings/parameters?section=activity');return;}
    setActive(id);
    setNotificationFilter(filter);
    setSidebarOpen(false);
    appNavigate(`/lms/${id}${filter?'?filter='+encodeURIComponent(filter):''}`);
  }

  const {snapshot: liveSnapshot, metrics: liveMetrics}=useLabView();
  const updatePendingReviewNotificationCount=useCallback(()=>{},[]);
  const updateScheduleNotificationCounts=useCallback(()=>{},[]);
  const reportNotifications=useReportSnapshot();
  const baseNotificationCounts=labNotificationCounts(liveSnapshot.requests,liveMetrics.counts);
  const notificationCounts={...baseNotificationCounts,pendingReview:baseNotificationCounts.pendingReview+liveSnapshot.labOperations.filter(row=>row.status==='待審核').length+liveSnapshot.borrows.filter(row=>['待確認','待核准'].includes(row.status)).length+reportNotifications.filter(row=>['level2','level3'].includes(row.stage)).length};
  if(path.startsWith('/lms/settings/documents/mapping/')&&originalBusinessEnabled())return <div className={`lms-enterprise document-mapping-route ${dark?'theme-dark':'theme-light'}`}>{canViewAdmin(currentUser,'documents')?<DocumentMappingPage path={path} actorId={currentUser.id} onBack={()=>appNavigate('/lms/settings/documents')}/>:<main><p role="alert">此角色無權設定文件對應。</p><button type="button" onClick={()=>appNavigate('/lms/settings/documents')}>返回文件設定</button></main>}</div>;


  return (

    <div className={`dashboard-shell lms-enterprise ${dark ? "theme-dark" : "theme-light"} ${sidebarCollapsed ? "sidebar-collapsed" : ""} ${active === "schedule" ? "is-schedule-page" : ""} ${subPage?"lms-child-page":""}`}>

      <Sidebar

        currentUser={currentUser}
        active={active}

        onNavigate={navigate}

        onHome={onHome}

        open={sidebarOpen}

      />



      <main className="dashboard-main">

        <DashboardTopbar

          dark={dark}

          onToggle={onToggle}

          sidebarExpanded={sidebarMobile?sidebarOpen:!sidebarCollapsed}
          onMenu={() => { if (sidebarMobile) setSidebarOpen(value=>!value); else setSidebarCollapsed(value => !value); }}

          onLogout={onLogout}
          onNavigate={navigate}
          currentUser={currentUser}
          notificationCounts={notificationCounts}
        ><nav className="lms-breadcrumbs" aria-label="麵包屑"><button type="button" onClick={onHome}>首頁</button><span aria-hidden="true">›</span><button type="button" onClick={()=>navigate('dashboard')}>實驗室管理系統</button><span aria-hidden="true">›</span>{settingsModule?<><button type="button" onClick={()=>navigate('settings')}>系統管理</button><span aria-hidden="true">›</span>{settingsEngine?<><button type="button" onClick={()=>appNavigate('/lms/settings/ai')}>AI 引擎管理</button><span aria-hidden="true">›</span><strong aria-current="page">{enginePage?`${enginePage.code} ${enginePage.name}`:'找不到 AI 引擎頁面'}</strong></>:<strong aria-current="page">{ADMIN_MODULES.find(m=>m.id===(settingsModule==='data-maintenance'?'backup':settingsModule))?.title||'找不到模組'}</strong>}</>:subPage?<><button type="button" onClick={()=>navigate(active)}>{NAV_ITEMS.find(item=>item.id===active)?.label}</button><span aria-hidden="true">›</span><strong aria-current="page">{subLabel}</strong></>:<strong aria-current="page">{NAV_ITEMS.find(item=>item.id===active)?.label||'儀表板'}</strong>}</nav></DashboardTopbar>



        <div className="dashboard-content">{active==='dashboard'&&<div className="lms-dashboard-heading"><h1><LmsSidebarIcon name="dashboard"/>儀表板</h1><p>試驗進度與設備使用概況</p></div>}{lifecycleError && <div className="template-notice" role="alert">{lifecycleError}</div>}

          {!(canAccessLmsPage(currentUser,active)||(active==='settings'&&settingsModule==='accounts'&&canViewAdmin(currentUser,'accounts')))? <div className="template-info">此角色無權使用此功能。</div> : active === "archive" ? <ReportArchive actor={currentUser} system="lms"/> : active === "requests" ? (
            <RequestsPage onExit={()=>navigate('requests')} subPage={subPage} initialFilter={notificationFilter} onPendingReviewCountChange={updatePendingReviewNotificationCount} currentUser={currentUser} />
          ) : active === "schedule" ? (
            <SchedulePage onExit={()=>navigate('schedule')} subPage={subPage} currentUser={currentUser} accounts={accounts} initialFilter={notificationFilter} onScheduleCountsChange={updateScheduleNotificationCounts} />
          ) : active === "equipment" ? (
            <EquipmentPage currentUser={currentUser} />
          ) : active === "finance" ? <FinancePage key={currentUser.id} account={currentUser}/> : active === "maintenance" ? (
            <MaterialsPage currentUser={currentUser} />
          ) : active === "dashboard" ? (

            <LiveDashboard currentUser={currentUser} onNavigate={navigate} />

          ) : (

            active === 'reports' ? <LabReports account={currentUser}/> : active === 'settings' ? settingsModule==='accounts' ? canViewAdmin(currentUser,'accounts') ? <div className="admin-account-workspace"><AdminModuleNav account={currentUser} active="accounts" onOpen={id=>appNavigate(id?`/lms/settings/${id}`:'/lms/settings')}/><div id="admin-module-panel" role="tabpanel" aria-labelledby="admin-module-tab-accounts">{originalBusinessEnabled()?<BusinessAccountManagement onBack={()=>navigate('settings')}/>:<AccountManagement accounts={accounts} setAccounts={setAccounts} currentUser={currentUser} onBack={()=>navigate(canAccessLmsPage(currentUser,'settings')?'settings':'dashboard')} backLabel={canAccessLmsPage(currentUser,'settings')?'返回系統管理':'返回儀表板'}/>}</div></div> : <div role="alert" className="template-info">此角色無權開啟此管理模組。帳號管理僅供系統管理員、二階主管或授權角色使用。</div> : settingsModule ? <AdminCenterModule key={settingsModule} module={settingsModule} engine={settingsEngine} account={currentUser} onOpen={id=>{setNotificationFilter(null);appNavigate(id?`/lms/settings/${id}`:'/lms/settings');}} onNavigate={navigate}/> : <LabSettings account={currentUser} onOpenModule={id=>{setNotificationFilter(null);appNavigate(id?`/lms/settings/${id}`:'/lms/settings');}} focusSection={notificationFilter} onNavigate={navigate} onHome={onHome} /> : <LiveDashboard currentUser={currentUser} onNavigate={navigate} />

          )}

        </div>

        <IntelligentAssistant snapshot={{...liveSnapshot,reports:reportNotifications}} metrics={liveMetrics}/>

      </main>

    </div>

  );

}



export default function App({ path, navigate }) {

  const {dark,toggleTheme}=useSystemTheme();


  const [accounts, setAccounts] = useState(() => {
    const saved = readDemoAccounts();
    if(originalBusinessEnabled())return saved;
    const stored = !appStorage().getItem("dqa-report-level3-migration-v1")&&!saved.some(row=>row.role==="三階主管")?[...saved,{id:"DEMO-LEVEL3",name:"示範三階主管",email:"level3@example.com",role:"三階主管",department:"DQA 實驗室",status:"啟用中",lastLogin:"尚未登入"}]:saved;
    return appStorage().getItem("dqa-admin-huang-migration-v1") ? stored : stored.map(a => a.id === "U001" && a.email === "huangxm@example.com" && a.name === "黃小明" ? { ...a, role: "系統管理員" } : a);
  });
  useEffect(() => { if(originalBusinessEnabled())return;appStorage().setItem("dqa-shared-demo-accounts-v1", JSON.stringify(accounts)); appStorage().setItem("dqa-admin-huang-migration-v1", "1"); appStorage().setItem("dqa-report-level3-migration-v1","1"); }, [accounts]);

  const [,refreshRoles]=useState(0);useEffect(()=>{const refresh=event=>{if(originalBusinessEnabled()||event.type==='storage'&&event.key==='dqa-shared-demo-accounts-v1')setAccounts(readDemoAccounts());refreshRoles(value=>value+1);};window.addEventListener('dqa:roles-updated',refresh);window.addEventListener('storage',refresh);return()=>{window.removeEventListener('dqa:roles-updated',refresh);window.removeEventListener('storage',refresh);};},[]);
  const [currentUserId, setCurrentUserId] = useState(() => {
    if(originalBusinessEnabled())return originalBusinessAccount('lms')?.id||'';
    try { return window.sessionStorage.getItem('dqa-lms-account-id') || ''; } catch { return ''; }
  });
  const currentUser = accounts.find(account => account.id === currentUserId && accessSystem(account, 'lms')) || null;
  useEffect(() => {
    const valid=['/lms/accounts',...NAV_ITEMS.map(item=>'/lms/'+item.id),'/lms/requests/history','/lms/schedule/history','/lms/schedule/chart'];
    const validRoute=/^\/lms\/settings\/documents\/mapping\/(REQUEST|REPORT)\/[-a-f0-9]{36}$/i.test(path)||valid.includes(path)||/^\/lms\/settings\/[a-z-]+$/.test(path)||/^\/lms\/settings\/ai\/[A-Za-z0-9_-]+$/.test(path);
    if (path !== '/lms/login' && !validRoute) navigate('/lms/login', true);
    else if (validRoute && !currentUser) navigate('/lms/login', true);
    else if(path==='/lms/accounts'&&currentUser)navigate('/lms/settings/accounts',true);
    else if(path==='/lms/login'&&currentUser)navigate('/lms/dashboard',true);
  }, [path, currentUser, navigate]);

  const [selectedSystem, setSelectedSystem] = useState(null);





  // 通用表格排序：所有頁面中的表格欄位皆可點擊排序，文字採自然排序，數字與日期依數值排序。
  useEffect(() => {
    const handleTableHeaderClick = (event) => {
      const th = event.target.closest("th");
      if (!th) return;
      const table = th.closest("table");
      const row = th.closest("tr");
      if (!table || !row || !table.tBodies.length) return;
      const columnIndex = Array.from(row.children).indexOf(th);
      if (columnIndex < 0 || ["操作","Actions"].includes(th.textContent.trim())) return;

      const tbody = table.tBodies[0];
      const rows = Array.from(tbody.rows);
      const direction = th.dataset.sortDirection === "asc" ? "desc" : "asc";
      row.querySelectorAll("th").forEach((header) => {
        if (header !== th) {
          delete header.dataset.sortDirection;
          header.removeAttribute("aria-sort");
        }
      });
      th.dataset.sortDirection = direction;
      th.setAttribute("aria-sort", direction === "asc" ? "ascending" : "descending");
      if (rows.length < 2) return;

      const parseValue = (value) => {
        const text = value.trim().replace(/,/g, "");
        if (!text) return { type: "text", value: "" };
        const date = Date.parse(text.replace(/年|月/g, "-").replace(/日/g, ""));
        if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(text) && !Number.isNaN(date)) return { type: "number", value: date };
        const numeric = text.match(/^-?\d+(?:\.\d+)?%?$/);
        if (numeric) return { type: "number", value: Number(text.replace("%", "")) };
        return { type: "text", value: text.toLocaleLowerCase("zh-TW") };
      };

      rows.sort((a, b) => {
        const av = parseValue(a.cells[columnIndex]?.innerText || "");
        const bv = parseValue(b.cells[columnIndex]?.innerText || "");
        let result;
        if (av.type === "number" && bv.type === "number") result = av.value - bv.value;
        else result = String(av.value).localeCompare(String(bv.value), "zh-TW", { numeric: true, sensitivity: "base" });
        return direction === "asc" ? result : -result;
      });
      rows.forEach((item) => tbody.appendChild(item));
    };

    document.addEventListener("click", handleTableHeaderClick);
    return () => document.removeEventListener("click", handleTableHeaderClick);
  }, []);

  function enterSystem(system) {
    // 四個入口由最外層 App.jsx 統一分流；只 pushState 不會觸發外層 React 更新，
    // 因此改用明確路由並重新載入，避免點擊後仍停留在錯誤的登入頁。
    const routeBySystem = {
      lms: "/lms/login",
      request: "/request/login",
      lab: "/lab/login",
      validation: "/validation/login",
    };
    const targetPath = routeBySystem[system?.id];
    if (!targetPath) return;
    window.location.assign(targetPath);
  }



  function returnHome() {
    // 返回入口首頁需要讓最外層 App.jsx 接手路由，不能只修改 history。
    navigate("/");
  }



  async function handleLogin(email, password, setError) {
    if(originalBusinessEnabled()){try{await loginOriginalBusiness(email,password);const account=originalBusinessAccount('lms');setAccounts(readDemoAccounts());startSession('lms',account.id);setCurrentUserId(account.id);navigate('/lms/dashboard');}catch(error){setError(originalBusinessError(error));}return;}

    const account = accounts.find(

      (item) =>

        item.email.toLowerCase() === email.toLowerCase() &&

        item.status === "啟用中"

    );



    if (!account) {

      setError(

        "找不到此啟用中的 Demo 帳號。請使用示範帳號登入。"

      );

      return;

    }



    // 本機 Demo 驗證。正式版不得使用此方式驗證密碼。

    const validDemoAccount =

      accessSystem(account, "lms") && password === DEMO_PASSWORD;



    if (!validDemoAccount) {

      setError(

        "帳號沒有 LMS 權限，或密碼不正確。"

      );

      return;

    }



    try { startSession('lms',account.id); }
    catch { setError('瀏覽器禁止保存登入狀態，請允許本機儲存後再試。'); return; }
    setCurrentUserId(account.id);
    navigate('/lms/dashboard');

  }



  async function logout() {
    if(originalBusinessEnabled()){try{await logoutOriginalBusiness();}catch(error){window.alert(originalBusinessError(error));}}

    try { endSession('lms'); } catch { /* State still clears in this tab. */ }
    setCurrentUserId('');

    setSelectedSystem(null);

    navigate("/lms/login", true);

  }







  if (currentUser && path.startsWith("/lms/") && path!=="/lms/login") {

    return (

      <DashboardPage key={path} path={path} appNavigate={navigate}

        dark={dark}

        onToggle={toggleTheme}

        onLogout={logout}
        onHome={returnHome}

        accounts={accounts}

        setAccounts={setAccounts}

        currentUser={currentUser}

      />

    );

  }



  if (path.endsWith("/login")) {

    const systemId = path.split("/")[1];



    const systems = {

      lms: {

        id: "lms",

        title: "DQA LMS",

      },

      request: {

        id: "request",

        title: "電子委託單系統",

      },

      lab: {

        id: "lab",

        title: "造隆實驗室系統",

      },

      validation: {

        id: "validation",

        title: "驗證計畫",

      },

    };



    const system =

      selectedSystem || systems[systemId] || systems.lms;



    return (

      <LoginPage

        system={system}

        dark={dark}

        onToggle={toggleTheme}

        onLogin={handleLogin}

        onBack={returnHome}

      />

    );

  }



  return (

    <HomePage

      dark={dark}

      onToggle={toggleTheme}

      onEnter={enterSystem}

    />

  );

}
