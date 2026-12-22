import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Archive,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileJson,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import SignaturePad from './components/SignaturePad';
import SavedEntriesDrawer from './components/SavedEntriesDrawer';
import {
  COMPENSATION_OPTIONS,
  CURRENCY_OPTIONS,
  DEFAULT_CLIENT_NAME,
  DURATION_OPTIONS,
  EXPENSE_OPTIONS,
  FLEXIBILITY_OPTIONS,
  FORMAT_OPTIONS,
  NEGOTIABILITY_OPTIONS,
  PARTICIPATION_OPTIONS,
  RECORDING_OPTIONS,
  REQUEST_TYPES,
  TIMEZONE_OPTIONS,
  UNION_NATURE_OPTIONS,
  UNION_SETTING_OPTIONS,
  UNION_TYPE_VALUE,
  VENUE_ACCESS_OPTIONS,
  VIDEO_PLATFORMS,
  YES_NO_OPTIONS,
  countCompletedRequired,
  createEmptyForm,
  generateReferenceId,
  getBranches,
  getNavSections,
  getRequiredFieldKeys,
  validateIntakeForm,
} from './data/formSchema';
import {
  clearDraft,
  formatSavedTime,
  loadDraft,
  loadSubmissions,
  saveDraft,
  saveSubmissions,
} from './utils/storage';
import { exportEntriesToCSV, exportEntriesToJSON } from './utils/exportUtils';
import { EMAIL_ENDPOINT, submitFormToEmail } from './utils/emailSubmit';

const DRAFT_VERSION = 2;

export default function App() {
  const initialDraft = useMemo(() => loadDraft(), []);

  const [formData, setFormData] = useState(() => {
    const empty = createEmptyForm();
    if (initialDraft?.data) {
      // Support migrating older drafts smoothly
      const migrated = { ...empty, ...initialDraft.data };
      if (!migrated.fullName) {
        migrated.fullName = DEFAULT_CLIENT_NAME;
      }
      return migrated;
    }
    return empty;
  });

  const [saveState, setSaveState] = useState(() =>
    initialDraft?.updatedAt ? 'saved' : 'idle'
  );
  const [lastSavedAt, setLastSavedAt] = useState(
    () => initialDraft?.updatedAt || null
  );
  const [errors, setErrors] = useState({});
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [submissions, setSubmissions] = useState(() => loadSubmissions());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [activeSection, setActiveSection] = useState('step-2');
  const [previewAll, setPreviewAll] = useState(false);
  const [formSessionKey, setFormSessionKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const isFirstRender = useRef(true);
  const toastTimerRef = useRef(null);
  const filesRef = useRef({});

  const branches = useMemo(() => getBranches(formData, previewAll), [formData, previewAll]);
  const navSections = useMemo(() => getNavSections(formData, previewAll), [formData, previewAll]);
  const { done: completedCount, total: totalRequired } = useMemo(
    () => countCompletedRequired(formData),
    [formData]
  );
  const progressPercent = totalRequired
    ? Math.round((completedCount / totalRequired) * 100)
    : 100;
  const errorCount = Object.keys(errors).length;

  const showToast = (message, tone = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, tone });
    toastTimerRef.current = setTimeout(() => setToast(null), 3400);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Debounced auto-save draft to localStorage
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setSaveState('dirty');
    const timer = setTimeout(() => {
      const updatedAt = saveDraft({ ...formData, _version: DRAFT_VERSION });
      if (updatedAt) {
        setLastSavedAt(updatedAt);
        setSaveState('saved');
      }
    }, 420);
    return () => clearTimeout(timer);
  }, [formData]);

  // Deterministic scroll-position tracking for sticky left rail
  useEffect(() => {
    let ticking = false;
    const updateActive = () => {
      ticking = false;
      const triggerY = 150;
      let current = navSections[0]?.id || 'step-1';
      for (const sec of navSections) {
        const el = document.getElementById(sec.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= triggerY) {
          current = sec.id;
        }
      }
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
      if (nearBottom && navSections.length > 0) {
        current = navSections[navSections.length - 1].id;
      }
      setActiveSection(current);
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateActive);
      }
    };

    updateActive();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [navSections]);

  const updateField = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const patchFields = (patch) => {
    setFormData((prev) => ({ ...prev, ...patch }));
    const keys = Object.keys(patch);
    if (keys.some((k) => errors[k])) {
      setErrors((prev) => {
        const next = { ...prev };
        keys.forEach((k) => delete next[k]);
        return next;
      });
    }
  };

  const toggleArrayItem = (field, item) => {
    setFormData((prev) => {
      const current = Array.isArray(prev[field]) ? prev[field] : [];
      return {
        ...prev,
        [field]: current.includes(item)
          ? current.filter((x) => x !== item)
          : [...current, item],
      };
    });
  };

  const handleFilePicked = (fieldName, event) => {
    const file = event.target.files?.[0];
    if (!file) {
      delete filesRef.current[fieldName];
      updateField(fieldName, '');
      return;
    }
    filesRef.current[fieldName] = file;
    updateField(fieldName, file.name);
  };

  const handlePrint = () => window.print();

  const handleExportCurrentJson = () => {
    const filename = exportEntriesToJSON(
      [{ ...formData, exportedAt: new Date().toISOString() }],
      formData.referenceId || 'intake-request'
    );
    showToast(`Downloaded ${filename}`);
  };

  const handleExportCurrentCsv = () => {
    const filename = exportEntriesToCSV(
      [{ ...formData, submittedAt: new Date().toISOString() }],
      formData.referenceId || 'intake-request'
    );
    showToast(`Downloaded ${filename}`);
  };

  const scrollToFirstError = (validationErrors) => {
    const orderedKeys = getRequiredFieldKeys(formData);
    const firstKey =
      orderedKeys.find((k) => validationErrors[k]) ||
      Object.keys(validationErrors)[0];
    if (!firstKey) return;
    const target =
      document.getElementById(firstKey) ||
      document.getElementById(`field-${firstKey}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (typeof target.focus === 'function' && target.tagName !== 'DIV') {
        setTimeout(() => target.focus({ preventScroll: true }), 260);
      }
    }
  };

  const jumpToSection = (secId, isActive = true) => {
    setActiveSection(secId);
    if (!isActive && !previewAll) {
      setPreviewAll(true);
      setTimeout(() => {
        document.getElementById(secId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return;
    }
    document.getElementById(secId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const stepSection = (direction) => {
    const idx = navSections.findIndex((s) => s.id === activeSection);
    const currentIdx = idx === -1 ? 0 : idx;
    const nextIdx = Math.max(0, Math.min(navSections.length - 1, currentIdx + direction));
    const target = navSections[nextIdx];
    if (target) jumpToSection(target.id, target.active);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    setHasAttemptedSubmit(true);

    const validationErrors = validateIntakeForm(formData);
    setErrors(validationErrors);

    const count = Object.keys(validationErrors).length;
    if (count > 0) {
      showToast(
        `Please complete ${count} required ${count === 1 ? 'field' : 'fields'}.`,
        'error'
      );
      scrollToFirstError(validationErrors);
      return;
    }

    const entry = {
      ...formData,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      submittedAt: new Date().toISOString(),
    };

    // Always save a local backup copy under Saved
    const nextSubmissions = [entry, ...submissions];
    setSubmissions(nextSubmissions);
    const localOk = saveSubmissions(nextSubmissions);

    if (EMAIL_ENDPOINT.trim()) {
      setIsSubmitting(true);
      const result = await submitFormToEmail({
        endpoint: EMAIL_ENDPOINT,
        data: entry,
        files: filesRef.current,
      });
      setIsSubmitting(false);

      if (result.ok) {
        showToast(`Sent ${entry.referenceId} to email and saved a local copy`);
      } else {
        showToast(
          `Saved locally, but email failed: ${result.error}`,
          'error'
        );
      }
      return;
    }

    if (localOk) {
      showToast(`Saved locally (${entry.referenceId}) — add email endpoint to send directly`);
    } else {
      showToast('Browser storage is full — please export your entry as JSON/CSV.', 'error');
    }
  };

  const handleReset = () => {
    clearDraft();
    filesRef.current = {};
    setFormData(createEmptyForm());
    setFormSessionKey((k) => k + 1);
    setErrors({});
    setHasAttemptedSubmit(false);
    setConfirmingReset(false);
    setLastSavedAt(null);
    setSaveState('idle');
    showToast('Started a blank request form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoadEntry = (entry) => {
    const { id: _id, submittedAt: _submittedAt, ...rest } = entry;
    setFormData({ ...createEmptyForm(), ...rest });
    setFormSessionKey((k) => k + 1);
    setErrors({});
    setHasAttemptedSubmit(false);
    setDrawerOpen(false);
    showToast(`Loaded ${entry.referenceId}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteEntry = (id) => {
    const next = submissions.filter((item) => item.id !== id);
    setSubmissions(next);
    saveSubmissions(next);
    showToast('Removed saved entry');
  };

  const saveLabel =
    saveState === 'dirty'
      ? 'Saving draft…'
      : saveState === 'saved' && lastSavedAt
      ? `Draft saved at ${formatSavedTime(lastSavedAt)}`
      : 'Auto-save enabled';

  return (
    <div className="app-shell">
      {/* Sticky Top Action Bar */}
      <header className="topbar no-print">
        <div className="topbar-inner">
          <div className="topbar-brand">
            <div className="brand-mark" aria-hidden="true">
              <ClipboardCheck size={18} strokeWidth={2} />
            </div>
            <div className="brand-text">
              <span className="brand-title">Meeting Union Intake Form</span>
              <span
                className={`save-status ${
                  saveState === 'saved'
                    ? 'is-saved'
                    : saveState === 'dirty'
                    ? 'is-dirty'
                    : ''
                }`}
                aria-live="polite"
              >
                <span className="status-dot" aria-hidden="true" />
                {saveLabel}
              </span>
            </div>
          </div>

          <nav className="topbar-actions" aria-label="Form actions">
            <button
              type="button"
              className={`btn btn-sm ${previewAll ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPreviewAll((v) => !v)}
              title="Show all conditional branches so you can browse without filling"
            >
              {previewAll ? <EyeOff size={15} /> : <Eye size={15} />}
              <span className="btn-label-desktop">
                {previewAll ? 'Smart Flow' : 'Browse All'}
              </span>
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setDrawerOpen(true)}
            >
              <Archive size={15} />
              <span className="btn-label-desktop">Saved</span>
              {submissions.length > 0 && (
                <span className="badge-count">{submissions.length}</span>
              )}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleExportCurrentCsv}
              title="Download current form responses as CSV"
            >
              <FileSpreadsheet size={15} />
              <span className="btn-label-desktop">CSV</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleExportCurrentJson}
              title="Download current form responses as JSON"
            >
              <FileJson size={15} />
              <span className="btn-label-desktop">JSON</span>
            </button>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handlePrint}
              title="Print or save this form as a PDF"
            >
              <Printer size={15} />
              <span>Print / PDF</span>
            </button>
          </nav>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Required form fields completed"
        >
          <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>
      </header>

      {/* Main Workspace */}
      <main className="workspace">
        {/* Dynamic Sticky Section Navigation Rail */}
        <aside className="section-rail no-print" aria-label="Active form sections">
          <p className="rail-heading">All Sections</p>
          <ul className="rail-list">
            {navSections.map((sec) => (
              <li key={sec.id}>
                <button
                  type="button"
                  className={`rail-link rail-btn ${
                    activeSection === sec.id ? 'is-active' : ''
                  } ${!sec.active && !previewAll ? 'is-optional-hidden' : ''}`}
                  onClick={() => jumpToSection(sec.id, sec.active)}
                  title={
                    !sec.active && !previewAll
                      ? 'Click to preview this conditional branch'
                      : sec.label
                  }
                >
                  <span className="rail-num">{sec.num}</span>
                  <span>{sec.label}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="rail-summary">
            <div className="rail-progress-label">
              <span>Required fields</span>
              <strong>
                {completedCount}/{totalRequired}
              </strong>
            </div>
            <div className="rail-bar">
              <div className="rail-bar-fill" style={{ width: `${progressPercent}%` }} />
            </div>
            <p className="rail-hint">
              {previewAll
                ? 'Showing every branch so you can browse freely without filling.'
                : 'Click any section to jump freely—even hidden branches.'}
            </p>
          </div>
        </aside>

        {/* Fillable Document Sheet */}
        <form
          className="document-sheet"
          onSubmit={handleSubmit}
          noValidate
          aria-labelledby="form-doc-title"
        >
          {/* Document Header */}
          <div className="doc-header">
            <div className="doc-header-main">
              <div className="doc-logo-wrap">
                <img
                  src="./range-media-partners-logo.jpg"
                  alt="Range Media Partners"
                  className="doc-logo"
                />
              </div>
              <p className="doc-eyebrow">RANGE MEDIA PARTNERS</p>
              <h1 className="doc-title" id="form-doc-title">
                Meeting Union Intake Form
              </h1>
              <p className="doc-subtitle">
                Complete the core details below. Additional sections open automatically based on
                your request—including a dedicated path for{' '}
                <strong>Private Meeting / Union</strong> requests. Required fields are marked with{' '}
                <span className="req-mark">*</span>.
              </p>
            </div>

            <div className="doc-meta-box">
              <div className="meta-row">
                <label htmlFor="referenceId" className="meta-label">
                  Reference ID
                </label>
                <div className="meta-ref-control">
                  <input
                    id="referenceId"
                    type="text"
                    className="meta-ref-input"
                    value={formData.referenceId}
                    onChange={(e) => updateField('referenceId', e.target.value)}
                  />
                  <button
                    type="button"
                    className="meta-icon-btn no-print"
                    title="Generate new reference ID"
                    aria-label="Generate new reference ID"
                    onClick={() => updateField('referenceId', generateReferenceId())}
                  >
                    <RefreshCw size={13} />
                  </button>
                </div>
              </div>
              <div className="meta-row">
                <span className="meta-label">Requester</span>
                <span className="meta-value" style={{ fontWeight: 700, letterSpacing: '0.02em' }}>
                  {formData.fullName || DEFAULT_CLIENT_NAME}
                </span>
              </div>
              <div className="meta-row">
                <span className="meta-label">Date</span>
                <span className="meta-value">{formData.signedDate}</span>
              </div>
            </div>
          </div>

          {/* Validation Summary */}
          {hasAttemptedSubmit && errorCount > 0 && (
            <div className="validation-banner no-print" role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>
                  {errorCount} required {errorCount === 1 ? 'field needs' : 'fields need'} attention
                </strong>
                <span>Please review the highlighted fields below before saving your request.</span>
              </div>
            </div>
          )}

          {/* Form Body */}
          <div className="form-body">
            {/* STEP 1: Your Request (Who You Are skipped — BARBARA KAIL pre-filled) */}
            <section className="form-section" id="step-2">
              <div className="section-header">
                <span className="section-number">01</span>
                <div className="section-heading-group">
                  <h2 className="section-title">Your Request</h2>
                  <p className="section-desc">
                    Always shown — determines which conditional sections appear below.
                  </p>
                </div>
              </div>

              <div className="field-grid">
                <fieldset className="field col-12" style={{ border: 'none', padding: 0, margin: 0 }}>
                  <legend className="field-label" style={{ marginBottom: '8px' }}>
                    <span>
                      Type of Request<span className="req-mark">*</span>
                    </span>
                    <span className="field-optional">Triggers Branch B</span>
                  </legend>
                  <div className="request-type-grid">
                    {REQUEST_TYPES.map((type) => {
                      const selected = formData.requestType === type;
                      return (
                        <label
                          key={type}
                          className={`request-card ${selected ? 'is-selected' : ''}`}
                        >
                          <input
                            type="radio"
                            name="requestType"
                            value={type}
                            checked={selected}
                            onChange={() => updateField('requestType', type)}
                          />
                          <span>
                            {type}
                            {type === UNION_TYPE_VALUE && (
                              <span className="request-card-sub">
                                Personal connection, relationship/marriage inquiry, or private reunion
                              </span>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="field col-12">
                  <label htmlFor="requestDescription" className="field-label">
                    <span>
                      Brief Description of the Meeting or Request
                      <span className="req-mark">*</span>
                    </span>
                  </label>
                  <textarea
                    id="requestDescription"
                    className={`control ${errors.requestDescription ? 'has-error' : ''}`}
                    placeholder="Summarize what you are requesting and what you hope to discuss or accomplish."
                    value={formData.requestDescription}
                    onChange={(e) => updateField('requestDescription', e.target.value)}
                    aria-invalid={Boolean(errors.requestDescription)}
                  />
                  {errors.requestDescription && (
                    <span className="field-error">{errors.requestDescription}</span>
                  )}
                </div>

                <div className="field col-12">
                  <label htmlFor="whyThisTalent" className="field-label">
                    <span>Why Specifically This Talent?</span>
                    <span className="field-optional">Optional</span>
                  </label>
                  <textarea
                    id="whyThisTalent"
                    className="control"
                    style={{ minHeight: '86px' }}
                    placeholder="Share why you are reaching out specifically to this talent."
                    value={formData.whyThisTalent}
                    onChange={(e) => updateField('whyThisTalent', e.target.value)}
                  />
                </div>

                <fieldset className="field col-12" style={{ border: 'none', padding: 0, margin: 0 }}>
                  <legend className="field-label" style={{ marginBottom: '6px' }}>
                    <span>
                      Format<span className="req-mark">*</span>
                    </span>
                    <span className="field-optional">Triggers Branch C logistics</span>
                  </legend>
                  <div className="segmented-group seg-3">
                    {FORMAT_OPTIONS.map((fmt) => (
                      <label key={fmt} className="segment-option">
                        <input
                          type="radio"
                          name="format"
                          value={fmt}
                          checked={formData.format === fmt}
                          onChange={() => updateField('format', fmt)}
                        />
                        <span className="segment-label">{fmt}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            </section>

            {/* BRANCH A: Organization Details */}
            {branches.showBranchA && (
              <section className="form-section" id="branch-a">
                <div className="section-header">
                  <span className="section-number">A</span>
                  <div className="section-heading-group">
                    <h2 className="section-title">
                      Organization Details
                      <span className="branch-tag">Branch A</span>
                    </h2>
                    <p className="section-desc">
                      Shown because you are booking as {formData.bookingAs}.
                    </p>
                  </div>
                </div>

                <div className="field-grid">
                  <div className="field col-6">
                    <label htmlFor="orgName" className="field-label">
                      <span>
                        Organization / Company Name<span className="req-mark">*</span>
                      </span>
                    </label>
                    <input
                      id="orgName"
                      type="text"
                      className={`control ${errors.orgName ? 'has-error' : ''}`}
                      placeholder="Legal or trading name"
                      value={formData.orgName}
                      onChange={(e) => updateField('orgName', e.target.value)}
                      aria-invalid={Boolean(errors.orgName)}
                    />
                    {errors.orgName && <span className="field-error">{errors.orgName}</span>}
                  </div>

                  <div className="field col-6">
                    <label htmlFor="orgWebsite" className="field-label">
                      <span>Website or Social Media Handles</span>
                      <span className="field-optional">URL</span>
                    </label>
                    <input
                      id="orgWebsite"
                      type="url"
                      className="control"
                      placeholder="https://example.com or @handle"
                      value={formData.orgWebsite}
                      onChange={(e) => updateField('orgWebsite', e.target.value)}
                    />
                  </div>

                  <div className="field col-6">
                    <label htmlFor="orgRoleAuthority" className="field-label">
                      Role / Title &amp; Decision-Making Authority
                    </label>
                    <input
                      id="orgRoleAuthority"
                      type="text"
                      className="control"
                      placeholder="e.g. Marketing Director (Final approver)"
                      value={formData.orgRoleAuthority}
                      onChange={(e) => updateField('orgRoleAuthority', e.target.value)}
                    />
                  </div>

                  <div className="field col-6">
                    <label htmlFor="associatedSponsors" className="field-label">
                      <span>Associated Sponsors or Partner Brands</span>
                      <span className="field-optional">Optional</span>
                    </label>
                    <input
                      id="associatedSponsors"
                      type="text"
                      className="control"
                      placeholder="List any sponsors or partners involved"
                      value={formData.associatedSponsors}
                      onChange={(e) => updateField('associatedSponsors', e.target.value)}
                    />
                  </div>

                  <fieldset className="field col-12" style={{ border: 'none', padding: 0, margin: 0 }}>
                    <legend className="field-label" style={{ marginBottom: '6px' }}>
                      Have you worked with this talent or our agency before?
                    </legend>
                    <div className="segmented-group seg-2" style={{ maxWidth: '300px' }}>
                      {YES_NO_OPTIONS.map((opt) => (
                        <label key={opt} className="segment-option">
                          <input
                            type="radio"
                            name="workedBefore"
                            value={opt}
                            checked={formData.workedBefore === opt}
                            onChange={() => updateField('workedBefore', opt)}
                          />
                          <span className="segment-label">{opt}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {formData.workedBefore === 'Yes' && (
                    <div className="field col-12">
                      <label htmlFor="workedBeforeDetails" className="field-label">
                        Brief Details of Previous Work
                      </label>
                      <textarea
                        id="workedBeforeDetails"
                        className="control"
                        style={{ minHeight: '78px' }}
                        placeholder="Project name, approximate date, and primary contact."
                        value={formData.workedBeforeDetails}
                        onChange={(e) => updateField('workedBeforeDetails', e.target.value)}
                      />
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* BRANCH B: Request-Specific Context */}
            {branches.showBranchB && (
              <section className="form-section" id="branch-b">
                <div className="section-header">
                  <span className="section-number">B</span>
                  <div className="section-heading-group">
                    <h2 className="section-title">
                      {previewAll
                        ? 'All Request-Specific Branches'
                        : branches.isUnion
                        ? 'Private Meeting / Union'
                        : branches.isCharity
                        ? 'Charity / Fundraising Details'
                        : branches.isMedia
                        ? 'Media Interview / Podcast Details'
                        : 'Brand Partnership / Pitch Details'}
                      <span className="branch-tag">Branch B</span>
                    </h2>
                    <p className="section-desc">
                      {previewAll
                        ? 'Previewing all Branch B paths together (Union, Charity, Media, and Brand).'
                        : branches.isUnion
                        ? 'Commercial deliverables, press, endorsements, gifting, and budget sections are automatically skipped.'
                        : `Request-specific details for ${formData.requestType}.`}
                    </p>
                  </div>
                </div>

                {/* Branch B1: Private Meeting / Union */}
                {branches.isUnion && (
                  <div className="field-grid">
                    <div className="field col-6">
                      <label htmlFor="unionNature" className="field-label">
                        Nature of the Request
                      </label>
                      <select
                        id="unionNature"
                        className="control"
                        value={formData.unionNature}
                        onChange={(e) => updateField('unionNature', e.target.value)}
                      >
                        {UNION_NATURE_OPTIONS.map((opt) => (
                          <option key={opt || 'empty'} value={opt}>
                            {opt || 'Select nature of request…'}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field col-6">
                      <label htmlFor="unionPreferredSetting" className="field-label">
                        Preferred Setting (if requesting a meeting)
                      </label>
                      <select
                        id="unionPreferredSetting"
                        className="control"
                        value={formData.unionPreferredSetting}
                        onChange={(e) => updateField('unionPreferredSetting', e.target.value)}
                      >
                        {UNION_SETTING_OPTIONS.map((opt) => (
                          <option key={opt || 'empty'} value={opt}>
                            {opt || 'Select preferred setting…'}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-12">
                      <label
                        className={`consent-item ${errors.unionAgeConfirmed ? 'has-error' : ''}`}
                        id="field-unionAgeConfirmed"
                      >
                        <input
                          id="unionAgeConfirmed"
                          type="checkbox"
                          checked={formData.unionAgeConfirmed}
                          onChange={(e) => updateField('unionAgeConfirmed', e.target.checked)}
                          aria-invalid={Boolean(errors.unionAgeConfirmed)}
                        />
                        <div className="consent-copy">
                          I confirm I am 18 years of age or older.
                          <span className="req-mark">*</span>
                          {errors.unionAgeConfirmed && (
                            <span className="field-error" style={{ marginTop: '4px' }}>
                              {errors.unionAgeConfirmed}
                            </span>
                          )}
                        </div>
                      </label>
                    </div>

                    <fieldset className="field col-12" style={{ border: 'none', padding: 0, margin: 0 }}>
                      <legend className="field-label" style={{ marginBottom: '6px' }}>
                        Have you met or communicated directly with the talent before?
                      </legend>
                      <div className="segmented-group seg-2" style={{ maxWidth: '300px' }}>
                        {YES_NO_OPTIONS.map((opt) => (
                          <label key={opt} className="segment-option">
                            <input
                              type="radio"
                              name="unionMetBefore"
                              value={opt}
                              checked={formData.unionMetBefore === opt}
                              onChange={() => updateField('unionMetBefore', opt)}
                            />
                            <span className="segment-label">{opt}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    {formData.unionMetBefore === 'Yes' && (
                      <div className="field col-12">
                        <label htmlFor="unionMetBeforeDetails" className="field-label">
                          When, where, and through which official channel?
                        </label>
                        <textarea
                          id="unionMetBeforeDetails"
                          className="control"
                          style={{ minHeight: '78px' }}
                          placeholder="Please include dates, event or location, and the verified/official channel used."
                          value={formData.unionMetBeforeDetails}
                          onChange={(e) => updateField('unionMetBeforeDetails', e.target.value)}
                        />
                      </div>
                    )}

                    <div className="field col-12">
                      <label htmlFor="unionMessage" className="field-label">
                        <span>
                          Personal Message or Reason for Requesting This Union
                          <span className="req-mark">*</span>
                        </span>
                      </label>
                      <textarea
                        id="unionMessage"
                        className={`control ${errors.unionMessage ? 'has-error' : ''}`}
                        placeholder="Share your message respectfully and clearly explain your reason for requesting this personal connection or union."
                        value={formData.unionMessage}
                        onChange={(e) => updateField('unionMessage', e.target.value)}
                        aria-invalid={Boolean(errors.unionMessage)}
                      />
                      {errors.unionMessage && (
                        <span className="field-error">{errors.unionMessage}</span>
                      )}
                    </div>

                    <div className="field col-12">
                      <label htmlFor="unionSocialLink" className="field-label">
                        <span>Social Media Profile or Verification Link</span>
                        <span className="field-optional">Optional URL — helps management verify identity</span>
                      </label>
                      <input
                        id="unionSocialLink"
                        type="url"
                        className="control"
                        placeholder="https://instagram.com/yourhandle"
                        value={formData.unionSocialLink}
                        onChange={(e) => updateField('unionSocialLink', e.target.value)}
                      />
                    </div>

                    <div className="col-12">
                      <div className="field-label" style={{ marginBottom: '8px' }}>
                        <span>
                          Boundary &amp; Anti-Scam Acknowledgments
                          <span className="req-mark">*</span>
                        </span>
                      </div>
                      <div className="consent-stack" style={{ marginBottom: '8px' }}>
                        <label
                          className={`consent-item ${errors.unionAckNoGuarantee ? 'has-error' : ''}`}
                          id="field-unionAckNoGuarantee"
                        >
                          <input
                            id="unionAckNoGuarantee"
                            type="checkbox"
                            checked={formData.unionAckNoGuarantee}
                            onChange={(e) => updateField('unionAckNoGuarantee', e.target.checked)}
                          />
                          <div className="consent-copy">
                            I understand management cannot guarantee a personal response, meeting,
                            or romantic/personal relationship.<span className="req-mark">*</span>
                            {errors.unionAckNoGuarantee && (
                              <span className="field-error" style={{ marginTop: '4px' }}>
                                {errors.unionAckNoGuarantee}
                              </span>
                            )}
                          </div>
                        </label>

                        <label
                          className={`consent-item ${errors.unionAckNoScam ? 'has-error' : ''}`}
                          id="field-unionAckNoScam"
                        >
                          <input
                            id="unionAckNoScam"
                            type="checkbox"
                            checked={formData.unionAckNoScam}
                            onChange={(e) => updateField('unionAckNoScam', e.target.checked)}
                          />
                          <div className="consent-copy">
                            I confirm I have not been asked for money or gifts by an unverified
                            third party claiming to represent the talent.
                            <span className="req-mark">*</span>
                            {errors.unionAckNoScam && (
                              <span className="field-error" style={{ marginTop: '4px' }}>
                                {errors.unionAckNoScam}
                              </span>
                            )}
                          </div>
                        </label>

                        <label
                          className={`consent-item ${errors.unionAckBoundaries ? 'has-error' : ''}`}
                          id="field-unionAckBoundaries"
                        >
                          <input
                            id="unionAckBoundaries"
                            type="checkbox"
                            checked={formData.unionAckBoundaries}
                            onChange={(e) => updateField('unionAckBoundaries', e.target.checked)}
                          />
                          <div className="consent-copy">
                            I agree to respect the talent&apos;s decision, privacy, and personal
                            boundaries.<span className="req-mark">*</span>
                            {errors.unionAckBoundaries && (
                              <span className="field-error" style={{ marginTop: '4px' }}>
                                {errors.unionAckBoundaries}
                              </span>
                            )}
                          </div>
                        </label>
                      </div>
                    </div>

                    <div className="col-12">
                      <label className="consent-item">
                        <input
                          id="unionWantsSpecificDateOrVenue"
                          type="checkbox"
                          checked={formData.unionWantsSpecificDateOrVenue}
                          onChange={(e) =>
                            updateField('unionWantsSpecificDateOrVenue', e.target.checked)
                          }
                        />
                        <div className="consent-copy">
                          I am requesting a specific date, time, or virtual/in-person setting.
                          <span>
                            Check this box to open Branch C timing details (optional).
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>
                )}

                {/* Branch B2: Charity / Fundraising Appearance */}
                {branches.isCharity && (
                  <div className="field-grid">
                    <div className="field col-6">
                      <label htmlFor="charityNumber" className="field-label">
                        <span>
                          Registered Charity / 501(c)(3) Number
                          <span className="req-mark">*</span>
                        </span>
                      </label>
                      <input
                        id="charityNumber"
                        type="text"
                        className={`control ${errors.charityNumber ? 'has-error' : ''}`}
                        placeholder="Registration or tax-exempt ID"
                        value={formData.charityNumber}
                        onChange={(e) => updateField('charityNumber', e.target.value)}
                      />
                      {errors.charityNumber && (
                        <span className="field-error">{errors.charityNumber}</span>
                      )}
                    </div>

                    <div className="field col-6">
                      <span className="field-label">Proof of Nonprofit Status</span>
                      <div className="file-box">
                        <label className="file-box-label">
                          <Upload size={14} />
                          <span>Attach file</span>
                          <input
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                            onChange={(e) => handleFilePicked('charityProofFileName', e)}
                          />
                        </label>
                        <span className="file-box-name">
                          {formData.charityProofFileName || 'PDF, image, or doc'}
                        </span>
                        {formData.charityProofFileName && (
                          <button
                            type="button"
                            className="meta-icon-btn no-print"
                            aria-label="Remove file"
                            onClick={() => {
                              delete filesRef.current.charityProofFileName;
                              updateField('charityProofFileName', '');
                            }}
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="field col-12">
                      <label htmlFor="charitySummary" className="field-label">
                        Brief Summary of the Cause &amp; Fundraising Goal
                      </label>
                      <textarea
                        id="charitySummary"
                        className="control"
                        placeholder="Describe the cause, beneficiaries, and fundraising target."
                        value={formData.charitySummary}
                        onChange={(e) => updateField('charitySummary', e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {/* Branch B3: Media Interview / Podcast */}
                {branches.isMedia && (
                  <div className="field-grid">
                    <div className="field col-8">
                      <label htmlFor="mediaShowNameLink" className="field-label">
                        <span>
                          Show / Publication Name &amp; Link
                          <span className="req-mark">*</span>
                        </span>
                      </label>
                      <input
                        id="mediaShowNameLink"
                        type="text"
                        className={`control ${errors.mediaShowNameLink ? 'has-error' : ''}`}
                        placeholder="e.g. Studio Talk Podcast — https://..."
                        value={formData.mediaShowNameLink}
                        onChange={(e) => updateField('mediaShowNameLink', e.target.value)}
                      />
                      {errors.mediaShowNameLink && (
                        <span className="field-error">{errors.mediaShowNameLink}</span>
                      )}
                    </div>

                    <div className="field col-4">
                      <label htmlFor="mediaAudienceReach" className="field-label">
                        Audience Reach
                      </label>
                      <input
                        id="mediaAudienceReach"
                        type="text"
                        className="control"
                        placeholder="e.g. 50k listeners/episode"
                        value={formData.mediaAudienceReach}
                        onChange={(e) => updateField('mediaAudienceReach', e.target.value)}
                      />
                    </div>

                    <div className="field col-12">
                      <label htmlFor="mediaTopics" className="field-label">
                        Proposed Topics / Questions
                      </label>
                      <textarea
                        id="mediaTopics"
                        className="control"
                        placeholder="Outline key themes, sample questions, and interview tone."
                        value={formData.mediaTopics}
                        onChange={(e) => updateField('mediaTopics', e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {/* Branch B4: Brand Partnership / Pitch */}
                {branches.isBrand && (
                  <div className="field-grid">
                    <div className="field col-6">
                      <label htmlFor="brandCategory" className="field-label">
                        Product / Service Category
                      </label>
                      <input
                        id="brandCategory"
                        type="text"
                        className="control"
                        placeholder="e.g. Fragrance, Consumer Tech, Hospitality"
                        value={formData.brandCategory}
                        onChange={(e) => updateField('brandCategory', e.target.value)}
                      />
                    </div>

                    <div className="field col-6">
                      <label htmlFor="brandTargetMarket" className="field-label">
                        Target Market
                      </label>
                      <input
                        id="brandTargetMarket"
                        type="text"
                        className="control"
                        placeholder="e.g. West Africa & UK, Ages 21–40"
                        value={formData.brandTargetMarket}
                        onChange={(e) => updateField('brandTargetMarket', e.target.value)}
                      />
                    </div>

                    <div className="field col-6">
                      <label htmlFor="brandTimeline" className="field-label">
                        Campaign Timeline
                      </label>
                      <input
                        id="brandTimeline"
                        type="text"
                        className="control"
                        placeholder="e.g. Q2 2027 launch, 3-month run"
                        value={formData.brandTimeline}
                        onChange={(e) => updateField('brandTimeline', e.target.value)}
                      />
                    </div>

                    <div className="field col-6">
                      <label htmlFor="brandExclusivity" className="field-label">
                        Exclusivity Needs
                      </label>
                      <input
                        id="brandExclusivity"
                        type="text"
                        className="control"
                        placeholder="e.g. 6-month category exclusivity, or None"
                        value={formData.brandExclusivity}
                        onChange={(e) => updateField('brandExclusivity', e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* BRANCH C: Timing, Venue & Virtual Logistics */}
            {branches.showBranchC && (
              <section className="form-section" id="branch-c">
                <div className="section-header">
                  <span className="section-number">C</span>
                  <div className="section-heading-group">
                    <h2 className="section-title">
                      Timing, Venue &amp; Virtual Logistics
                      <span className="branch-tag">Branch C</span>
                    </h2>
                    <p className="section-desc">
                      {branches.isUnion
                        ? 'Optional preferred timing and virtual settings for your request.'
                        : `Schedule and logistics for your ${formData.format.toLowerCase()} request.`}
                    </p>
                  </div>
                </div>

                <div className="field-grid">
                  {(branches.showNonUnionTiming || branches.showUnionTiming) && (
                    <>
                      <div className="field col-4">
                        <label htmlFor="preferredDate" className="field-label">
                          <span>
                            Preferred Date
                            {branches.showNonUnionTiming && <span className="req-mark">*</span>}
                          </span>
                        </label>
                        <input
                          id="preferredDate"
                          type="date"
                          className={`control ${errors.preferredDate ? 'has-error' : ''}`}
                          value={formData.preferredDate}
                          onChange={(e) => updateField('preferredDate', e.target.value)}
                        />
                        {errors.preferredDate && (
                          <span className="field-error">{errors.preferredDate}</span>
                        )}
                      </div>

                      <div className="field col-4">
                        <label htmlFor="preferredTime" className="field-label">
                          <span>
                            Preferred Time
                            {branches.showNonUnionTiming && <span className="req-mark">*</span>}
                          </span>
                        </label>
                        <input
                          id="preferredTime"
                          type="time"
                          className={`control ${errors.preferredTime ? 'has-error' : ''}`}
                          value={formData.preferredTime}
                          onChange={(e) => updateField('preferredTime', e.target.value)}
                        />
                        {errors.preferredTime && (
                          <span className="field-error">{errors.preferredTime}</span>
                        )}
                      </div>

                      <div className="field col-4">
                        <label htmlFor="timeZone" className="field-label">
                          <span>
                            Time Zone
                            {branches.showNonUnionTiming && <span className="req-mark">*</span>}
                          </span>
                        </label>
                        <select
                          id="timeZone"
                          className={`control ${errors.timeZone ? 'has-error' : ''}`}
                          value={formData.timeZone}
                          onChange={(e) => updateField('timeZone', e.target.value)}
                        >
                          {TIMEZONE_OPTIONS.map((tz) => (
                            <option key={tz || 'empty'} value={tz}>
                              {tz || 'Select time zone…'}
                            </option>
                          ))}
                        </select>
                        {errors.timeZone && <span className="field-error">{errors.timeZone}</span>}
                      </div>
                    </>
                  )}

                  {branches.showNonUnionTiming && (
                    <>
                      <fieldset
                        className="field col-8"
                        style={{ border: 'none', padding: 0, margin: 0 }}
                      >
                        <legend className="field-label" style={{ marginBottom: '6px' }}>
                          Date Flexibility
                        </legend>
                        <div className="segmented-group">
                          {FLEXIBILITY_OPTIONS.map((opt) => (
                            <label key={opt} className="segment-option">
                              <input
                                type="radio"
                                name="dateFlexibility"
                                value={opt}
                                checked={formData.dateFlexibility === opt}
                                onChange={() => updateField('dateFlexibility', opt)}
                              />
                              <span className="segment-label">{opt}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>

                      <div className="field col-4">
                        <label htmlFor="expectedDuration" className="field-label">
                          Expected Duration
                        </label>
                        <select
                          id="expectedDuration"
                          className="control"
                          value={formData.expectedDuration}
                          onChange={(e) => updateField('expectedDuration', e.target.value)}
                        >
                          {DURATION_OPTIONS.map((opt) => (
                            <option key={opt || 'empty'} value={opt}>
                              {opt || 'Select duration…'}
                            </option>
                          ))}
                        </select>
                      </div>

                      {formData.dateFlexibility !== 'Fixed' && (
                        <div className="field col-12">
                          <label htmlFor="alternativeDates" className="field-label">
                            Alternative Dates
                          </label>
                          <input
                            id="alternativeDates"
                            type="text"
                            className="control"
                            placeholder="List backup dates or date windows"
                            value={formData.alternativeDates}
                            onChange={(e) => updateField('alternativeDates', e.target.value)}
                          />
                        </div>
                      )}
                    </>
                  )}

                  {branches.showInPersonLogistics && (
                    <div className="col-12">
                      <div className="sub-panel">
                        <p className="sub-panel-title">In-Person / Hybrid Venue &amp; Security</p>

                        <div className="field col-8">
                          <label htmlFor="venueNameAddress" className="field-label">
                            <span>
                              Venue Name &amp; Full Address<span className="req-mark">*</span>
                            </span>
                          </label>
                          <input
                            id="venueNameAddress"
                            type="text"
                            className={`control ${errors.venueNameAddress ? 'has-error' : ''}`}
                            placeholder="Venue name, street address, building/hall"
                            value={formData.venueNameAddress}
                            onChange={(e) => updateField('venueNameAddress', e.target.value)}
                          />
                          {errors.venueNameAddress && (
                            <span className="field-error">{errors.venueNameAddress}</span>
                          )}
                        </div>

                        <div className="field col-4">
                          <label htmlFor="venueCityCountry" className="field-label">
                            <span>
                              City / Country<span className="req-mark">*</span>
                            </span>
                          </label>
                          <input
                            id="venueCityCountry"
                            type="text"
                            className={`control ${errors.venueCityCountry ? 'has-error' : ''}`}
                            placeholder="e.g. Lagos, Nigeria"
                            value={formData.venueCityCountry}
                            onChange={(e) => updateField('venueCityCountry', e.target.value)}
                          />
                          {errors.venueCityCountry && (
                            <span className="field-error">{errors.venueCityCountry}</span>
                          )}
                        </div>

                        <div className="field col-4">
                          <label htmlFor="venueAccess" className="field-label">
                            Venue Access
                          </label>
                          <select
                            id="venueAccess"
                            className="control"
                            value={formData.venueAccess}
                            onChange={(e) => updateField('venueAccess', e.target.value)}
                          >
                            {VENUE_ACCESS_OPTIONS.map((opt) => (
                              <option key={opt || 'empty'} value={opt}>
                                {opt || 'Select access type…'}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="field col-4">
                          <label htmlFor="estimatedAttendees" className="field-label">
                            Estimated Attendee Count
                          </label>
                          <input
                            id="estimatedAttendees"
                            type="text"
                            className="control"
                            placeholder="e.g. 25 guests"
                            value={formData.estimatedAttendees}
                            onChange={(e) => updateField('estimatedAttendees', e.target.value)}
                          />
                        </div>

                        <div className="field col-4">
                          <label htmlFor="dressCodeRules" className="field-label">
                            Dress Code / Rules
                          </label>
                          <input
                            id="dressCodeRules"
                            type="text"
                            className="control"
                            placeholder="e.g. Black tie, no flash"
                            value={formData.dressCodeRules}
                            onChange={(e) => updateField('dressCodeRules', e.target.value)}
                          />
                        </div>

                        <div className="field col-6">
                          <label htmlFor="keyPeopleInRoom" className="field-label">
                            Names / Roles of Key People in the Room
                          </label>
                          <input
                            id="keyPeopleInRoom"
                            type="text"
                            className="control"
                            placeholder="Hosts, executives, or principal guests"
                            value={formData.keyPeopleInRoom}
                            onChange={(e) => updateField('keyPeopleInRoom', e.target.value)}
                          />
                        </div>

                        <div className="field col-6">
                          <label htmlFor="otherPublicFigures" className="field-label">
                            Other Public Figures Attending
                          </label>
                          <input
                            id="otherPublicFigures"
                            type="text"
                            className="control"
                            placeholder="List any notable attendees"
                            value={formData.otherPublicFigures}
                            onChange={(e) => updateField('otherPublicFigures', e.target.value)}
                          />
                        </div>

                        <div className="field col-12">
                          <label htmlFor="securityMeasures" className="field-label">
                            Security Measures (access control, private entrance, green room)
                          </label>
                          <textarea
                            id="securityMeasures"
                            className="control"
                            style={{ minHeight: '72px' }}
                            placeholder="Describe entry privacy, security team, holding area, or green room arrangements."
                            value={formData.securityMeasures}
                            onChange={(e) => updateField('securityMeasures', e.target.value)}
                          />
                        </div>

                        <fieldset
                          className="field col-12"
                          style={{ border: 'none', padding: 0, margin: 0 }}
                        >
                          <legend className="field-label" style={{ marginBottom: '6px' }}>
                            Will minors (under 18) be present?
                          </legend>
                          <div className="segmented-group seg-2" style={{ maxWidth: '280px' }}>
                            {YES_NO_OPTIONS.map((opt) => (
                              <label key={opt} className="segment-option">
                                <input
                                  type="radio"
                                  name="minorsPresent"
                                  value={opt}
                                  checked={formData.minorsPresent === opt}
                                  onChange={() => updateField('minorsPresent', opt)}
                                />
                                <span className="segment-label">{opt}</span>
                              </label>
                            ))}
                          </div>
                        </fieldset>

                        {formData.minorsPresent === 'Yes' && (
                          <div className="col-12">
                            <label className="consent-item" style={{ background: '#fff' }}>
                              <input
                                type="checkbox"
                                checked={formData.minorsGuardianConfirmed}
                                onChange={(e) =>
                                  updateField('minorsGuardianConfirmed', e.target.checked)
                                }
                              />
                              <div className="consent-copy">
                                I confirm a parent, legal guardian, or authorized chaperone will
                                accompany any minors present.
                              </div>
                            </label>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {branches.showVirtualLogistics && (
                    <div className="col-12">
                      <div className="sub-panel">
                        <p className="sub-panel-title">Virtual / Hybrid Setup</p>
                        <div className="field col-6">
                          <label htmlFor="videoPlatform" className="field-label">
                            Video Platform
                          </label>
                          <select
                            id="videoPlatform"
                            className="control"
                            value={formData.videoPlatform}
                            onChange={(e) => updateField('videoPlatform', e.target.value)}
                          >
                            {VIDEO_PLATFORMS.map((p) => (
                              <option key={p || 'empty'} value={p}>
                                {p || 'Select platform…'}
                              </option>
                            ))}
                          </select>
                        </div>

                        <fieldset
                          className="field col-6"
                          style={{ border: 'none', padding: 0, margin: 0 }}
                        >
                          <legend className="field-label" style={{ marginBottom: '6px' }}>
                            Tech check needed beforehand?
                          </legend>
                          <div className="segmented-group seg-2">
                            {YES_NO_OPTIONS.map((opt) => (
                              <label key={opt} className="segment-option">
                                <input
                                  type="radio"
                                  name="techCheckNeeded"
                                  value={opt}
                                  checked={formData.techCheckNeeded === opt}
                                  onChange={() => updateField('techCheckNeeded', opt)}
                                />
                                <span className="segment-label">{opt}</span>
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* BRANCH D: Deliverables, Media & Usage Rights */}
            {branches.showBranchD && (
              <section className="form-section" id="branch-d">
                <div className="section-header">
                  <span className="section-number">D</span>
                  <div className="section-heading-group">
                    <h2 className="section-title">
                      Deliverables, Media &amp; Usage Rights
                      <span className="branch-tag">Branch D</span>
                    </h2>
                    <p className="section-desc">
                      Expected participation, recording, press, endorsements, and gifting.
                    </p>
                  </div>
                </div>

                <div className="field-grid">
                  <fieldset className="field col-12" style={{ border: 'none', padding: 0, margin: 0 }}>
                    <legend className="field-label" style={{ marginBottom: '8px' }}>
                      Expected Participation
                      <span className="field-optional">Select all that apply</span>
                    </legend>
                    <div className="check-grid">
                      {PARTICIPATION_OPTIONS.map((item) => {
                        const checked = formData.expectedParticipation.includes(item);
                        return (
                          <label
                            key={item}
                            className={`check-tile ${checked ? 'is-checked' : ''}`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleArrayItem('expectedParticipation', item)}
                            />
                            <span>{item}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset className="field col-12" style={{ border: 'none', padding: 0, margin: 0 }}>
                    <legend className="field-label" style={{ marginBottom: '6px' }}>
                      Will the meeting be recorded, livestreamed, or broadcast?
                    </legend>
                    <div className="segmented-group seg-auto">
                      {RECORDING_OPTIONS.map((opt) => (
                        <label key={opt} className="segment-option">
                          <input
                            type="radio"
                            name="recordingPlan"
                            value={opt}
                            checked={formData.recordingPlan === opt}
                            onChange={() => updateField('recordingPlan', opt)}
                          />
                          <span className="segment-label">{opt}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {branches.showUsageDetails && (
                    <div className="col-12">
                      <div className="sub-panel">
                        <p className="sub-panel-title">Broadcast &amp; Licensing Details</p>
                        <div className="field col-4">
                          <label htmlFor="usagePlatforms" className="field-label">
                            Platforms
                          </label>
                          <input
                            id="usagePlatforms"
                            type="text"
                            className="control"
                            placeholder="e.g. YouTube, TV, internal intranet"
                            value={formData.usagePlatforms}
                            onChange={(e) => updateField('usagePlatforms', e.target.value)}
                          />
                        </div>
                        <div className="field col-4">
                          <label htmlFor="usageDuration" className="field-label">
                            Licensing / Usage Duration
                          </label>
                          <input
                            id="usageDuration"
                            type="text"
                            className="control"
                            placeholder="e.g. 12 months, perpetuity"
                            value={formData.usageDuration}
                            onChange={(e) => updateField('usageDuration', e.target.value)}
                          />
                        </div>
                        <fieldset
                          className="field col-4"
                          style={{ border: 'none', padding: 0, margin: 0 }}
                        >
                          <legend className="field-label" style={{ marginBottom: '6px' }}>
                            Talent edit-approval rights?
                          </legend>
                          <div className="segmented-group seg-2">
                            {YES_NO_OPTIONS.map((opt) => (
                              <label key={opt} className="segment-option">
                                <input
                                  type="radio"
                                  name="talentEditApproval"
                                  value={opt}
                                  checked={formData.talentEditApproval === opt}
                                  onChange={() => updateField('talentEditApproval', opt)}
                                />
                                <span className="segment-label">{opt}</span>
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      </div>
                    </div>
                  )}

                  <fieldset className="field col-12" style={{ border: 'none', padding: 0, margin: 0 }}>
                    <legend className="field-label" style={{ marginBottom: '6px' }}>
                      Will press, photographers, or videographers be present?
                    </legend>
                    <div className="segmented-group seg-2" style={{ maxWidth: '280px' }}>
                      {YES_NO_OPTIONS.map((opt) => (
                        <label key={opt} className="segment-option">
                          <input
                            type="radio"
                            name="pressPresent"
                            value={opt}
                            checked={formData.pressPresent === opt}
                            onChange={() => updateField('pressPresent', opt)}
                          />
                          <span className="segment-label">{opt}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {formData.pressPresent === 'Yes' && (
                    <div className="field col-12">
                      <label htmlFor="pressDetails" className="field-label">
                        Outlet Names &amp; Interview / Red-Carpet Expectations
                      </label>
                      <textarea
                        id="pressDetails"
                        className="control"
                        style={{ minHeight: '72px' }}
                        placeholder="List confirmed outlets and expected press commitments."
                        value={formData.pressDetails}
                        onChange={(e) => updateField('pressDetails', e.target.value)}
                      />
                    </div>
                  )}

                  <fieldset className="field col-12" style={{ border: 'none', padding: 0, margin: 0 }}>
                    <legend className="field-label" style={{ marginBottom: '6px' }}>
                      Requesting social media posts, endorsements, or promotional usage?
                    </legend>
                    <div className="segmented-group seg-2" style={{ maxWidth: '280px' }}>
                      {YES_NO_OPTIONS.map((opt) => (
                        <label key={opt} className="segment-option">
                          <input
                            type="radio"
                            name="socialPostsRequested"
                            value={opt}
                            checked={formData.socialPostsRequested === opt}
                            onChange={() => updateField('socialPostsRequested', opt)}
                          />
                          <span className="segment-label">{opt}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {formData.socialPostsRequested === 'Yes' && (
                    <div className="col-12">
                      <div className="sub-panel">
                        <p className="sub-panel-title">Promotional Usage &amp; Endorsements</p>
                        <div className="field col-4">
                          <label htmlFor="socialDeliverables" className="field-label">
                            Deliverables
                          </label>
                          <input
                            id="socialDeliverables"
                            type="text"
                            className="control"
                            placeholder="e.g. 1 IG Reel, 2 Stories"
                            value={formData.socialDeliverables}
                            onChange={(e) => updateField('socialDeliverables', e.target.value)}
                          />
                        </div>
                        <div className="field col-4">
                          <label htmlFor="socialUsageDuration" className="field-label">
                            Usage Duration
                          </label>
                          <input
                            id="socialUsageDuration"
                            type="text"
                            className="control"
                            placeholder="e.g. 6 months paid usage"
                            value={formData.socialUsageDuration}
                            onChange={(e) => updateField('socialUsageDuration', e.target.value)}
                          />
                        </div>
                        <div className="field col-4">
                          <label htmlFor="socialExclusivity" className="field-label">
                            Category Exclusivity
                          </label>
                          <input
                            id="socialExclusivity"
                            type="text"
                            className="control"
                            placeholder="e.g. 90 days or None"
                            value={formData.socialExclusivity}
                            onChange={(e) => updateField('socialExclusivity', e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <fieldset className="field col-12" style={{ border: 'none', padding: 0, margin: 0 }}>
                    <legend className="field-label" style={{ marginBottom: '6px' }}>
                      Any gifting or product placement?
                    </legend>
                    <div className="segmented-group seg-2" style={{ maxWidth: '280px' }}>
                      {YES_NO_OPTIONS.map((opt) => (
                        <label key={opt} className="segment-option">
                          <input
                            type="radio"
                            name="giftingIncluded"
                            value={opt}
                            checked={formData.giftingIncluded === opt}
                            onChange={() => updateField('giftingIncluded', opt)}
                          />
                          <span className="segment-label">{opt}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {formData.giftingIncluded === 'Yes' && (
                    <div className="col-12">
                      <div className="sub-panel">
                        <p className="sub-panel-title">Gifting / Product Placement Details</p>
                        <div className="field col-4">
                          <label htmlFor="giftingDetails" className="field-label">
                            Item Description
                          </label>
                          <input
                            id="giftingDetails"
                            type="text"
                            className="control"
                            placeholder="What is being gifted/placed"
                            value={formData.giftingDetails}
                            onChange={(e) => updateField('giftingDetails', e.target.value)}
                          />
                        </div>
                        <div className="field col-4">
                          <label htmlFor="giftingValue" className="field-label">
                            Estimated Value
                          </label>
                          <input
                            id="giftingValue"
                            type="text"
                            className="control"
                            placeholder="e.g. $500"
                            value={formData.giftingValue}
                            onChange={(e) => updateField('giftingValue', e.target.value)}
                          />
                        </div>
                        <div className="field col-4">
                          <label htmlFor="giftingObligations" className="field-label">
                            Posting Obligations
                          </label>
                          <input
                            id="giftingObligations"
                            type="text"
                            className="control"
                            placeholder="None / Required post"
                            value={formData.giftingObligations}
                            onChange={(e) => updateField('giftingObligations', e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* BRANCH E: Budget, Travel & NDA */}
            {branches.showBranchE && (
              <section className="form-section" id="branch-e">
                <div className="section-header">
                  <span className="section-number">E</span>
                  <div className="section-heading-group">
                    <h2 className="section-title">
                      Budget, Travel &amp; NDA
                      <span className="branch-tag">Branch E</span>
                    </h2>
                    <p className="section-desc">
                      Compensation, travel expenses, and confidentiality requirements.
                    </p>
                  </div>
                </div>

                <div className="field-grid">
                  <fieldset className="field col-12" style={{ border: 'none', padding: 0, margin: 0 }}>
                    <legend className="field-label" style={{ marginBottom: '6px' }}>
                      Compensation Type
                    </legend>
                    <div className="segmented-group seg-auto">
                      {COMPENSATION_OPTIONS.map((opt) => (
                        <label key={opt} className="segment-option">
                          <input
                            type="radio"
                            name="compensationType"
                            value={opt}
                            checked={formData.compensationType === opt}
                            onChange={() => updateField('compensationType', opt)}
                          />
                          <span className="segment-label">{opt}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {formData.compensationType === 'Paid appearance' && (
                    <div className="col-12">
                      <div className="sub-panel">
                        <p className="sub-panel-title">Paid Appearance Fee Details</p>
                        <div className="field col-4">
                          <label htmlFor="budgetAmount" className="field-label">
                            Budget / Fee Offer
                          </label>
                          <input
                            id="budgetAmount"
                            type="text"
                            className="control"
                            placeholder="e.g. 25,000"
                            value={formData.budgetAmount}
                            onChange={(e) => updateField('budgetAmount', e.target.value)}
                          />
                        </div>
                        <div className="field col-4">
                          <label htmlFor="budgetCurrency" className="field-label">
                            Currency
                          </label>
                          <select
                            id="budgetCurrency"
                            className="control"
                            value={formData.budgetCurrency}
                            onChange={(e) => updateField('budgetCurrency', e.target.value)}
                          >
                            {CURRENCY_OPTIONS.map((cur) => (
                              <option key={cur} value={cur}>
                                {cur}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="field col-4">
                          <label htmlFor="budgetNegotiability" className="field-label">
                            Negotiability
                          </label>
                          <select
                            id="budgetNegotiability"
                            className="control"
                            value={formData.budgetNegotiability}
                            onChange={(e) => updateField('budgetNegotiability', e.target.value)}
                          >
                            {NEGOTIABILITY_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="field col-6">
                          <label htmlFor="paymentSchedule" className="field-label">
                            Payment Schedule
                          </label>
                          <input
                            id="paymentSchedule"
                            type="text"
                            className="control"
                            placeholder="e.g. 50% deposit on signing, 50% prior to event"
                            value={formData.paymentSchedule}
                            onChange={(e) => updateField('paymentSchedule', e.target.value)}
                          />
                        </div>
                        <div className="field col-6">
                          <label htmlFor="invoicingContact" className="field-label">
                            Invoicing Contact
                          </label>
                          <input
                            id="invoicingContact"
                            type="text"
                            className="control"
                            placeholder="Accounts payable name & email"
                            value={formData.invoicingContact}
                            onChange={(e) => updateField('invoicingContact', e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {formData.compensationType === 'Charity donation' && (
                    <div className="col-12">
                      <div className="sub-panel">
                        <p className="sub-panel-title">Charity Donation Details</p>
                        <div className="field col-6">
                          <label htmlFor="charityDonationAmount" className="field-label">
                            Proposed Donation Amount
                          </label>
                          <input
                            id="charityDonationAmount"
                            type="text"
                            className="control"
                            placeholder="e.g. 10,000"
                            value={formData.charityDonationAmount}
                            onChange={(e) => updateField('charityDonationAmount', e.target.value)}
                          />
                        </div>
                        <div className="field col-6">
                          <label htmlFor="charityDonationCurrency" className="field-label">
                            Currency
                          </label>
                          <select
                            id="charityDonationCurrency"
                            className="control"
                            value={formData.charityDonationCurrency}
                            onChange={(e) => updateField('charityDonationCurrency', e.target.value)}
                          >
                            {CURRENCY_OPTIONS.map((cur) => (
                              <option key={cur} value={cur}>
                                {cur}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {branches.showCoveredExpenses && (
                    <fieldset
                      className="field col-12"
                      style={{ border: 'none', padding: 0, margin: 0 }}
                    >
                      <legend className="field-label" style={{ marginBottom: '8px' }}>
                        Covered Expenses
                        <span className="field-optional">Select all that apply</span>
                      </legend>
                      <div className="check-grid">
                        {EXPENSE_OPTIONS.map((item) => {
                          const checked = formData.coveredExpenses.includes(item);
                          return (
                            <label
                              key={item}
                              className={`check-tile ${checked ? 'is-checked' : ''}`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleArrayItem('coveredExpenses', item)}
                              />
                              <span>{item}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}

                  {branches.showNda && (
                    <fieldset
                      className="field col-12"
                      style={{ border: 'none', padding: 0, margin: 0 }}
                    >
                      <legend className="field-label" style={{ marginBottom: '6px' }}>
                        NDA Required?
                      </legend>
                      <div className="segmented-group seg-2" style={{ maxWidth: '280px' }}>
                        {YES_NO_OPTIONS.map((opt) => (
                          <label key={opt} className="segment-option">
                            <input
                              type="radio"
                              name="ndaRequired"
                              value={opt}
                              checked={formData.ndaRequired === opt}
                              onChange={() => updateField('ndaRequired', opt)}
                            />
                            <span className="segment-label">{opt}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                </div>
              </section>
            )}

            {/* FINAL STEP: Always Shown */}
            <section className="form-section" id="step-final">
              <div className="section-header">
                <span className="section-number">✓</span>
                <div className="section-heading-group">
                  <h2 className="section-title">Final Details &amp; Declarations</h2>
                  <p className="section-desc">
                    Always shown — response timeline, optional materials, required declarations, and
                    electronic signature.
                  </p>
                </div>
              </div>

              <div className="field-grid">
                <div className="field col-4">
                  <label htmlFor="responseByDate" className="field-label">
                    When do you need a response by?
                  </label>
                  <input
                    id="responseByDate"
                    type="date"
                    className="control"
                    value={formData.responseByDate}
                    onChange={(e) => updateField('responseByDate', e.target.value)}
                  />
                </div>

                <div className="field col-4">
                  <label htmlFor="supportingLink" className="field-label">
                    <span>Supporting Materials Link</span>
                    <span className="field-optional">Optional</span>
                  </label>
                  <input
                    id="supportingLink"
                    type="url"
                    className="control"
                    placeholder="Deck, brief, or press kit URL"
                    value={formData.supportingLink}
                    onChange={(e) => updateField('supportingLink', e.target.value)}
                  />
                </div>

                <div className="field col-4">
                  <label htmlFor="referralSource" className="field-label">
                    How did you hear / referred by?
                  </label>
                  <input
                    id="referralSource"
                    type="text"
                    className="control"
                    placeholder="Name, outlet, or platform"
                    value={formData.referralSource}
                    onChange={(e) => updateField('referralSource', e.target.value)}
                  />
                </div>

                <div className="field col-12">
                  <span className="field-label">
                    Have you participated in any charity donations?
                  </span>
                  <div className="segmented-grid" style={{ maxWidth: '340px' }}>
                    {['Yes', 'No'].map((opt) => (
                      <label className="segmented-option" key={opt}>
                        <input
                          type="radio"
                          name="hasCharityDonations"
                          value={opt}
                          checked={formData.hasCharityDonations === opt}
                          onChange={(e) => updateField('hasCharityDonations', e.target.value)}
                        />
                        <span className="segmented-label">{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {formData.hasCharityDonations === 'Yes' && (
                  <div className="field col-12">
                    <label htmlFor="charityDonationsDetails" className="field-label">
                      Charity Donation Details
                      <span className="field-optional">Optional</span>
                    </label>
                    <textarea
                      id="charityDonationsDetails"
                      className="control"
                      rows={3}
                      placeholder="e.g. Charity or cause name, year, type of contribution, or approximate amount"
                      value={formData.charityDonationsDetails}
                      onChange={(e) => updateField('charityDonationsDetails', e.target.value)}
                    />
                  </div>
                )}

                <div className="field col-12">
                  <span className="field-label">
                    <span>Supporting Materials Upload</span>
                    <span className="field-optional">Optional file</span>
                  </span>
                  <div className="file-box">
                    <label className="file-box-label">
                      <Upload size={14} />
                      <span>Choose file</span>
                      <input
                        type="file"
                        onChange={(e) => handleFilePicked('supportingFileName', e)}
                      />
                    </label>
                    <span className="file-box-name">
                      {formData.supportingFileName || 'No file attached'}
                    </span>
                    {formData.supportingFileName && (
                      <button
                        type="button"
                        className="meta-icon-btn no-print"
                        aria-label="Remove supporting file"
                        onClick={() => {
                          delete filesRef.current.supportingFileName;
                          updateField('supportingFileName', '');
                        }}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="col-12" style={{ marginTop: '6px' }}>
                  <div className="field-label" style={{ marginBottom: '8px' }}>
                    <span>
                      Required Declarations<span className="req-mark">*</span>
                    </span>
                  </div>
                  <div className="consent-stack">
                    <label
                      className={`consent-item ${errors.declAccurate ? 'has-error' : ''}`}
                      id="field-declAccurate"
                    >
                      <input
                        id="declAccurate"
                        type="checkbox"
                        checked={formData.declAccurate}
                        onChange={(e) => updateField('declAccurate', e.target.checked)}
                      />
                      <div className="consent-copy">
                        I confirm the information provided is accurate and I am authorized to make
                        this request.<span className="req-mark">*</span>
                        {errors.declAccurate && (
                          <span className="field-error" style={{ marginTop: '4px' }}>
                            {errors.declAccurate}
                          </span>
                        )}
                      </div>
                    </label>

                    <label
                      className={`consent-item ${errors.declNoGuarantee ? 'has-error' : ''}`}
                      id="field-declNoGuarantee"
                    >
                      <input
                        id="declNoGuarantee"
                        type="checkbox"
                        checked={formData.declNoGuarantee}
                        onChange={(e) => updateField('declNoGuarantee', e.target.checked)}
                      />
                      <div className="consent-copy">
                        I understand submitting this form does not guarantee availability,
                        acceptance, or a confirmed booking.<span className="req-mark">*</span>
                        {errors.declNoGuarantee && (
                          <span className="field-error" style={{ marginTop: '4px' }}>
                            {errors.declNoGuarantee}
                          </span>
                        )}
                      </div>
                    </label>

                    <label
                      className={`consent-item ${errors.declPrivacyBoundaries ? 'has-error' : ''}`}
                      id="field-declPrivacyBoundaries"
                    >
                      <input
                        id="declPrivacyBoundaries"
                        type="checkbox"
                        checked={formData.declPrivacyBoundaries}
                        onChange={(e) => updateField('declPrivacyBoundaries', e.target.checked)}
                      />
                      <div className="consent-copy">
                        I agree to respect the talent&apos;s privacy, security protocols, and
                        agreed boundaries.<span className="req-mark">*</span>
                        {errors.declPrivacyBoundaries && (
                          <span className="field-error" style={{ marginTop: '4px' }}>
                            {errors.declPrivacyBoundaries}
                          </span>
                        )}
                      </div>
                    </label>

                    <label
                      className={`consent-item ${errors.declConsentStorage ? 'has-error' : ''}`}
                      id="field-declConsentStorage"
                    >
                      <input
                        id="declConsentStorage"
                        type="checkbox"
                        checked={formData.declConsentStorage}
                        onChange={(e) => updateField('declConsentStorage', e.target.checked)}
                      />
                      <div className="consent-copy">
                        I consent to my information being reviewed and stored to evaluate this
                        request.<span className="req-mark">*</span>
                        <span>
                          Your data stays strictly in your browser until you choose to export or
                          print it.
                        </span>
                        {errors.declConsentStorage && (
                          <span className="field-error" style={{ marginTop: '4px' }}>
                            {errors.declConsentStorage}
                          </span>
                        )}
                      </div>
                    </label>
                  </div>
                </div>

                <div className="col-12">
                  <SignaturePad
                    key={formSessionKey}
                    mode={formData.signatureMode}
                    typedValue={formData.signatureTyped}
                    dataUrl={formData.signatureDataUrl}
                    signedDate={formData.signedDate}
                    suggestedName={formData.fullName.trim()}
                    error={errors.signatureDataUrl}
                    onChange={patchFields}
                  />
                </div>

                <div className="field col-6">
                  <label htmlFor="signedDate" className="field-label">
                    Date Signed
                  </label>
                  <input
                    id="signedDate"
                    type="date"
                    className="control"
                    value={formData.signedDate}
                    onChange={(e) => updateField('signedDate', e.target.value)}
                  />
                </div>

                <div className="field col-6">
                  <span className="field-label">Submitted By</span>
                  <div
                    className="control"
                    style={{
                      background: 'var(--bg-subtle)',
                      color: formData.fullName.trim()
                        ? 'var(--ink-primary)'
                        : 'var(--ink-placeholder)',
                    }}
                  >
                    {formData.fullName.trim() || DEFAULT_CLIENT_NAME}
                  </div>
                </div>
              </div>
            </section>

            {/* Print-only document footer */}
            <div className="print-only print-doc-footer">
              <span>Meeting Union Intake Form · Ref {formData.referenceId}</span>
              <span>Date: {formData.signedDate}</span>
            </div>
          </div>

          {/* Bottom Action Footer */}
          <div className="doc-footer no-print">
            <div className="doc-footer-left">
              {confirmingReset ? (
                <div className="confirm-reset-inline" role="alert">
                  <span>Clear all fields?</span>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleReset}
                  >
                    Yes, clear
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setConfirmingReset(false)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setConfirmingReset(true)}
                >
                  <RotateCcw size={15} />
                  Clear Form
                </button>
              )}
            </div>

            <div className="doc-footer-right">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => stepSection(-1)}
                disabled={navSections.findIndex((s) => s.id === activeSection) <= 0}
              >
                <ChevronLeft size={15} />
                Prev
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => stepSection(1)}
                disabled={
                  navSections.findIndex((s) => s.id === activeSection) >=
                  navSections.length - 1
                }
              >
                Next
                <ChevronRight size={15} />
              </button>
              <button type="button" className="btn btn-secondary" onClick={handlePrint}>
                <Printer size={15} />
                Print / Save PDF
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={isSubmitting}
              >
                <Check size={16} strokeWidth={2.4} />
                {isSubmitting ? 'Sending…' : 'Submit & Save Entry'}
              </button>
            </div>
          </div>
        </form>
      </main>

      {/* Saved Entries Slide-Over Drawer */}
      <SavedEntriesDrawer
        isOpen={drawerOpen}
        entries={submissions}
        onClose={() => setDrawerOpen(false)}
        onLoadEntry={handleLoadEntry}
        onDeleteEntry={handleDeleteEntry}
        onExportEntryJson={(entry) => {
          const filename = exportEntriesToJSON([entry], entry.referenceId || 'intake-request');
          showToast(`Downloaded ${filename}`);
        }}
        onExportEntryCsv={(entry) => {
          const filename = exportEntriesToCSV([entry], entry.referenceId || 'intake-request');
          showToast(`Downloaded ${filename}`);
        }}
        onExportAllJson={() => {
          const filename = exportEntriesToJSON(submissions, 'intake-requests-all');
          showToast(`Downloaded ${filename}`);
        }}
        onExportAllCsv={() => {
          const filename = exportEntriesToCSV(submissions, 'intake-requests-all');
          showToast(`Downloaded ${filename}`);
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`toast no-print ${toast.tone === 'error' ? 'is-error' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast.tone === 'error' ? (
            <AlertCircle size={16} />
          ) : (
            <CheckCircle2 size={16} />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
