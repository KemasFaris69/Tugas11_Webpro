
import { useState } from 'react';
import { Sparkles, Save, X } from 'lucide-react';

type TaskDraft = {
  title: string;
  description: string;
};

type Props = Readonly<{
  onGenerate: (text: string) => Promise<TaskDraft>;
  onSave: (draft: TaskDraft) => Promise<void>;
}>;

export default function AiTaskGenerator({
  onGenerate,
  onSave,
}: Props) {
  const [text, setText] = useState('');
  const [draft, setDraft] = useState<TaskDraft | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function generate() {
    if (!text.trim()) {
      setError('Masukkan instruksi tugas terlebih dahulu.');
      return;
    }

    setGenerating(true);
    setError('');
    setNotice('');
    setDraft(null);

    try {
      const result = await onGenerate(text.trim());
      setDraft(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    if (!draft?.title?.trim()) {
      setError('Judul tugas tidak boleh kosong.');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await onSave({
        title: draft.title.trim(),
        description: draft.description.trim(),
      });

      setDraft(null);
      setText('');
      setNotice('Draf AI berhasil disimpan sebagai tugas.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function cancel() {
    setDraft(null);
    setError('');
    setNotice('Draf dibatalkan dan tidak disimpan.');
  }

  return (
    <section className="ai-generator card">
      <div className="ai-heading">
        <Sparkles size={24} />
        <h2>AI Task Generator</h2>
      </div>

      <p className="muted">
        Gunakan AI untuk membuat draf tugas secara otomatis.
      </p>

      <label>
        <span>Instruksi tugas</span>
        <textarea
          rows={3}
          maxLength={2000}
          value={text}
          disabled={generating || saving}
          onChange={(event) => setText(event.target.value)}
          placeholder="Contoh: Buat tugas belajar database sebelum Jumat"
        />
      </label>

      <button
        type="button"
        className="primary"
        onClick={generate}
        disabled={generating || saving || !text.trim()}
      >
        <Sparkles size={18} />
        {generating ? 'Generating...' : 'Generate with AI'}
      </button>

      {draft && (
        <div className="ai-draft">
          <h3>Review AI Draft</h3>

          <p className="muted">
            Periksa dan edit draf sebelum menyimpannya.
            AI tidak menyimpan tugas secara otomatis.
          </p>

          <label>
            <span>Judul tugas</span>
            <input
              value={draft.title}
              maxLength={120}
              disabled={saving}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  title: event.target.value,
                })
              }
            />
          </label>

          <label>
            <span>Deskripsi tugas</span>
            <textarea
              rows={4}
              value={draft.description}
              maxLength={1000}
              disabled={saving}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  description: event.target.value,
                })
              }
            />
          </label>

          <div className="ai-actions">
            <button
              type="button"
              className="ai-cancel"
              disabled={saving}
              onClick={cancel}
            >
              <X size={18} />
              Cancel
            </button>

            <button
              type="button"
              className="primary"
              disabled={saving || !draft.title.trim()}
              onClick={save}
            >
              <Save size={18} />
              {saving ? 'Menyimpan...' : 'Save Task'}
            </button>
          </div>
        </div>
      )}

      {error && <div className="error">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
    </section>
  );
}
