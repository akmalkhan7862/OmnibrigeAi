import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Layers,
  Loader2,
  RotateCw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import {
  EmptyDocumentNotice,
  ErrorBanner,
  ExportBar,
  MedicalDisclaimer,
} from '../components/CommonUI';

const DIFFICULTY_OPTIONS = [
  { id: 'easy', label: 'Easy', badgeClass: 'badge-teal' },
  { id: 'medium', label: 'Medium', badgeClass: 'badge-navy' },
  { id: 'difficult', label: 'Difficult', badgeClass: '' },
];

export default function SmartFlashcardsPage({
  activeDoc,
  onGoUpload,
  onLoadSample,
  initialResult,
  onActionComplete,
}) {
  const storageKey = `omnibridge_flashcards_state_${activeDoc?.document_id || activeDoc?.filename || 'default'}`;

  const [cards, setCards] = useState(initialResult?.flashcards || []);
  const [topics, setTopics] = useState(initialResult?.topics || []);
  const [topicInput, setTopicInput] = useState(initialResult?.topic_filter || '');
  const [isDemo, setIsDemo] = useState(Boolean(initialResult?.is_demo));

  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [revisionMode, setRevisionMode] = useState(false);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const [ratings, setRatings] = useState({}); // { [cardId]: 'easy' | 'medium' | 'difficult' }
  const [bookmarks, setBookmarks] = useState({}); // { [cardId]: boolean }

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load persisted ratings/bookmarks for active document
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setRatings(parsed.ratings || {});
        setBookmarks(parsed.bookmarks || {});
      } else {
        setRatings({});
        setBookmarks({});
      }
    } catch {
      setRatings({});
      setBookmarks({});
    }
  }, [storageKey]);

  // Persist ratings/bookmarks
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ratings, bookmarks }));
    } catch {
      // Ignore storage errors
    }
  }, [storageKey, ratings, bookmarks]);

  useEffect(() => {
    if (initialResult?.flashcards) {
      setCards(initialResult.flashcards);
      setTopics(initialResult.topics || []);
      setTopicInput(initialResult.topic_filter || '');
      setIsDemo(Boolean(initialResult.is_demo));
      setCurrentIdx(0);
      setFlipped(false);
    }
  }, [initialResult]);

  const handleGenerate = async (customTopic = topicInput) => {
    if (!activeDoc?.extracted_text) return;
    setError('');
    setLoading(true);
    try {
      const data = await api.generateFlashcards({
        text: activeDoc.extracted_text,
        document_id: activeDoc.document_id || null,
        filename: activeDoc.filename,
        topic: customTopic,
        count: 10,
      });
      setCards(data.flashcards || []);
      setTopics(data.topics || []);
      setIsDemo(Boolean(data.is_demo));
      setCurrentIdx(0);
      setFlipped(false);
      onActionComplete?.();
    } catch (err) {
      setError(err.message || 'Failed to generate flashcards.');
    } finally {
      setLoading(false);
    }
  };

  const displayedCards = useMemo(() => {
    let list = [...cards];
    if (bookmarkedOnly) {
      list = list.filter((c) => bookmarks[c.id]);
    }
    if (revisionMode) {
      const priority = { difficult: 0, medium: 1, undefined: 2, easy: 3 };
      list.sort((a, b) => (priority[ratings[a.id]] ?? 2) - (priority[ratings[b.id]] ?? 2));
    }
    return list;
  }, [cards, bookmarkedOnly, revisionMode, bookmarks, ratings]);

  const safeIdx = displayedCards.length > 0 ? Math.min(currentIdx, displayedCards.length - 1) : 0;
  const currentCard = displayedCards[safeIdx] || null;

  const handlePrev = () => {
    if (displayedCards.length === 0) return;
    setFlipped(false);
    setCurrentIdx((prev) => (prev - 1 + displayedCards.length) % displayedCards.length);
  };

  const handleNext = () => {
    if (displayedCards.length === 0) return;
    setFlipped(false);
    setCurrentIdx((prev) => (prev + 1) % displayedCards.length);
  };

  const handleShuffle = () => {
    if (cards.length < 2) return;
    const copy = [...cards];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setCards(copy);
    setCurrentIdx(0);
    setFlipped(false);
  };

  const handleRate = (cardId, level) => {
    setRatings((prev) => ({ ...prev, [cardId]: level }));
  };

  const handleToggleBookmark = (cardId) => {
    setBookmarks((prev) => ({ ...prev, [cardId]: !prev[cardId] }));
  };

  const completedCount = cards.filter((c) => Boolean(ratings[c.id])).length;
  const easyCount = cards.filter((c) => ratings[c.id] === 'easy').length;
  const mediumCount = cards.filter((c) => ratings[c.id] === 'medium').length;
  const difficultCount = cards.filter((c) => ratings[c.id] === 'difficult').length;
  const bookmarkCount = cards.filter((c) => Boolean(bookmarks[c.id])).length;
  const progressPct = cards.length > 0 ? Math.round((completedCount / cards.length) * 100) : 0;

  if (!activeDoc && cards.length === 0) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Smart Flashcards</h1>
          <p className="page-subtitle">
            Generate interactive Q&amp;A study flashcards with difficulty tracking, bookmarks, and revision mode.
          </p>
        </div>
        <EmptyDocumentNotice onGoUpload={onGoUpload} onPasteSample={onLoadSample} />
      </div>
    );
  }

  return (
    <div>
      <div
        className="page-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h1 className="page-title">Smart Flashcards</h1>
          <p className="page-subtitle">
            Interactive study deck from <strong>{activeDoc?.filename || 'Saved Flashcards'}</strong>.
          </p>
        </div>
        {cards.length > 0 && (
          <ExportBar
            title={`Smart Flashcards — ${activeDoc?.filename || 'Study Deck'}`}
            filenameBase="smart_flashcards"
            sections={[
              {
                heading: 'Flashcards Q&A',
                body: cards.map(
                  (c, idx) =>
                    `Card ${idx + 1} [${c.topic || 'General'}] — Q: ${c.question} | A: ${c.answer}`
                ),
              },
            ]}
          />
        )}
      </div>

      <MedicalDisclaimer visible={activeDoc?.is_medical_sensitive} />
      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {/* Generator & Topic Filter Card */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            className="input"
            style={{ flex: '1 1 240px' }}
            placeholder="Optional topic focus (e.g., medication, regression, policy)..."
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            aria-label="Topic for flashcard generation"
          />
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading || !activeDoc?.extracted_text}
            onClick={() => handleGenerate(topicInput)}
          >
            {loading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
            {loading ? 'Generating Deck...' : cards.length > 0 ? 'Regenerate Flashcards' : 'Generate Flashcards'}
          </button>
        </div>

        {topics.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>
              Topics:
            </span>
            {topics.map((t) => (
              <button
                key={t}
                type="button"
                className={`btn btn-sm ${topicInput.toLowerCase() === t.toLowerCase() ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  setTopicInput(t);
                  handleGenerate(t);
                }}
              >
                {t}
              </button>
            ))}
            {topicInput && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setTopicInput('');
                  handleGenerate('');
                }}
              >
                All Topics
              </button>
            )}
          </div>
        )}
      </div>

      {cards.length === 0 && !loading && (
        <div className="card" style={{ textAlign: 'center', padding: '36px 24px' }}>
          <Layers size={36} style={{ color: 'var(--color-secondary)', marginBottom: 10 }} />
          <h2 style={{ margin: '0 0 8px', color: 'var(--color-primary)' }}>
            Generate Your Study Deck
          </h2>
          <p style={{ margin: '0 auto 18px', maxWidth: 480, color: 'var(--color-text-muted)' }}>
            Click <strong>Generate Flashcards</strong> above to create interactive Q&amp;A cards from your document.
          </p>
        </div>
      )}

      {cards.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Progress & Stats Bar */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
              <div style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
                Learning Progress: {completedCount}/{cards.length} cards completed ({progressPct}%)
                {isDemo && <span className="badge" style={{ marginLeft: 8 }}>Demo Mode</span>}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-teal">Easy: {easyCount}</span>
                <span className="badge badge-navy">Medium: {mediumCount}</span>
                <span className="badge">Difficult: {difficultCount}</span>
                <span className="badge">Bookmarked: {bookmarkCount}</span>
              </div>
            </div>
            <div
              style={{
                height: 9,
                background: 'var(--bg-subtle)',
                borderRadius: 999,
                overflow: 'hidden',
                border: '1px solid var(--color-border)',
              }}
            >
              <div
                style={{
                  width: `${progressPct}%`,
                  height: '100%',
                  background: 'var(--color-secondary)',
                  transition: 'width 200ms ease',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14, alignItems: 'center' }}>
              <button
                type="button"
                className={`btn btn-sm ${revisionMode ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  setRevisionMode(!revisionMode);
                  setCurrentIdx(0);
                  setFlipped(false);
                }}
              >
                <Flame size={14} />
                {revisionMode ? 'Revision Mode: Difficult First (On)' : 'Revision Mode (Difficult First)'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${bookmarkedOnly ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  setBookmarkedOnly(!bookmarkedOnly);
                  setCurrentIdx(0);
                  setFlipped(false);
                }}
              >
                <Bookmark size={14} />
                {bookmarkedOnly ? 'Showing Bookmarked Only' : `Bookmarked (${bookmarkCount})`}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleShuffle}>
                <Shuffle size={14} />
                Shuffle
              </button>
            </div>
          </div>

          {/* Single Interactive Flashcard */}
          {!currentCard ? (
            <div className="card" style={{ textAlign: 'center', padding: 32 }}>
              <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
                No cards match the current filter. Disable <strong>Bookmarked Only</strong> to view all cards.
              </p>
            </div>
          ) : (
            <div>
              <div className="flashcard-scene">
                <div
                  className={`flashcard-inner ${flipped ? 'is-flipped' : ''}`}
                  onClick={() => setFlipped(!flipped)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setFlipped(!flipped);
                    }
                  }}
                  aria-label="Flip flashcard"
                >
                  {/* Front (Question) */}
                  <div className="flashcard-face">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="badge badge-teal">
                        Card {safeIdx + 1} of {displayedCards.length} · {currentCard.topic || 'General'}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleBookmark(currentCard.id);
                        }}
                        aria-label={bookmarks[currentCard.id] ? 'Remove bookmark' : 'Bookmark card'}
                      >
                        <Bookmark
                          size={18}
                          fill={bookmarks[currentCard.id] ? 'currentColor' : 'none'}
                          style={{ color: bookmarks[currentCard.id] ? 'var(--color-secondary)' : 'var(--color-text-muted)' }}
                        />
                      </button>
                    </div>

                    <div className="reading-surface" style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--color-primary)', whiteSpace: 'pre-wrap', margin: '18px 0' }}>
                      {currentCard.question}
                    </div>

                    <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <RotateCw size={14} />
                      Click card or press Flip Card to reveal answer
                    </div>
                  </div>

                  {/* Back (Answer) */}
                  <div className="flashcard-face flashcard-back">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="badge badge-navy">Answer · {currentCard.topic || 'General'}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleBookmark(currentCard.id);
                        }}
                        aria-label={bookmarks[currentCard.id] ? 'Remove bookmark' : 'Bookmark card'}
                      >
                        <Bookmark
                          size={18}
                          fill={bookmarks[currentCard.id] ? 'currentColor' : 'none'}
                          style={{ color: bookmarks[currentCard.id] ? 'var(--color-secondary)' : 'var(--color-text-muted)' }}
                        />
                      </button>
                    </div>

                    <div className="reading-surface" style={{ fontSize: '1.05rem', color: 'var(--color-text)', whiteSpace: 'pre-wrap', margin: '18px 0' }}>
                      {currentCard.answer}
                    </div>

                    <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle2 size={14} />
                      Rate how well you knew this below
                    </div>
                  </div>
                </div>
              </div>

              {/* Controls: Prev / Flip / Next + Difficulty Rating */}
              <div
                className="card"
                style={{
                  marginTop: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={handlePrev}>
                    <ChevronLeft size={16} />
                    Previous
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setFlipped(!flipped)}>
                    <RotateCw size={14} />
                    {flipped ? 'Show Question' : 'Flip Card'}
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleNext}>
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                    Mark difficulty:
                  </span>
                  {DIFFICULTY_OPTIONS.map((opt) => {
                    const active = ratings[currentCard.id] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => handleRate(currentCard.id, opt.id)}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
