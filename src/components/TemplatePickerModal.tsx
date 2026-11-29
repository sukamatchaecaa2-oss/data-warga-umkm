import React, { useState, useMemo } from 'react';
import { 
  Palette, 
  Check, 
  X, 
  Sparkles, 
  CheckCircle2, 
  Sliders, 
  Type, 
  LayoutTemplate,
  Waves,
  Sprout,
  Layers,
  Landmark,
  Zap,
  Monitor,
  ArrowRight,
  Eye,
  CheckCheck,
  Wand2,
  Compass,
  Copy,
  Info
} from 'lucide-react';
import { UiTemplateId, UI_TEMPLATES, UiTemplateConfig } from '../types/theme';

interface TemplatePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTemplateId: UiTemplateId;
  onSelectTemplate: (templateId: UiTemplateId) => void;
  fontSizeMode?: 'normal' | 'large';
  onToggleFontSize?: (mode: 'normal' | 'large') => void;
  densityMode?: 'comfortable' | 'compact';
  onToggleDensity?: (mode: 'comfortable' | 'compact') => void;
}

export const TemplatePickerModal: React.FC<TemplatePickerModalProps> = ({
  isOpen,
  onClose,
  currentTemplateId,
  onSelectTemplate,
  fontSizeMode = 'normal',
  onToggleFontSize,
  densityMode = 'comfortable',
  onToggleDensity,
}) => {
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'nature' | 'official' | 'creative'>('all');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const allKeys = useMemo(() => Object.keys(UI_TEMPLATES) as UiTemplateId[], []);

  const filteredKeys = useMemo(() => {
    if (selectedCategory === 'all') return allKeys;
    if (selectedCategory === 'nature') return ['modern-emerald', 'biru-bahari', 'tanah-subur'] as UiTemplateId[];
    if (selectedCategory === 'official') return ['corporate-indigo', 'minimalist-clean'] as UiTemplateId[];
    if (selectedCategory === 'creative') return ['warm-amber', 'cyber-teal', 'royal-purple'] as UiTemplateId[];
    return allKeys;
  }, [selectedCategory, allKeys]);

  if (!isOpen) return null;

  const currentTheme = UI_TEMPLATES[currentTemplateId] || UI_TEMPLATES['modern-emerald'];

  const handleApply = (id: UiTemplateId, name: string) => {
    onSelectTemplate(id);
    setSuccessToast(`✨ Tema "${name}" Berhasil Diaktifkan!`);
    setTimeout(() => {
      setSuccessToast(null);
    }, 2800);
  };

  const handleCopyHex = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1800);
  };

  const getThemeIcon = (id: UiTemplateId) => {
    switch (id) {
      case 'modern-emerald':
        return Sprout;
      case 'biru-bahari':
        return Waves;
      case 'tanah-subur':
        return Sprout;
      case 'minimalist-clean':
        return Layers;
      case 'corporate-indigo':
        return Landmark;
      case 'warm-amber':
        return Zap;
      case 'cyber-teal':
        return Monitor;
      case 'royal-purple':
        return Palette;
      default:
        return Palette;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl sm:rounded-3xl max-w-xl sm:max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[84vh] animate-in zoom-in-95 duration-150">
        
        {/* Header - Ukuran Sedang & Rapi */}
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-2xs shrink-0">
              <Palette size={18} className="stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900">
                  Pilihan Template & Tema UI/UX
                </h2>
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 shadow-2xs">
                  <Sparkles size={10} className="text-indigo-600" />
                  Kustomisasi
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                Pilih palet warna dan gaya tampilan antarmuka sesuai kenyamanan Anda
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
            title="Tutup Modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Animated Success Toast Banner */}
        {successToast && (
          <div className="bg-emerald-600 text-white px-4 py-2 flex items-center justify-between gap-2 text-xs font-bold shadow-inner animate-in slide-in-from-top-1 duration-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-emerald-200 shrink-0" />
              <span>{successToast}</span>
            </div>
            <span className="text-[10px] px-2 py-0.2 rounded bg-white/20 text-white font-medium">
              Tersimpan
            </span>
          </div>
        )}

        {/* Modal Scrollable Content - Ukuran Proporsional & Nyaman */}
        <div className="p-3.5 sm:p-4 space-y-3.5 overflow-y-auto flex-1 bg-slate-50/40">

          {/* Compact Live Dynamic Preview Bar */}
          <div className={`p-2.5 px-3.5 rounded-xl bg-gradient-to-r ${currentTheme.bannerGradient} text-white flex items-center justify-between gap-3 shadow-xs`}>
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: currentTheme.accentHex }} />
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">
                  Tema Aktif: <span className="font-extrabold text-white">{currentTheme.name}</span>
                </div>
                <div className="text-[10px] text-white/70 italic truncate">
                  "{currentTheme.tagline}"
                </div>
              </div>
            </div>

            {/* Quick Live Preview Badges */}
            <div className="flex items-center gap-2 shrink-0">
              <div
                className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-white shadow-2xs"
                style={{ backgroundColor: currentTheme.primaryHex }}
              >
                Tombol
              </div>
              <div
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${currentTheme.badgeBg} ${currentTheme.badgeText} ${currentTheme.badgeBorder}`}
              >
                Status
              </div>
            </div>
          </div>

          {/* Category Filter Tabs - Ringkas & Praktis */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
            <div className="flex items-center gap-1 p-0.5 bg-white rounded-xl border border-slate-200 shadow-2xs shrink-0">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                Semua ({allKeys.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('nature')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  selectedCategory === 'nature'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50'
                }`}
              >
                🌿 Alam
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('official')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  selectedCategory === 'official'
                    ? 'bg-indigo-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-indigo-800 hover:bg-indigo-50'
                }`}
              >
                🏛️ Birokrasi
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('creative')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  selectedCategory === 'creative'
                    ? 'bg-purple-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-purple-800 hover:bg-purple-50'
                }`}
              >
                ⚡ Kreatif
              </button>
            </div>

            <span className="text-[10px] text-slate-400 font-medium hidden sm:inline shrink-0">
              Klik kartu untuk aktifkan
            </span>
          </div>

          {/* Theme Grid - Ukuran Sedang & Seimbang */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filteredKeys.map((key) => {
              const tmpl: UiTemplateConfig = UI_TEMPLATES[key];
              const isSelected = currentTemplateId === key;
              const IconComponent = getThemeIcon(key);

              return (
                <div
                  key={key}
                  onClick={() => handleApply(key, tmpl.name)}
                  className={`group relative p-3 sm:p-3.5 rounded-2xl border-2 transition-all duration-200 cursor-pointer overflow-hidden flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/30 shadow-md ring-2 ring-indigo-500/20'
                      : 'border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-sm hover:bg-slate-50/50'
                  }`}
                >
                  {/* Top Stripe */}
                  <div
                    className="absolute top-0 left-0 right-0 h-1"
                    style={{ backgroundColor: tmpl.primaryHex }}
                  />

                  <div>
                    {/* Header Card: Name & Active Pill */}
                    <div className="flex items-center justify-between gap-2 pt-0.5 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 shadow-2xs"
                          style={{ backgroundColor: tmpl.primaryHex }}
                        >
                          <IconComponent size={14} className="stroke-[2.2]" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                            {tmpl.name}
                          </h4>
                        </div>
                      </div>

                      {isSelected ? (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-600 text-white font-bold text-[10px] shadow-2xs shrink-0">
                          <Check size={11} className="stroke-[3]" /> Aktif
                        </span>
                      ) : (
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className="w-3 h-3 rounded-full border border-black/10 shrink-0 shadow-2xs"
                            style={{ backgroundColor: tmpl.primaryHex }}
                            title={tmpl.primaryHex}
                          />
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0 shadow-2xs"
                            style={{ backgroundColor: tmpl.accentHex }}
                            title={tmpl.accentHex}
                          />
                        </div>
                      )}
                    </div>

                    {/* Subtitle Badge */}
                    <div className="flex items-center gap-1 mb-1.5 flex-wrap">
                      <span className={`text-[9px] px-2 py-0.5 rounded-md font-bold border ${tmpl.badgeBg} ${tmpl.badgeText} ${tmpl.badgeBorder}`}>
                        {tmpl.subtitle}
                      </span>
                    </div>

                    {/* Tagline & Short Description */}
                    <p className="text-[10px] text-slate-700 italic font-semibold line-clamp-1 mb-0.5">
                      "{tmpl.tagline}"
                    </p>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                      {tmpl.description}
                    </p>
                  </div>

                  {/* Bottom Mini Preview & Apply Button */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 mt-auto">
                    <div className="flex items-center gap-1.5">
                      <div
                        className="px-2 py-0.5 rounded-md text-[9px] font-bold text-white shadow-2xs"
                        style={{ backgroundColor: tmpl.primaryHex }}
                      >
                        Tombol
                      </div>
                      <div
                        className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold border ${tmpl.badgeBg} ${tmpl.badgeText} ${tmpl.badgeBorder}`}
                      >
                        Status
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleApply(key, tmpl.name);
                      }}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer shadow-2xs ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 group-hover:bg-indigo-50 group-hover:text-indigo-800'
                      }`}
                    >
                      {isSelected ? 'Terpilih' : 'Terapkan'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Aksesibilitas & Kepadatan - Compact Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Sliders size={13} className="text-slate-500" />
              <span>Opsi Ukuran Huruf & Kepadatan</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Ukuran Teks */}
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Type size={14} className="text-slate-500 shrink-0" />
                  <div>
                    <div className="text-[11px] font-bold text-slate-800">Ukuran Huruf</div>
                    <div className="text-[10px] text-slate-500">
                      {fontSizeMode === 'large' ? 'Ramah Lansia' : 'Standar'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onToggleFontSize && onToggleFontSize('normal')}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      fontSizeMode === 'normal'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Standar
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFontSize && onToggleFontSize('large')}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      fontSizeMode === 'large'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Besar
                  </button>
                </div>
              </div>

              {/* Kepadatan Tampilan */}
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <LayoutTemplate size={14} className="text-slate-500 shrink-0" />
                  <div>
                    <div className="text-[11px] font-bold text-slate-800">Kepadatan Tabel</div>
                    <div className="text-[10px] text-slate-500">
                      {densityMode === 'compact' ? 'Lebih Padat' : 'Nyaman'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onToggleDensity && onToggleDensity('comfortable')}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      densityMode === 'comfortable'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Nyaman
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleDensity && onToggleDensity('compact')}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      densityMode === 'compact'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Kompak
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Modal Ringkas & Rapi */}
        <div className="px-4 py-2.5 sm:px-5 sm:py-3 bg-white border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-1.5 text-center sm:text-left">
            <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
            <span className="text-[11px]">Tema otomatis tersimpan di browser Anda.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer shadow-xs"
          >
            Selesai & Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

