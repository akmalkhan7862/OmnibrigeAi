import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckSquare,
  FileText,
  Globe,
  MessageSquare,
  ShieldCheck,
  Sliders,
  Volume2,
} from 'lucide-react';

const FEATURES = [
  {
    icon: FileText,
    title: 'Plain-Language Simplifier',
    desc: 'Break dense legal, academic, or medical text into simple, medium, or detailed explanations.',
  },
  {
    icon: BookOpen,
    title: 'Smart Summary & Study Mode',
    desc: 'Generate concise summaries, key highlights, revision notes, and practice quizzes in seconds.',
  },
  {
    icon: Globe,
    title: 'Multilingual Translator',
    desc: 'Translate documents into Tamil, Hindi, French, Spanish, and more with side-by-side comparison.',
  },
  {
    icon: Volume2,
    title: 'Voice Narration',
    desc: 'Listen to documents with adjustable speech speed, voice selection, and live text highlighting.',
  },
  {
    icon: CheckSquare,
    title: 'Action Item Checklist',
    desc: 'Automatically extract tasks, deadlines, and instructions into an interactive checklist.',
  },
  {
    icon: MessageSquare,
    title: 'Grounded Reading Assistant',
    desc: 'Ask questions about your document and get answers strictly grounded in the source text.',
  },
];

export default function LandingPage({ onGetStarted }) {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="brand-mark" aria-hidden="true">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="brand-title">OmniBridge AI</div>
            <div className="brand-sub">Universal Accessibility &amp; Clarity Copilot</div>
          </div>
        </div>

        <button type="button" className="btn btn-primary" onClick={onGetStarted}>
          Get Started
          <ArrowRight size={16} />
        </button>
      </header>

      <main>
        <section className="landing-hero">
          <span className="badge badge-teal" style={{ fontSize: '0.84rem', padding: '5px 14px' }}>
            Built for Students, Seniors, Healthcare &amp; Workplace Teams
          </span>
          <h1>Making information accessible to everyone.</h1>
          <p>
            OmniBridge AI transforms complex PDFs, Word documents, and notes into clear,
            readable, multilingual, and audio-ready content—powered by Microsoft Azure
            OpenAI with an instant local demo mode.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '12px 26px', fontSize: '1rem' }}
              onClick={onGetStarted}
            >
              Open Workspace
              <ArrowRight size={18} />
            </button>
          </div>
        </section>

        <section className="landing-features" aria-label="Feature Overview">
          <div className="grid-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card">
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: 'var(--color-secondary-soft)',
                      color: 'var(--color-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h2 style={{ margin: '0 0 8px', fontSize: '1.05rem', color: 'var(--color-primary)' }}>
                    {f.title}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--color-text-muted)' }}>
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div
            className="card"
            style={{
              marginTop: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <Sliders size={24} style={{ color: 'var(--color-primary)' }} />
              <div>
                <strong style={{ color: 'var(--color-primary)' }}>
                  Inclusive Reading Controls Built-In
                </strong>
                <div style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                  Switch to dyslexia-friendly typography, adjust font size and line spacing,
                  or enable high-contrast mode anytime.
                </div>
              </div>
            </div>
            <button type="button" className="btn btn-outline" onClick={onGetStarted}>
              Launch Dashboard
            </button>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        OmniBridge AI — Universal Accessibility &amp; Clarity Copilot. Designed with
        Microsoft Azure AI &amp; inclusive web standards.
      </footer>
    </div>
  );
}
