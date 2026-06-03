import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type Link } from '../api';

const CATEGORY_COLORS: Record<string, string> = {
  tecnología: 'bg-blue-900/50 text-blue-300 border-blue-700',
  programación: 'bg-cyan-900/50 text-cyan-300 border-cyan-700',
  diseño: 'bg-pink-900/50 text-pink-300 border-pink-700',
  ciencia: 'bg-green-900/50 text-green-300 border-green-700',
  negocios: 'bg-yellow-900/50 text-yellow-300 border-yellow-700',
  educación: 'bg-orange-900/50 text-orange-300 border-orange-700',
  noticias: 'bg-red-900/50 text-red-300 border-red-700',
  entretenimiento: 'bg-purple-900/50 text-purple-300 border-purple-700',
  salud: 'bg-emerald-900/50 text-emerald-300 border-emerald-700',
};

function categoryColor(category: string) {
  const key = category.toLowerCase();
  return CATEGORY_COLORS[key] ?? 'bg-slate-800 text-slate-300 border-slate-600';
}

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" strokeWidth="4" stroke="currentColor" fill="none" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  );
}

function LinkCard({ link, onDelete }: { link: Link; onDelete: (id: number) => void }) {
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.deleteLink(link.id);
      onDelete(link.id);
    } catch {
      setDeleting(false);
    }
  }

  const domain = (() => {
    try { return new URL(link.url).hostname; } catch { return link.url; }
  })();

  return (
    <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-md transition-shadow hover:shadow-violet-900/20">
      <div className="mb-3 flex items-start justify-between gap-2">
        <span
          className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${categoryColor(link.category)}`}
        >
          {link.category}
        </span>
        <button
          onClick={handleDelete}
          disabled={deleting}
          title="Eliminar"
          className="ml-auto shrink-0 rounded-lg p-1 text-slate-500 transition-colors hover:bg-red-950/50 hover:text-red-400 disabled:opacity-50"
        >
          {deleting ? (
            <Spinner />
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          )}
        </button>
      </div>

      <h3 className="mb-1 text-sm font-semibold leading-snug text-slate-100 line-clamp-2">
        {link.title}
      </h3>
      <p className="mb-4 flex-1 text-xs leading-relaxed text-slate-400 line-clamp-3">
        {link.summary}
      </p>

      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto flex items-center gap-1 truncate text-xs text-violet-400 hover:text-violet-300"
      >
        <svg className="h-3 w-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
        </svg>
        <span className="truncate">{domain}</span>
      </a>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const email = localStorage.getItem('userEmail') ?? '';

  const [links, setLinks] = useState<Link[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [url, setUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    api.getLinks()
      .then(setLinks)
      .catch(() => {})
      .finally(() => setLoadingLinks(false));
  }, []);

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
    navigate('/login');
  }

  async function handleAnalyze(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setAnalyzeError('');
    setAnalyzing(true);
    try {
      const newLink = await api.analyzeLink(url.trim());
      setLinks((prev) => [newLink, ...prev]);
      setUrl('');
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Error al analizar el link');
    } finally {
      setAnalyzing(false);
    }
  }

  function handleDelete(id: number) {
    setLinks((prev) => prev.filter((l) => l.id !== id));
  }

  const categories = Array.from(new Set(links.map((l) => l.category))).sort();
  const filtered = activeCategory ? links.filter((l) => l.category === activeCategory) : links;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <span className="text-lg font-semibold tracking-tight text-slate-100">
            Link<span className="text-violet-400">Vault</span>
          </span>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-400 sm:block">{email}</span>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* URL input */}
        <section className="mb-8">
          <form onSubmit={handleAnalyze} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://ejemplo.com/articulo"
              className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
            />
            <button
              type="submit"
              disabled={analyzing}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {analyzing && <Spinner />}
              {analyzing ? 'Analizando…' : 'Analizar y guardar'}
            </button>
          </form>
          {analyzeError && (
            <p className="mt-2 text-sm text-red-400">{analyzeError}</p>
          )}
        </section>

        {/* Category filter */}
        {categories.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            <button
              onClick={() => setActiveCategory(null)}
              className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                activeCategory === null
                  ? 'border-violet-500 bg-violet-600/20 text-violet-300'
                  : 'border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300'
              }`}
            >
              Todos ({links.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat === activeCategory ? null : cat)}
                className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  activeCategory === cat
                    ? 'border-violet-500 bg-violet-600/20 text-violet-300'
                    : 'border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300'
                }`}
              >
                {cat} ({links.filter((l) => l.category === cat).length})
              </button>
            ))}
          </div>
        )}

        {/* Links grid */}
        {loadingLinks ? (
          <div className="flex items-center justify-center py-20">
            <Spinner />
            <span className="ml-2 text-sm text-slate-400">Cargando links…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <svg className="mb-3 h-10 w-10 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
            </svg>
            <p className="text-sm text-slate-500">
              {links.length === 0
                ? 'Aún no tienes links guardados. ¡Pega una URL arriba!'
                : 'No hay links en esta categoría.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((link) => (
              <LinkCard key={link.id} link={link} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
