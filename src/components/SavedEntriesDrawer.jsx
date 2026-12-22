import { useEffect } from 'react';
import {
  FileJson,
  FileSpreadsheet,
  FolderOpen,
  Inbox,
  Trash2,
  X,
} from 'lucide-react';
import { formatDisplayDate } from '../utils/storage';

export default function SavedEntriesDrawer({
  isOpen,
  entries,
  onClose,
  onLoadEntry,
  onDeleteEntry,
  onExportEntryJson,
  onExportEntryCsv,
  onExportAllJson,
  onExportAllCsv,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      <div className="drawer-backdrop no-print" onClick={onClose} />
      <aside
        className="drawer-panel no-print"
        role="dialog"
        aria-modal="true"
        aria-label="Saved intake submissions"
      >
        <div className="drawer-header">
          <div>
            <h2 className="drawer-title">Saved Submissions</h2>
            <p className="drawer-subtitle">
              {entries.length === 0
                ? 'Stored locally in this browser'
                : `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} stored locally`}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close saved submissions drawer"
          >
            <X size={18} />
          </button>
        </div>

        {entries.length > 0 && (
          <div className="drawer-bulk-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onExportAllCsv}
            >
              <FileSpreadsheet size={14} />
              Export All CSV
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onExportAllJson}
            >
              <FileJson size={14} />
              Export All JSON
            </button>
          </div>
        )}

        <div className="drawer-body">
          {entries.length === 0 ? (
            <div className="drawer-empty">
              <Inbox size={36} strokeWidth={1.5} />
              <p style={{ margin: '4px 0 6px', fontWeight: 600, color: 'var(--ink-primary)' }}>
                No submitted forms yet
              </p>
              <p style={{ margin: 0, maxWidth: '280px' }}>
                Complete the required fields and click <strong>Submit &amp; Save Entry</strong> to
                keep a copy here for later export or review.
              </p>
            </div>
          ) : (
            entries.map((entry) => {
              const fullName =
                entry.fullName ||
                `${entry.firstName || ''} ${entry.lastName || ''}`.trim() ||
                'Unnamed Requester';
              return (
                <article className="entry-card" key={entry.id}>
                  <div className="entry-head">
                    <div>
                      <h3 className="entry-name">{fullName}</h3>
                      <div className="entry-ref">{entry.referenceId}</div>
                    </div>
                    <span className="entry-meta" style={{ textAlign: 'right' }}>
                      {formatDisplayDate(entry.submittedAt)}
                    </span>
                  </div>

                  <div className="entry-meta">
                    <div>{entry.email || 'No email'}</div>
                    {entry.orgName && <div>{entry.orgName}</div>}
                    {entry.requestType && (
                      <div style={{ marginTop: '4px', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                        {entry.requestType}
                      </div>
                    )}
                  </div>

                  {entry.signatureDataUrl && (
                    <img
                      src={entry.signatureDataUrl}
                      alt={`Signature of ${fullName}`}
                      className="entry-sig-thumb"
                    />
                  )}

                  <div className="entry-actions">
                    <div className="entry-actions-left">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onLoadEntry(entry)}
                      >
                        <FolderOpen size={13} />
                        Load
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onExportEntryCsv(entry)}
                        title="Download this entry as CSV"
                      >
                        <FileSpreadsheet size={13} />
                        CSV
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onExportEntryJson(entry)}
                        title="Download this entry as JSON"
                      >
                        <FileJson size={13} />
                        JSON
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete submission from ${fullName}`}
                      title="Delete entry"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
