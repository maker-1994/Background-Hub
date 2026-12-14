import React, { useMemo, useState } from 'react';
import { Bookmark, MonitorPlay, Pencil, Search, Sparkles } from 'lucide-react';
import { DesignStage } from '../components/DesignStage';
import { useStudio } from '../context/StudioContext';
import { CATEGORY_SUBCATEGORIES, TEMPLATE_LIBRARY } from '../data/templates';
import type { DesignCategoryGroup } from '../types/studio';

const FAV_STORAGE_KEY = 'event_studio_fav_templates_v1';

function loadFavTemplates(): string[] {
  try {
    const raw = localStorage.getItem(FAV_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const TemplateLibraryView: React.FC = () => {
  const { loadTemplateIntoNewProject, setActiveMenu, setPresentationOpen, setPresentationStageMode } =
    useStudio();

  const [groupFilter, setGroupFilter] = useState<'Semua' | DesignCategoryGroup>('Semua');
  const [subFilter, setSubFilter] = useState<string>('Semua');
  const [toneFilter, setToneFilter] = useState<'Semua' | 'dark' | 'light'>('Semua');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlyAnimatedText, setOnlyAnimatedText] = useState(false);
  const [previewMotion, setPreviewMotion] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => loadFavTemplates());
  const [search, setSearch] = useState('');

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const availableSubcategories = useMemo(() => {
    if (groupFilter === 'Semua') {
      return [
        ...CATEGORY_SUBCATEGORIES['Acara Formal'],
        ...CATEGORY_SUBCATEGORIES['Acara Nonformal'],
        ...CATEGORY_SUBCATEGORIES['Desain Khusus'],
      ];
    }
    return CATEGORY_SUBCATEGORIES[groupFilter];
  }, [groupFilter]);

  const filtered = useMemo(() => {
    return TEMPLATE_LIBRARY.filter((tpl) => {
      if (groupFilter !== 'Semua' && tpl.category !== groupFilter) return false;
      if (subFilter !== 'Semua' && tpl.subCategory !== subFilter) return false;
      if (toneFilter !== 'Semua' && (tpl.tone || 'dark') !== toneFilter) return false;
      if (onlyFavorites && !favorites.includes(tpl.id)) return false;
      if (
        onlyAnimatedText &&
        !tpl.elements.some(
          (el) =>
            (el.textEffect && el.textEffect !== 'none') ||
            (el.textAnimation && el.textAnimation !== 'none')
        )
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          tpl.name.toLowerCase().includes(q) ||
          tpl.subCategory.toLowerCase().includes(q) ||
          tpl.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [groupFilter, subFilter, toneFilter, onlyFavorites, onlyAnimatedText, favorites, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Perpustakaan Template Desain
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono-tabular font-semibold text-indigo-600 dark:text-indigo-400">
              {TEMPLATE_LIBRARY.length}
            </span>{' '}
            template siap pakai untuk Acara Formal, Nonformal, dan Desain Khusus (Stage Gelap & Stage Terang).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari template atau acara..."
              className="w-56 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={subFilter}
            onChange={(e) => setSubFilter(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="Semua">Semua Sub-Kategori</option>
            {availableSubcategories.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          <select
            value={toneFilter}
            onChange={(e) => setToneFilter(e.target.value as 'Semua' | 'dark' | 'light')}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="Semua">Semua Tema Kanvas</option>
            <option value="dark">Stage Gelap</option>
            <option value="light">Stage Terang</option>
          </select>
        </div>
      </div>

      {/* Category Tabs & Quick Filter Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-1 w-fit">
            {(['Semua', 'Acara Formal', 'Acara Nonformal', 'Desain Khusus'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setGroupFilter(cat);
                  setSubFilter('Semua');
                }}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  groupFilter === cat
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPreviewMotion((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap ${
              previewMotion
                ? 'border-indigo-500 bg-indigo-600/15 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {previewMotion ? 'Animasi Aktif' : 'Preview Animasi'}
          </button>

          <button
            type="button"
            onClick={() => setOnlyAnimatedText((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap ${
              onlyAnimatedText
                ? 'border-indigo-500 bg-indigo-600/15 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
            }`}
          >
            Efek & Animasi Teks
          </button>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap ${
              onlyFavorites
                ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Favorit ({favorites.length})
          </button>
        </div>

        <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
          Menampilkan {filtered.length} dari {TEMPLATE_LIBRARY.length} template
        </span>
      </div>

      {/* Template Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          Tidak ada template yang cocok dengan pencarian atau filter Anda.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tpl) => {
            const isFav = favorites.includes(tpl.id);
            const previewProject = {
              id: tpl.id,
              name: tpl.name,
              category: tpl.category,
              subCategory: tpl.subCategory,
              aspectRatio: '16:9' as const,
              width: 1920,
              height: 1080,
              background: tpl.background,
              elements: tpl.elements,
              animation: { ...tpl.animation, playing: previewMotion },
              createdAt: '',
              updatedAt: '',
            };
            return (
              <div
                key={tpl.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] transition-colors hover:border-indigo-500/50"
              >
                <div className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/80 bg-black">
                  <DesignStage project={previewProject} className="w-full" />
                  <button
                    type="button"
                    onClick={() => toggleFavorite(tpl.id)}
                    title={isFav ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
                    aria-label={isFav ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
                    className={`absolute top-2.5 right-2.5 rounded-lg p-1.5 backdrop-blur-md transition-colors ${
                      isFav
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'bg-black/45 text-white/80 hover:bg-black/70 hover:text-white'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                      {tpl.category} · {tpl.subCategory} ·{' '}
                      {(tpl.tone || 'dark') === 'light' ? 'Stage Terang' : 'Stage Gelap'}
                      {tpl.elements.some((el) => el.textEffect && el.textEffect !== 'none')
                        ? ' · Efek Teks'
                        : ''}
                      {tpl.elements.some((el) => el.textAnimation && el.textAnimation !== 'none')
                        ? ' · Animasi Teks'
                        : ''}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {tpl.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        loadTemplateIntoNewProject(tpl.id);
                        setActiveMenu('designer');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-500 whitespace-nowrap"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Gunakan & Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        loadTemplateIntoNewProject(tpl.id);
                        setPresentationStageMode('design');
                        setPresentationOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <MonitorPlay className="h-3.5 w-3.5 text-blue-500 dark:text-blue-400" />
                      Live
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
