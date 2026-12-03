import { useMemo, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { Upload, ChevronDown, CheckCircle2, AlertTriangle } from 'lucide-react';
import { BACKEND_URL } from '@/lib/env';

/**
 * Bulk-import attendees for the selected event.
 *
 * Paste rows straight from Excel / Google Sheets (tab-separated) or CSV
 * (comma-separated), one attendee per line:
 *
 *   Full Name, Email, Phone, Gender, Archdeaconry
 *
 * Only the name is required. Unique IDs are generated automatically and
 * duplicates are skipped (never guessed) — the backend reports exactly what
 * was added and what was skipped, row by row.
 */
function parseRows(raw) {
  const lines = String(raw || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const rows = [];
  for (const line of lines) {
    const cells = line.includes('\t') ? line.split('\t') : line.split(',');
    const [fullName = '', email = '', phone = '', gender = '', archdeaconry = ''] = cells.map((c) => c.trim());
    if (!fullName) continue;
    rows.push({ fullName, email, phone, gender, archdeaconry });
  }
  // Drop a header row if the user pasted one.
  if (rows.length > 0 && /^(full[\s_-]?name|name)$/i.test(rows[0].fullName)) {
    rows.shift();
  }
  return rows;
}

export default function AttendeeImport({ selectedEvent, onImported }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const parsed = useMemo(() => parseRows(text), [text]);

  const handleImport = async () => {
    if (!selectedEvent) {
      toast.error('Select an event first');
      return;
    }
    if (parsed.length === 0) {
      toast.error('Nothing to import — paste rows first');
      return;
    }
    setBusy(true);
    try {
      const res = await axios.post(
        `${BACKEND_URL}/api/registrationUnit/attendees/import`,
        { eventTitle: selectedEvent, rows: parsed },
        { timeout: 60000 }
      );
      setResult(res.data || {});
      toast.success(res.data?.message || 'Import complete');
      onImported?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border mb-6">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-2 px-4 py-3 text-sm font-semibold text-gray-700 hover:text-gray-900"
      >
        <Upload className="w-4 h-4 text-indigo-600" />
        Import attendees (paste from Excel / CSV)
        <span className="text-xs font-normal text-gray-400">— bulk-add the registration list for {selectedEvent || 'the selected event'}</span>
        <ChevronDown className={`w-4 h-4 ml-auto transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3">
          <div className="text-xs text-gray-500 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2">
            One attendee per line — <span className="font-mono">Full Name, Email, Phone, Gender, Archdeaconry</span>.
            Only the <span className="font-semibold">name</span> is required. Copy straight from Excel/Google Sheets —
            unique IDs are generated automatically and duplicates are skipped (never guessed).
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            spellCheck={false}
            placeholder={'Grace Osei, grace@example.com, 08012345678, female, Ikeja\nChinedu Ibe, chinedu@example.com, 08087654321, male, Surulere\nTest Duplicate'}
            className="w-full font-mono text-xs border rounded-lg p-3 focus:ring-2 focus:ring-indigo-400 focus:border-transparent outline-none"
          />

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleImport}
              disabled={busy || parsed.length === 0}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white ${
                busy || parsed.length === 0 ? 'bg-gray-300 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              <Upload className="w-4 h-4" />
              {busy ? 'Importing…' : `Import ${parsed.length} attendee(s)`}
            </button>
            {parsed.length > 0 && (
              <span className="text-xs text-gray-500">
                {parsed.length} row{parsed.length === 1 ? '' : 's'} ready for{' '}
                <span className="font-medium">{selectedEvent || '— select an event —'}</span>
              </span>
            )}
          </div>

          {result && (
            <div className="border rounded-lg p-3 space-y-2 text-sm">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle2 className="w-4 h-4" />
                <span className="font-medium">{result.message}</span>
              </div>
              {result.imported?.length > 0 && (
                <div className="text-xs text-gray-600">
                  <span className="font-medium text-gray-800">Added:</span>{' '}
                  {result.imported.map((r) => `${r.fullName} (${r.uniqueId})`).join(', ')}
                </div>
              )}
              {result.skipped?.length > 0 && (
                <div className="text-xs text-amber-700">
                  <div className="flex items-center gap-1 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5" /> Skipped {result.skipped.length}:
                  </div>
                  <ul className="list-disc list-inside mt-1 space-y-0.5">
                    {result.skipped.slice(0, 10).map((s, i) => (
                      <li key={i}>
                        Row {s.row}
                        {s.name ? ` — ${s.name}` : ''}: {s.reason}
                      </li>
                    ))}
                    {result.skipped.length > 10 && <li>…and {result.skipped.length - 10} more</li>}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}