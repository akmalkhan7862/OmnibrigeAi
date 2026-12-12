import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  FileText,
  Globe,
  History,
  Home,
  Layers,
  LayoutDashboard,
  Menu,
  MessageSquare,
  ShieldCheck,
  Sliders,
  Sparkles,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { api } from './api/client';
import { ErrorBanner, ModeBanner } from './components/CommonUI';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import AccessibilityPage from './pages/AccessibilityPage';
import HistoryPage from './pages/HistoryPage';
import OneClickAccessibilityPage from './pages/OneClickAccessibilityPage';
import SmartFlashcardsPage from './pages/SmartFlashcardsPage';
import {
  ActionsView,
  AssistantView,
  SimplifyView,
  SpeechView,
  StudyView,
  SummaryView,
  TranslateView,
} from './pages/WorkspaceTools';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Workspace' },
  { id: 'one-click', label: 'One-Click Accessible', icon: Wand2, group: 'Workspace' },
  { id: 'simplify', label: 'AI Simplifier', icon: Sparkles, group: 'Tools' },
  { id: 'summary', label: 'Smart Summary', icon: FileText, group: 'Tools' },
  { id: 'translate', label: 'Translator', icon: Globe, group: 'Tools' },
  { id: 'speech', label: 'Text-to-Speech', icon: Volume2, group: 'Tools' },
  { id: 'study', label: 'Study Mode', icon: BookOpen, group: 'Tools' },
  { id: 'flashcards', label: 'Smart Flashcards', icon: Layers, group: 'Tools' },
  { id: 'actions', label: 'Action Items', icon: CheckSquare, group: 'Tools' },
  { id: 'assistant', label: 'Reading Assistant', icon: MessageSquare, group: 'Tools' },
  { id: 'history', label: 'History', icon: History, group: 'System' },
  { id: 'accessibility', label: 'Accessibility', icon: Sliders, group: 'System' },
];

export default function App() {
  const [view, setView] = useState('landing');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState({
    azure_openai_configured: false,
    mode_label: 'Demo Mode (Local Fallback)',
  });
  const [activeDoc, setActiveDoc] = useState(() => {
    try {
      const saved = sessionStorage.getItem('omnibridge_active_doc');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [stats, setStats] = useState({ total_documents: 0, total_words_processed: 0, total_actions: 0 });
  const [recentDocs, setRecentDocs] = useState([]);
  const [historyItems, setHistoryItems] = useState([]);
  const [reopenedResults, setReopenedResults] = useState({});
  const [appError, setAppError] = useState('');
  const [oneClickSignal, setOneClickSignal] = useState(0);
  const [prefs, setPrefs] = useState({
    dyslexia_font: false,
    font_size: 16,
    line_spacing: 1.6,
    high_contrast: false,
    comfortable_mode: false,
  });

  const applyPrefsToDom = useCallback((p) => {
    const root = document.documentElement;
    root.setAttribute('data-dyslexia', String(Boolean(p.dyslexia_font)));
    root.setAttribute('data-high-contrast', String(Boolean(p.high_contrast)));
    root.setAttribute('data-comfortable', String(Boolean(p.comfortable_mode)));
    root.style.setProperty('--base-font-size', `${p.font_size || 16}px`);
    root.style.setProperty('--base-line-height', String(p.line_spacing || 1.6));
  }, []);

  const refreshWorkspaceData = useCallback(async () => {
    try {
      const [h, s, r, hist] = await Promise.all([
        api.health(),
        api.getStats(),
        api.getRecentDocuments(),
        api.getHistory(),
      ]);
      setHealth(h);
      setStats(s);
      setRecentDocs(r.documents || []);
      setHistoryItems(hist.items || []);
    } catch {
      // Backend might still be starting
    }
  }, []);

  useEffect(() => {
    refreshWorkspaceData();
    api
      .getPreferences()
      .then((p) => {
        setPrefs(p);
        applyPrefsToDom(p);
      })
      .catch(() => applyPrefsToDom(prefs));
  }, [applyPrefsToDom, refreshWorkspaceData]);

  const handleUpdatePrefs = async (nextPrefs) => {
    setPrefs(nextPrefs);
    applyPrefsToDom(nextPrefs);
    try {
      await api.updatePreferences(nextPrefs);
    } catch {
      // Non-fatal if offline
    }
  };

  const handleDocumentLoaded = (doc) => {
    setActiveDoc(doc);
    try {
      sessionStorage.setItem('omnibridge_active_doc', JSON.stringify(doc));
    } catch {
      // Ignore storage quota errors
    }
    setReopenedResults({});
    refreshWorkspaceData();
  };

  const handleLoadSample = async (sampleKey) => {
    setAppError('');
    try {
      const doc = await api.loadSample(sampleKey);
      handleDocumentLoaded(doc);
    } catch (err) {
      setAppError(err.message || 'Could not load sample document. Is the backend running?');
    }
  };

  const handleLoadRecentDoc = async (docId) => {
    setAppError('');
    try {
      const doc = await api.getDocument(docId);
      if (doc && doc.extracted_text) {
        const loaded = { ...doc, document_id: doc.id };
        setActiveDoc(loaded);
        try {
          sessionStorage.setItem('omnibridge_active_doc', JSON.stringify(loaded));
        } catch {
          // Ignore
        }
        setReopenedResults({});
        setView('simplify');
      } else {
        setAppError('This document has metadata only (content was not stored for privacy). Please re-upload it.');
      }
    } catch (err) {
      setAppError(err.message || 'Could not load recent document.');
    }
  };

  const handleReopenHistory = (item) => {
    if (item.extracted_text) {
      setActiveDoc({
        document_id: item.document_id,
        filename: item.filename,
        extracted_text: item.extracted_text,
        word_count: item.word_count || item.extracted_text.split(/\s+/).length,
        file_size: item.file_size || item.extracted_text.length,
        file_type: item.file_type || 'txt',
        is_medical_sensitive: Boolean(item.is_medical_sensitive),
      });
    }
    const actionToView = {
      simplify: 'simplify',
      summary: 'summary',
      translate: 'translate',
      study: 'study',
      flashcards: 'flashcards',
      actions: 'actions',
      qa: 'assistant',
    };
    const targetView = actionToView[item.action_type] || 'dashboard';
    const payload =
      targetView === 'assistant'
        ? { ...item.result, question: item.input_params?.question || '' }
        : item.result;
    setReopenedResults((prev) => ({ ...prev, [targetView]: payload }));
    setView(targetView);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleDeleteHistory = async (id) => {
    await api.deleteHistoryItem(id);
    refreshWorkspaceData();
  };

  const navigate = (nextView) => {
    setView(nextView);
    setMobileMenuOpen(false);
  };

  const handleMakeAccessible = () => {
    setOneClickSignal((n) => n + 1);
    navigate('one-click');
  };

  if (view === 'landing') {
    return <LandingPage onGetStarted={() => setView('dashboard')} />;
  }

  const docKey = activeDoc ? `${activeDoc.document_id || 'pasted'}-${activeDoc.char_count || 0}` : 'empty';

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {mobileMenuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`} aria-label="Main Navigation">
        <div
          className="sidebar-brand"
          onClick={() => navigate('landing')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigate('landing');
          }}
        >
          <div className="brand-mark" aria-hidden="true">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="brand-title">OmniBridge AI</div>
            <div className="brand-sub">Clarity Copilot</div>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {['Workspace', 'Tools', 'System'].map((group) => (
            <div key={group}>
              <div className="nav-section-label">{group}</div>
              {NAV_ITEMS.filter((n) => n.group === group).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${view === item.id ? 'active' : ''}`}
                    onClick={() => navigate(item.id)}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className={`mode-pill ${!health.azure_openai_configured ? 'demo' : ''}`}>
            {health.azure_openai_configured ? 'Azure OpenAI Active' : 'Demo Mode (Local)'}
          </div>
          <button
            type="button"
            className="nav-item"
            style={{ marginTop: 8 }}
            onClick={() => navigate('landing')}
          >
            <Home size={16} />
            <span>Landing Page</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="topbar-doc-pill" title={activeDoc?.filename || 'No document loaded'}>
              <FileText size={15} style={{ color: 'var(--color-secondary)', flexShrink: 0 }} />
              <span>
                {activeDoc ? `${activeDoc.filename} (${activeDoc.word_count} words)` : 'No document loaded'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {activeDoc && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleMakeAccessible}
              >
                <Wand2 size={14} />
                Make This Document Accessible
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => navigate('accessibility')}
            >
              <Sliders size={14} />
              Reading Settings
            </button>
          </div>
        </header>

        <main id="main-content" className="content-container">
          <ModeBanner
            isDemo={!health.azure_openai_configured}
            modeLabel={health.mode_label}
          />
          <ErrorBanner message={appError} onDismiss={() => setAppError('')} />

          {view === 'dashboard' && (
            <DashboardPage
              activeDoc={activeDoc}
              onDocumentLoaded={handleDocumentLoaded}
              onClearDocument={() => {
                setActiveDoc(null);
                setReopenedResults({});
                try {
                  sessionStorage.removeItem('omnibridge_active_doc');
                } catch {
                  // Ignore
                }
              }}
              onNavigate={navigate}
              onMakeAccessible={handleMakeAccessible}
              stats={stats}
              recentDocs={recentDocs}
              onLoadRecentDoc={handleLoadRecentDoc}
            />
          )}

          {view === 'one-click' && (
            <OneClickAccessibilityPage
              key={`oneclick-${docKey}`}
              activeDoc={activeDoc}
              onGoUpload={() => navigate('dashboard')}
              onLoadSample={handleLoadSample}
              onActionComplete={refreshWorkspaceData}
              prefs={prefs}
              onUpdatePrefs={handleUpdatePrefs}
              autoRunSignal={oneClickSignal}
            />
          )}

          {view === 'simplify' && (
            <SimplifyView
              key={`simplify-${docKey}`}
              activeDoc={activeDoc}
              onGoUpload={() => navigate('dashboard')}
              onLoadSample={handleLoadSample}
              initialResult={reopenedResults.simplify}
              onActionComplete={refreshWorkspaceData}
            />
          )}

          {view === 'summary' && (
            <SummaryView
              key={`summary-${docKey}`}
              activeDoc={activeDoc}
              onGoUpload={() => navigate('dashboard')}
              onLoadSample={handleLoadSample}
              initialResult={reopenedResults.summary}
              onActionComplete={refreshWorkspaceData}
            />
          )}

          {view === 'translate' && (
            <TranslateView
              key={`translate-${docKey}`}
              activeDoc={activeDoc}
              onGoUpload={() => navigate('dashboard')}
              onLoadSample={handleLoadSample}
              initialResult={reopenedResults.translate}
              onActionComplete={refreshWorkspaceData}
            />
          )}

          {view === 'speech' && (
            <SpeechView
              key={`speech-${docKey}`}
              activeDoc={activeDoc}
              onGoUpload={() => navigate('dashboard')}
              onLoadSample={handleLoadSample}
            />
          )}

          {view === 'study' && (
            <StudyView
              key={`study-${docKey}`}
              activeDoc={activeDoc}
              onGoUpload={() => navigate('dashboard')}
              onLoadSample={handleLoadSample}
              initialResult={reopenedResults.study}
              onActionComplete={refreshWorkspaceData}
            />
          )}

          {view === 'flashcards' && (
            <SmartFlashcardsPage
              key={`flashcards-${docKey}`}
              activeDoc={activeDoc}
              onGoUpload={() => navigate('dashboard')}
              onLoadSample={handleLoadSample}
              initialResult={reopenedResults.flashcards}
              onActionComplete={refreshWorkspaceData}
            />
          )}

          {view === 'actions' && (
            <ActionsView
              key={`actions-${docKey}`}
              activeDoc={activeDoc}
              onGoUpload={() => navigate('dashboard')}
              onLoadSample={handleLoadSample}
              initialResult={reopenedResults.actions}
              onActionComplete={refreshWorkspaceData}
            />
          )}

          {view === 'assistant' && (
            <AssistantView
              key={`assistant-${docKey}`}
              activeDoc={activeDoc}
              onGoUpload={() => navigate('dashboard')}
              onLoadSample={handleLoadSample}
              initialResult={reopenedResults.assistant}
              onActionComplete={refreshWorkspaceData}
            />
          )}

          {view === 'history' && (
            <HistoryPage
              items={historyItems}
              onReopen={handleReopenHistory}
              onDelete={handleDeleteHistory}
              onRefresh={refreshWorkspaceData}
            />
          )}

          {view === 'accessibility' && (
            <AccessibilityPage prefs={prefs} onUpdatePrefs={handleUpdatePrefs} />
          )}
        </main>
      </div>
    </div>
  );
}
