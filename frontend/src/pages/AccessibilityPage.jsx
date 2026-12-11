import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, Sliders } from 'lucide-react';

const DEFAULT_PREFS = {
  dyslexia_font: false,
  font_size: 16,
  line_spacing: 1.6,
  high_contrast: false,
  comfortable_mode: false,
};

export default function AccessibilityPage({ prefs, onUpdatePrefs }) {
  const [savedMsg, setSavedMsg] = useState('');

  const handleChange = async (patch) => {
    const next = { ...prefs, ...patch };
    await onUpdatePrefs(next);
    setSavedMsg('Accessibility preferences saved.');
    setTimeout(() => setSavedMsg(''), 2000);
  };

  const handleReset = async () => {
    await onUpdatePrefs(DEFAULT_PREFS);
    setSavedMsg('Reset to default reading settings.');
    setTimeout(() => setSavedMsg(''), 2000);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Accessibility &amp; Reading Settings</h1>
        <p className="page-subtitle">
          Customize typography, spacing, and contrast across the entire OmniBridge AI workspace.
        </p>
      </div>

      {savedMsg && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} />
          <div>{savedMsg}</div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Sliders size={19} style={{ color: 'var(--color-secondary)' }} />
              Display &amp; Typography Controls
            </h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleReset}>
              <RotateCcw size={14} />
              Reset Defaults
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
                  Dyslexia-Friendly Reading Font
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                  Uses Atkinson Hyperlegible with wider letter and word spacing.
                </div>
              </div>
              <input
                type="checkbox"
                checked={prefs.dyslexia_font}
                onChange={(e) => handleChange({ dyslexia_font: e.target.checked })}
                style={{ width: 20, height: 20 }}
              />
            </label>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <label htmlFor="font-size-range" style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
                  Font Size
                </label>
                <span className="badge badge-navy">{prefs.font_size}px</span>
              </div>
              <input
                id="font-size-range"
                type="range"
                min={14}
                max={24}
                step={1}
                value={prefs.font_size}
                onChange={(e) => handleChange({ font_size: Number(e.target.value) })}
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <label htmlFor="line-spacing-range" style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
                  Line Spacing
                </label>
                <span className="badge badge-navy">{prefs.line_spacing.toFixed(1)}x</span>
              </div>
              <input
                id="line-spacing-range"
                type="range"
                min={1.3}
                max={2.2}
                step={0.1}
                value={prefs.line_spacing}
                onChange={(e) => handleChange({ line_spacing: Number(e.target.value) })}
                style={{ width: '100%' }}
              />
            </div>

            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
                  High-Contrast Mode
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                  Maximizes text and border contrast for low-vision clarity.
                </div>
              </div>
              <input
                type="checkbox"
                checked={prefs.high_contrast}
                onChange={(e) => handleChange({ high_contrast: e.target.checked })}
                style={{ width: 20, height: 20 }}
              />
            </label>

            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
                  Comfortable Reading Mode
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                  Softens background glare and narrows reading columns to 70 characters.
                </div>
              </div>
              <input
                type="checkbox"
                checked={prefs.comfortable_mode}
                onChange={(e) => handleChange({ comfortable_mode: e.target.checked })}
                style={{ width: 20, height: 20 }}
              />
            </label>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Live Reading Preview</h2>
          </div>
          <div className="reading-surface">
            <p style={{ marginTop: 0 }}>
              Clear, accessible information helps everyone make confident decisions—whether
              reviewing a medical instruction, preparing for an exam, or reading a workplace
              policy.
            </p>
            <p style={{ marginBottom: 0 }}>
              Use the controls on the left to adjust font style, size, line height, and contrast.
              All pages in OmniBridge AI also support full keyboard navigation with Tab and Enter.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
