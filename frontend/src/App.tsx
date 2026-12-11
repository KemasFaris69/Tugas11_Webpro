
import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

import AiTaskGenerator from './components/AiTaskGenerator';

type Task = {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
};

type TaskDraft = {
  title: string;
  description: string;
};

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function App() {
  const [token, setToken] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  // API Request dan JWT Authentication

  async function request(
    path: string,
    options: RequestInit = {},
    auth = token,
  ) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
        ...options.headers,
      },
    });

    const body = await response.json().catch(() => ({}));

    if (response.status === 401 && auth) {
      setToken('');
      setTasks([]);
      throw new Error('Sesi berakhir, silakan login kembali.');
    }

    if (!response.ok) {
      let errorMessage = body.message || `HTTP ${response.status}`;

      if (response.status === 429) {
        errorMessage = 'Terlalu banyak percobaan. Coba lagi dalam satu menit.';
      } else if (Array.isArray(body.message)) {
        errorMessage = body.message.join(', ');
      }

      throw new Error(errorMessage);
    }

    return body;
  }

  // Load Tasks

  async function load(auth = token) {
    try {
      setTasks(await request('/tasks', {}, auth));
    } catch (loadError) {
      setError((loadError as Error).message);
    }
  }

  useEffect(() => {
    if (token) {
      void load(token);
    }
  }, [token]);

  // Login dan Register

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');

    try {
      if (mode === 'register') {
        await request(
          '/auth/register',
          {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          },
          '',
        );

        setMode('login');
        setNotice('Registrasi berhasil. Silakan login.');
      } else {
        const result = await request(
          '/auth/login',
          {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          },
          '',
        );

        setToken(result.accessToken);
        setPassword('');
      }
    } catch (authError) {
      setError((authError as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Create Task Manual

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setError('');

    try {
      await request('/tasks', {
        method: 'POST',
        body: JSON.stringify({ title, description }),
      });

      setTitle('');
      setDescription('');
      await load();
    } catch (addError) {
      setError((addError as Error).message);
    }
  }

  // ==================================
  // AI TASK GENERATOR - TUGAS 13
  // ==================================

  async function generateAiTask(
    text: string,
  ): Promise<TaskDraft> {
    const result = await request('/ai/generate-task', {
      method: 'POST',
      body: JSON.stringify({
        text: text.trim(),
      }),
    });

    if (
      typeof result.title !== 'string' ||
      typeof result.description !== 'string'
    ) {
      throw Error('Format respons AI tidak valid.');
    }

    return {
      title: result.title,
      description: result.description,
    };
  }

  // Human-in-the-loop
  // Hanya menyimpan setelah pengguna menekan Save Task

  async function saveAiTask(
    draft: TaskDraft,
  ): Promise<void> {
    setError('');

    if (!draft.title.trim()) {
      throw Error('Judul tugas tidak boleh kosong.');
    }

    await request('/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title: draft.title.trim(),
        description: draft.description.trim(),
      }),
    });

    await load();
  }

  // Update Task Status

  async function toggle(task: Task) {
    try {
      await request(`/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          completed: !task.completed,
        }),
      });

      await load();
    } catch (toggleError) {
      setError((toggleError as Error).message);
    }
  }

  // Edit Task

 async function edit(task: Task) {
  setError('');

  const newTitle = window.prompt(
    'Ubah judul tugas:',
    task.title,
  );

  if (newTitle === null) return;

  if (!newTitle.trim() || newTitle.trim().length > 120) {
    setError('Judul harus berisi 1-120 karakter.');
    return;
  }

  const newDescription = window.prompt(
    'Ubah deskripsi tugas:',
    task.description ?? '',
  );

  if (newDescription === null) return;

  if (newDescription.length > 1000) {
    setError('Deskripsi maksimal 1000 karakter.');
    return;
  }

  try {
    await request(`/tasks/${task.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: newTitle.trim(),
        description: newDescription.trim(),
      }),
    });

    await load();
  } catch (editError) {
    setError((editError as Error).message);
  }
}
  // Delete Task

  async function remove(task: Task) {
    if (!confirm('Hapus tugas ini?')) return;

    try {
      await request(`/tasks/${task.id}`, {
        method: 'DELETE',
      });

      await load();
    } catch (removeError) {
      setError((removeError as Error).message);
    }
  }

  // Logout

  function logout() {
    setToken('');
    setTasks([]);
    setEmail('');
    setPassword('');
    setTitle('');
    setDescription('');
    setError('');
    setNotice('');
  }

  function switchMode() {
    setMode(mode === 'login' ? 'register' : 'login');
    setError('');
    setNotice('');
  }

  return (
    <div className="page">
      <header className="top">
        <div className="brand">
          <ShieldCheck size={26} />
          SecureTask
        </div>

        {token && (
          <button className="logout" onClick={logout}>
            <LogOut size={16} />
            Logout
          </button>
        )}
      </header>

      <main>
        {!token ? (
          <section className="auth card">
            <div className="eyebrow">
              JWT AUTH • NESTJS • POSTGRESQL
            </div>

            <h1>
              {mode === 'login'
                ? 'Selamat datang'
                : 'Buat akun baru'}
            </h1>

            <p className="muted">
              Kelola tugas pribadi dengan aman.
            </p>

            <form onSubmit={submitAuth}>
              <label>
                Email{' '}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  placeholder="nama@email.com"
                />
              </label>

              <label>
                Password{' '}
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Minimal 8 karakter"
                />
              </label>

              <button
                className="primary"
                disabled={busy}
              >
                {busy
                  ? 'Memproses...'
                  : mode === 'login'
                    ? 'Masuk'
                    : 'Daftar'}
              </button>
            </form>

            <p className="switch">
              {mode === 'login'
                ? 'Belum punya akun?'
                : 'Sudah punya akun?'}{' '}

              <button onClick={switchMode}>
                {mode === 'login'
                  ? 'Registrasi'
                  : 'Login'}
              </button>
            </p>

            {notice && (
              <div className="notice">{notice}</div>
            )}

            {error && (
              <div className="error">{error}</div>
            )}
          </section>
        ) : (
          <section className="dashboard">
            <div className="heading">
              <div>
                <div className="eyebrow">
                  DASHBOARD
                </div>

                <h1>Tugas Saya</h1>

                <p className="muted">
                  {
                    tasks.filter(
                      (task) => task.completed,
                    ).length
                  }{' '}
                  dari {tasks.length} tugas selesai
                </p>
              </div>
            </div>

            {/* AI TASK GENERATOR - TUGAS 13 */}

            <AiTaskGenerator
              onGenerate={generateAiTask}
              onSave={saveAiTask}
            />

            {/* MANUAL TASK FORM */}

            <form
              className="add card"
              onSubmit={add}
            >
              <label>
                Judul tugas{' '}
                <input
                  required
                  maxLength={120}
                  value={title}
                  onChange={(event) =>
                    setTitle(event.target.value)
                  }
                  placeholder="Contoh: Kerjakan tugas PPW"
                />
              </label>

              <label>
                Deskripsi (opsional){' '}
                <input
                  maxLength={1000}
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  placeholder="Detail tugas..."
                />
              </label>

              <button type="submit" className="primary">
                <Plus size={18} />
                Tambah tugas
              </button>
            </form>

            {error && (
              <div className="error">{error}</div>
            )}

            {/* TASK LIST */}

            <div className="tasklist">
              {tasks.length === 0 ? (
                <div className="empty card">
                  Belum ada tugas.
                  Tambahkan tugas pertamamu!
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    className="task card"
                    key={task.id}
                  >
                    <button
                      className="toggle"
                      onClick={() => toggle(task)}
                      aria-label="Ubah status"
                    >
                      {task.completed ? (
                        <CheckCircle2 color="#168b70" />
                      ) : (
                        <Circle color="#8291a7" />
                      )}
                    </button>

                    <div className="tasktext">
                      <strong
                        className={
                          task.completed ? 'done' : ''
                        }
                      >
                        {task.title}
                      </strong>

                      {task.description && (
                        <p className="muted">
                          {task.description}
                        </p>
                      )}
                    </div>

                    <button
                      className="iconbtn"
                      onClick={() => edit(task)}
                      aria-label="Edit"
                    >
                      <Pencil size={18} />
                    </button>

                    <button
                      className="iconbtn"
                      onClick={() => remove(task)}
                      aria-label="Hapus"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
