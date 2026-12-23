import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore.ts';
import type {
  BulletStyle,
  DateFormat,
  HeaderAlign,
  PhotoPosition,
  PhotoShape,
  ResumeCustomization,
  SectionDivider,
} from '../types/resume.ts';

const FONT_OPTIONS = [
  'Plus Jakarta Sans',
  'Bricolage Grotesque',
  'Manrope',
  'DM Sans',
  'Outfit',
  'Archivo',
  'Public Sans',
  'Work Sans',
  'IBM Plex Sans',
  'Source Serif 4',
  'Playfair Display',
  'Lora',
  'Cormorant Garamond',
  'Libre Baskerville',
  'Merriweather',
  'IBM Plex Mono',
  'JetBrains Mono',
];

const ACCENT_PRESETS = [
  '#1E3A8A', '#1D4ED8', '#0F172A', '#0F766E', '#047857',
  '#4338CA', '#7C2D12', '#9D174D', '#334155', '#854D0E',
];

interface CustomizationPanelProps {
  customization: ResumeCustomization;
  templateId: string;
  onChange: (next: ResumeCustomization) => void;
}

export const CustomizationPanel: React.FC<CustomizationPanelProps> = ({
  customization,
  templateId,
  onChange,
}) => {
  const { savedDesigns, saveCustomDesign, deleteCustomDesign, applyTemplateToActive, pushToast } = useStudioStore();
  const [designName, setDesignName] = useState('');

  const update = <K extends keyof ResumeCustomization>(key: K, value: ResumeCustomization[K]) => {
    onChange({ ...customization, [key]: value });
  };

  const handleSaveDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = designName.trim();
    if (!trimmed) {
      pushToast('Enter a name for your custom design.', 'error');
      return;
    }
    await saveCustomDesign(trimmed, templateId, customization);
    setDesignName('');
  };

  return (
    <div className="space-y-6 text-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Heading Font</label>
          <select
            value={customization.headingFont}
            onChange={(e) => update('headingFont', e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          >
            {FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Body Font</label>
          <select
            value={customization.bodyFont}
            onChange={(e) => update('bodyFont', e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          >
            {FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
      </div>

      {/* Color Pickers */}
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">Accent Color</label>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENT_PRESETS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Select accent color ${hex}`}
                onClick={() => update('accentColor', hex)}
                className={`h-6 w-6 rounded-full border cursor-pointer transition-transform ${
                  customization.accentColor === hex ? 'scale-110 ring-2 ring-offset-2 ring-blue-600' : 'border-slate-300'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <input
              type="color"
              value={customization.accentColor}
              onChange={(e) => update('accentColor', e.target.value)}
              aria-label="Custom accent color"
              className="h-7 w-9 cursor-pointer rounded border border-slate-300 bg-transparent"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs">
            <span>Text color</span>
            <input
              type="color"
              value={customization.textColor}
              onChange={(e) => update('textColor', e.target.value)}
              className="h-6 w-8 cursor-pointer bg-transparent border-0"
            />
          </label>
          <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs">
            <span>Page background</span>
            <input
              type="color"
              value={customization.backgroundColor}
              onChange={(e) => update('backgroundColor', e.target.value)}
              className="h-6 w-8 cursor-pointer bg-transparent border-0"
            />
          </label>
        </div>
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-400">Body font size</span>
            <span className="font-mono tabular-nums">{customization.fontSize}pt</span>
          </div>
          <input
            type="range"
            min={8}
            max={12}
            step={0.25}
            value={customization.fontSize}
            onChange={(e) => update('fontSize', Number(e.target.value))}
            className="w-full accent-blue-700"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-400">Heading size</span>
            <span className="font-mono tabular-nums">{customization.headingSize}pt</span>
          </div>
          <input
            type="range"
            min={10}
            max={17}
            step={0.5}
            value={customization.headingSize}
            onChange={(e) => update('headingSize', Number(e.target.value))}
            className="w-full accent-blue-700"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-400">Page margin</span>
            <span className="font-mono tabular-nums">{customization.pageMargin}mm</span>
          </div>
          <input
            type="range"
            min={10}
            max={24}
            step={1}
            value={customization.pageMargin}
            onChange={(e) => update('pageMargin', Number(e.target.value))}
            className="w-full accent-blue-700"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-400">Line spacing</span>
            <span className="font-mono tabular-nums">{customization.lineSpacing.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={1.15}
            max={1.75}
            step={0.05}
            value={customization.lineSpacing}
            onChange={(e) => update('lineSpacing', Number(e.target.value))}
            className="w-full accent-blue-700"
          />
        </div>
        <div className="sm:col-span-2">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-400">Section spacing</span>
            <span className="font-mono tabular-nums">{customization.sectionSpacing}px</span>
          </div>
          <input
            type="range"
            min={8}
            max={28}
            step={1}
            value={customization.sectionSpacing}
            onChange={(e) => update('sectionSpacing', Number(e.target.value))}
            className="w-full accent-blue-700"
          />
        </div>
      </div>

      {/* Formatting Selectors */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Header Alignment</label>
          <select
            value={customization.headerAlign}
            onChange={(e) => update('headerAlign', e.target.value as HeaderAlign)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="split">Split (Name / Contact)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Section Divider</label>
          <select
            value={customization.sectionDivider}
            onChange={(e) => update('sectionDivider', e.target.value as SectionDivider)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
          >
            <option value="line">Hairline</option>
            <option value="accent">Accent Rule</option>
            <option value="thick">Thick Bar</option>
            <option value="double">Double Rule</option>
            <option value="dotted">Dotted</option>
            <option value="none">None</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Bullet Style</label>
          <select
            value={customization.bulletStyle}
            onChange={(e) => update('bulletStyle', e.target.value as BulletStyle)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
          >
            <option value="disc">Dot (•)</option>
            <option value="dash">Dash (–)</option>
            <option value="square">Square (▪)</option>
            <option value="arrow">Arrow (›)</option>
            <option value="none">None</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Date Format</label>
          <select
            value={customization.dateFormat}
            onChange={(e) => update('dateFormat', e.target.value as DateFormat)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
          >
            <option value="MMM YYYY">Mar 2024</option>
            <option value="MM/YYYY">03/2024</option>
            <option value="Full">March 2024</option>
            <option value="YYYY">2024</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Photo Position</label>
          <select
            value={customization.photoPosition}
            onChange={(e) => update('photoPosition', e.target.value as PhotoPosition)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
          >
            <option value="hidden">Hidden (ATS Recommended)</option>
            <option value="left">Left</option>
            <option value="right">Right</option>
            <option value="center">Center (Centered header)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Photo Shape</label>
          <select
            value={customization.photoShape}
            onChange={(e) => update('photoShape', e.target.value as PhotoShape)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
          >
            <option value="rounded">Rounded</option>
            <option value="circle">Circle</option>
            <option value="square">Square</option>
          </select>
        </div>
      </div>

      {/* Save Custom Design Preset */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-3">
        <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">Saved Custom Designs</h4>
        <form onSubmit={handleSaveDesign} className="flex gap-2">
          <input
            type="text"
            value={designName}
            onChange={(e) => setDesignName(e.target.value)}
            placeholder="e.g. Navy Clean Compact"
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Save Preset
          </button>
        </form>

        {savedDesigns.length > 0 && (
          <div className="space-y-2">
            {savedDesigns.map((d) => (
              <div key={String(d.id)} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    applyTemplateToActive(d.templateId);
                    onChange(d.customization);
                    pushToast(`Applied preset "${d.name}".`, 'success');
                  }}
                  className="text-left font-medium text-slate-800 dark:text-slate-200 hover:text-blue-700 cursor-pointer truncate"
                >
                  {d.name}
                </button>
                <button
                  type="button"
                  aria-label={`Delete preset ${d.name}`}
                  onClick={() => deleteCustomDesign(d.id)}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
