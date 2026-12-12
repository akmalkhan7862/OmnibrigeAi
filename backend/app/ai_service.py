import json
import os
import re
from collections import Counter
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from openai import AzureOpenAI

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env"))
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))

STOPWORDS = {
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of",
    "with", "by", "from", "as", "is", "was", "are", "were", "be", "been", "being",
    "have", "has", "had", "do", "does", "did", "will", "would", "could", "should",
    "may", "might", "must", "can", "this", "that", "these", "those", "it", "its",
    "they", "them", "their", "we", "our", "you", "your", "he", "she", "his", "her",
    "which", "who", "whom", "what", "where", "when", "why", "how", "not", "no",
    "if", "then", "else", "than", "so", "such", "into", "about", "over", "after",
    "before", "between", "through", "during", "above", "below", "up", "down",
}

PLAIN_LANGUAGE_MAP = {
    "utilize": "use",
    "utilization": "use",
    "commence": "start",
    "terminate": "end",
    "subsequently": "later",
    "consequently": "so",
    "nevertheless": "however",
    "furthermore": "also",
    "additionally": "also",
    "approximately": "about",
    "demonstrate": "show",
    "indicate": "show",
    "facilitate": "help",
    "implement": "put in place",
    "methodology": "method",
    "hyperglycemia": "high blood sugar",
    "hypertension": "high blood pressure",
    "hypotension": "low blood pressure",
    "administration": "taking or giving",
    "contraindicated": "not recommended",
    "ameliorate": "improve",
    "exacerbate": "make worse",
    "remuneration": "pay",
    "obligated": "required",
    "pursuant to": "according to",
    "aforementioned": "mentioned earlier",
    "heretofore": "until now",
    "mitigate": "reduce",
    "expedite": "speed up",
    "ascertain": "find out",
    "endeavor": "try",
    "sufficient": "enough",
    "insufficient": "not enough",
    "prior to": "before",
    "in order to": "to",
    "with regard to": "about",
    "in the event of": "if",
}

ACTION_VERBS = {
    "submit", "complete", "review", "prepare", "schedule", "contact", "send",
    "update", "verify", "check", "sign", "pay", "attend", "follow", "bring",
    "take", "avoid", "monitor", "call", "email", "upload", "register", "apply",
    "read", "study", "practice", "deliver", "finish", "confirm", "must", "should",
    "required", "need to", "ensure", "remember",
}

DEMO_PHRASE_TRANSLATIONS: Dict[str, Dict[str, str]] = {
    "Tamil": {
        "document": "ஆவணம்", "summary": "சுருக்கம்", "important": "முக்கியமான",
        "please": "தயவுசெய்து", "take": "எடுத்துக் கொள்ளுங்கள்", "daily": "தினமும்",
        "morning": "காலை", "evening": "மாலை", "doctor": "மருத்துவர்",
        "student": "மாணவர்", "study": "படிப்பு", "complete": "முடிக்கவும்",
        "before": "முன்பு", "after": "பிறகு", "water": "தண்ணீர்",
        "medicine": "மருந்து", "health": "ஆரோக்கியம்", "work": "வேலை",
        "meeting": "கூட்டம்", "report": "அறிக்கை", "read": "படிக்கவும்",
        "understand": "புரிந்து கொள்ளுங்கள்", "help": "உதவி", "simple": "எளிய",
    },
    "Hindi": {
        "document": "दस्तावेज़", "summary": "सारांश", "important": "महत्वपूर्ण",
        "please": "कृपया", "take": "लें", "daily": "रोज़ाना",
        "morning": "सुबह", "evening": "शाम", "doctor": "डॉक्टर",
        "student": "छात्र", "study": "अध्ययन", "complete": "पूरा करें",
        "before": "पहले", "after": "बाद में", "water": "पानी",
        "medicine": "दवा", "health": "स्वास्थ्य", "work": "काम",
        "meeting": "बैठक", "report": "रिपोर्ट", "read": "पढ़ें",
        "understand": "समझें", "help": "मदद", "simple": "सरल",
    },
    "French": {
        "document": "document", "summary": "résumé", "important": "important",
        "please": "s'il vous plaît", "take": "prendre", "daily": "quotidiennement",
        "morning": "matin", "evening": "soir", "doctor": "médecin",
        "student": "étudiant", "study": "étudier", "complete": "compléter",
        "before": "avant", "after": "après", "water": "eau",
        "medicine": "médicament", "health": "santé", "work": "travail",
        "meeting": "réunion", "report": "rapport", "read": "lire",
        "understand": "comprendre", "help": "aide", "simple": "simple",
    },
    "Spanish": {
        "document": "documento", "summary": "resumen", "important": "importante",
        "please": "por favor", "take": "tomar", "daily": "diariamente",
        "morning": "mañana", "evening": "tarde", "doctor": "médico",
        "student": "estudiante", "study": "estudiar", "complete": "completar",
        "before": "antes", "after": "después", "water": "agua",
        "medicine": "medicina", "health": "salud", "work": "trabajo",
        "meeting": "reunión", "report": "informe", "read": "leer",
        "understand": "entender", "help": "ayuda", "simple": "simple",
    },
    "German": {
        "document": "Dokument", "summary": "Zusammenfassung", "important": "wichtig",
        "please": "bitte", "take": "nehmen", "daily": "täglich",
        "morning": "Morgen", "evening": "Abend", "doctor": "Arzt",
        "student": "Student", "study": "lernen", "complete": "abschließen",
        "before": "vor", "after": "nach", "water": "Wasser",
        "medicine": "Medizin", "health": "Gesundheit", "work": "Arbeit",
        "meeting": "Besprechung", "report": "Bericht", "read": "lesen",
        "understand": "verstehen", "help": "Hilfe", "simple": "einfach",
    },
}


class AzureOpenAIService:
    def __init__(self) -> None:
        self.endpoint = os.getenv("AZURE_OPENAI_ENDPOINT", "").strip()
        self.api_key = os.getenv("AZURE_OPENAI_API_KEY", "").strip()
        self.deployment = os.getenv("AZURE_OPENAI_DEPLOYMENT", "").strip()
        self.api_version = os.getenv("AZURE_OPENAI_API_VERSION", "2024-06-01").strip()

    @property
    def is_configured(self) -> bool:
        return bool(self.endpoint and self.api_key and self.deployment)

    def get_status(self) -> Dict[str, Any]:
        return {
            "azure_openai_configured": self.is_configured,
            "mode": "azure_openai" if self.is_configured else "demo_fallback",
            "mode_label": "Microsoft Azure OpenAI" if self.is_configured else "Demo Mode (Local Fallback)",
            "speech_provider": (
                "Azure AI Speech"
                if os.getenv("AZURE_SPEECH_KEY") and os.getenv("AZURE_SPEECH_REGION")
                else "Browser Web Speech API"
            ),
        }

    def _get_client(self) -> AzureOpenAI:
        return AzureOpenAI(
            azure_endpoint=self.endpoint,
            api_key=self.api_key,
            api_version=self.api_version,
        )

    def _chat_json(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        client = self._get_client()
        response = client.chat.completions.create(
            model=self.deployment,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.3,
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content or "{}"
        return json.loads(content)

    # ---------- Helpers for Local Demo Fallback ----------
    @staticmethod
    def _split_sentences(text: str) -> List[str]:
        raw = re.split(r"(?<=[.!?])\s+|\n+", text.strip())
        return [s.strip() for s in raw if len(s.strip()) > 3]

    @staticmethod
    def _top_keywords(text: str, limit: int = 8) -> List[str]:
        words = re.findall(r"\b[a-zA-Z]{4,}\b", text.lower())
        filtered = [w for w in words if w not in STOPWORDS]
        counts = Counter(filtered)
        return [word for word, _ in counts.most_common(limit)]

    @staticmethod
    def _score_sentences(sentences: List[str], text: str) -> List[tuple]:
        words = re.findall(r"\b[a-zA-Z]{3,}\b", text.lower())
        freq = Counter(w for w in words if w not in STOPWORDS)
        scored = []
        for idx, sent in enumerate(sentences):
            s_words = re.findall(r"\b[a-zA-Z]{3,}\b", sent.lower())
            if not s_words:
                continue
            score = sum(freq.get(w, 0) for w in s_words) / (len(s_words) ** 0.5)
            if re.search(r"\d+", sent):
                score *= 1.15
            scored.append((idx, score, sent))
        return scored

    def _count_syllables(self, word: str) -> int:
        word = re.sub(r"[^a-z]", "", word.lower())
        if not word:
            return 0
        if len(word) <= 3:
            return 1
        word = re.sub(r"(?:[^laeiouy]es|ed|[^laeiouy]e)$", "", word)
        word = re.sub(r"^y", "", word)
        vowels = re.findall(r"[aeiouy]{1,2}", word)
        return max(1, len(vowels))

    def compute_readability(self, text: str) -> Dict[str, Any]:
        """Compute Flesch Reading Ease and Flesch-Kincaid Grade Level for text."""
        words = re.findall(r"[A-Za-z0-9']+", text or "")
        sentences = [s for s in re.split(r"[.!?]+", text or "") if s.strip()]
        word_count = len(words)
        sentence_count = max(1, len(sentences))
        if word_count == 0:
            return {
                "grade_level": 1.0,
                "reading_ease": 100.0,
                "label": "Easy (Elementary)",
                "word_count": 0,
                "sentence_count": 0,
                "avg_sentence_length": 0.0,
            }
        syllables = sum(self._count_syllables(w) for w in words) or word_count
        asl = word_count / sentence_count
        asw = syllables / word_count
        grade = max(1.0, min(18.0, round(0.39 * asl + 11.8 * asw - 15.59, 1)))
        ease = max(0.0, min(100.0, round(206.835 - 1.015 * asl - 84.6 * asw, 1)))
        if grade <= 6.0:
            label = "Easy (Elementary)"
        elif grade <= 9.0:
            label = "Plain (Middle School)"
        elif grade <= 12.0:
            label = "Standard (High School)"
        else:
            label = "Complex (College+)"
        return {
            "grade_level": grade,
            "reading_ease": ease,
            "label": label,
            "word_count": word_count,
            "sentence_count": sentence_count,
            "avg_sentence_length": round(asl, 1),
        }

    # ---------- 1. AI Simplifier ----------
    def simplify(self, text: str, level: str = "simple") -> Dict[str, Any]:
        level = level.lower() if level.lower() in {"simple", "medium", "detailed"} else "simple"
        original_readability = self.compute_readability(text)
        if self.is_configured:
            try:
                system_prompt = (
                    "You are OmniBridge AI, an accessibility expert. Simplify the provided document text "
                    f"at a '{level}' explanation level. Return strict JSON with keys: "
                    "'simplified_text' (string), 'explanation' (string, beginner-friendly overview), "
                    "'key_terms' (array of objects with 'term' and 'plain_meaning')."
                )
                data = self._chat_json(system_prompt, text[:12000])
                simplified_readability = self.compute_readability(data.get("simplified_text", ""))
                data.update({
                    "level": level,
                    "is_demo": False,
                    "mode_used": "azure_openai",
                    "original_readability": original_readability,
                    "simplified_readability": simplified_readability,
                })
                return data
            except Exception:
                pass

        sentences = self._split_sentences(text)
        simplified_sentences = []
        replacements_made = []

        for sent in sentences:
            s = sent
            for complex_word, simple_word in PLAIN_LANGUAGE_MAP.items():
                pattern = re.compile(rf"\b{re.escape(complex_word)}\b", re.IGNORECASE)
                if pattern.search(s):
                    replacements_made.append({"term": complex_word, "plain_meaning": simple_word})
                    s = pattern.sub(simple_word, s)

            # Break very long sentences on clauses for simple/medium levels
            if level in {"simple", "medium"} and len(s) > 130 and (", " in s or "; " in s):
                parts = re.split(r";\s+|,\s+(?=(?:and|but|which|because|however|while)\b)", s)
                for p in parts:
                    p = p.strip().rstrip(",")
                    if p:
                        if not p.endswith((".", "!", "?")):
                            p += "."
                        simplified_sentences.append(p[0].upper() + p[1:])
            else:
                simplified_sentences.append(s)

        if level == "simple":
            selected = simplified_sentences[: max(4, min(8, len(simplified_sentences)))]
            explanation = (
                "Plain-language overview: This version uses shorter sentences and everyday words "
                "so the main message is easy to read quickly."
            )
        elif level == "medium":
            selected = simplified_sentences[: max(6, min(14, len(simplified_sentences)))]
            explanation = (
                "Balanced overview: Keeps important context and details while replacing dense phrasing "
                "with clearer wording."
            )
        else:
            selected = simplified_sentences
            explanation = (
                "Detailed accessible breakdown: Preserves all sections of the document while clarifying "
                "technical or formal terms."
            )

        # Deduplicate key terms and add top document terms if few replacements
        seen_terms = set()
        key_terms = []
        for item in replacements_made:
            t = item["term"].lower()
            if t not in seen_terms:
                seen_terms.add(t)
                key_terms.append(item)

        if len(key_terms) < 3:
            for kw in self._top_keywords(text, 5):
                if kw not in seen_terms:
                    seen_terms.add(kw)
                    key_terms.append({
                        "term": kw.capitalize(),
                        "plain_meaning": f"Frequently referenced topic in this document.",
                    })

        simplified_text = "\n\n".join(selected) if selected else text
        return {
            "simplified_text": simplified_text,
            "explanation": explanation,
            "key_terms": key_terms[:6],
            "level": level,
            "is_demo": True,
            "mode_used": "demo_fallback",
            "original_readability": original_readability,
            "simplified_readability": self.compute_readability(simplified_text),
        }

    # ---------- 2. Smart Summary ----------
    def summarize(self, text: str) -> Dict[str, Any]:
        if self.is_configured:
            try:
                system_prompt = (
                    "You are OmniBridge AI. Summarize the document clearly for accessibility. "
                    "Return strict JSON with keys: 'summary' (concise paragraph), "
                    "'key_points' (array of 3-6 concise bullet strings), "
                    "'highlights' (array of important dates, numbers, warnings, or critical facts)."
                )
                data = self._chat_json(system_prompt, text[:12000])
                data.update({"is_demo": False, "mode_used": "azure_openai"})
                return data
            except Exception:
                pass

        sentences = self._split_sentences(text)
        scored = self._score_sentences(sentences, text)
        top_by_score = sorted(scored, key=lambda x: x[1], reverse=True)
        top_indices = sorted(top_by_score[: max(2, min(4, len(sentences)))], key=lambda x: x[0])
        summary_text = " ".join(item[2] for item in top_indices) if top_indices else text[:400]

        key_points = [item[2] for item in top_by_score[: min(5, len(top_by_score))]]

        # Extract highlights containing numbers, percentages, dates, or warning words
        highlights = []
        for sent in sentences:
            if re.search(r"\b(\d+%|\d+\s*(?:mg|ml|days?|hours?|weeks?|months?|years?|am|pm)|\$\d+)\b", sent, re.I) or any(
                w in sent.lower() for w in ("important", "warning", "urgent", "deadline", "must", "do not", "never")
            ):
                if sent not in highlights:
                    highlights.append(sent)
            if len(highlights) >= 4:
                break

        if not highlights and key_points:
            highlights = key_points[:2]

        return {
            "summary": summary_text,
            "key_points": key_points,
            "highlights": highlights,
            "is_demo": True,
            "mode_used": "demo_fallback",
        }

    # ---------- 3. Language Translator ----------
    def translate(self, text: str, target_language: str) -> Dict[str, Any]:
        if self.is_configured:
            try:
                system_prompt = (
                    f"You are OmniBridge AI. Translate the document accurately into {target_language} "
                    "while keeping the tone clear and accessible. Return strict JSON with keys: "
                    "'translated_text' (string), 'target_language' (string), 'notes' (string)."
                )
                data = self._chat_json(system_prompt, text[:10000])
                data.update({"is_demo": False, "mode_used": "azure_openai"})
                return data
            except Exception:
                pass

        lang_key = target_language.strip()
        vocab = DEMO_PHRASE_TRANSLATIONS.get(lang_key, {})
        sentences = self._split_sentences(text)[:12]

        if lang_key == "English":
            translated_lines = sentences
            notes = "Displayed in original English."
        elif vocab:
            translated_lines = []
            for sent in sentences:
                words_in_sent = sent.split()
                converted = []
                matched_count = 0
                for w in words_in_sent:
                    clean_w = re.sub(r"[^a-zA-Z]", "", w).lower()
                    if clean_w in vocab:
                        converted.append(f"{vocab[clean_w]}")
                        matched_count += 1
                    else:
                        converted.append(w)
                prefix = f"[{lang_key} Demo] " if matched_count == 0 else ""
                translated_lines.append(prefix + " ".join(converted))
            notes = (
                f"Demo Mode: Applied local {lang_key} key-term translation. "
                "Configure Azure OpenAI in .env for full fluent neural translation."
            )
        else:
            translated_lines = [f"[{lang_key} Demo Preview] {s}" for s in sentences]
            notes = (
                f"Demo Mode: Full translation into {lang_key} requires Azure OpenAI credentials in .env."
            )

        return {
            "translated_text": "\n\n".join(translated_lines),
            "target_language": lang_key,
            "notes": notes,
            "is_demo": True,
            "mode_used": "demo_fallback",
        }

    # ---------- 4. Study Mode ----------
    def study_mode(self, text: str) -> Dict[str, Any]:
        if self.is_configured:
            try:
                system_prompt = (
                    "You are OmniBridge AI Study Tutor. From the document, generate study materials. "
                    "Return strict JSON with keys: "
                    "'revision_notes' (array of strings), "
                    "'topics' (array of topic strings), "
                    "'mcqs' (array of objects with 'question', 'options' [4 strings], 'correct_index' [0-3], 'explanation'), "
                    "'qa_pairs' (array of objects with 'question' and 'answer')."
                )
                data = self._chat_json(system_prompt, text[:12000])
                data.update({"is_demo": False, "mode_used": "azure_openai"})
                return data
            except Exception:
                pass

        sentences = self._split_sentences(text)
        topics = [kw.capitalize() for kw in self._top_keywords(text, 6)]
        scored = self._score_sentences(sentences, text)
        top_sents = [item[2] for item in sorted(scored, key=lambda x: x[1], reverse=True)[:6]]

        revision_notes = [f"Key concept: {s}" for s in top_sents[:5]]

        # Build MCQs from actual document sentences containing strong keywords
        mcqs = []
        for idx, sent in enumerate(top_sents[:3]):
            candidates = [w for w in re.findall(r"\b[a-zA-Z]{5,}\b", sent) if w.lower() not in STOPWORDS]
            if not candidates:
                continue
            target_word = candidates[0]
            blank_sent = re.sub(rf"\b{re.escape(target_word)}\b", "______", sent, count=1)
            distractors = [t for t in topics if t.lower() != target_word.lower()][:3]
            while len(distractors) < 3:
                fallback_pool = ["Process", "Standard", "Policy", "Review", "System"]
                distractors.append(fallback_pool[len(distractors) % len(fallback_pool)])
            options = [target_word, distractors[0], distractors[1], distractors[2]]
            # Deterministic rotation so correct answer isn't always index 0
            shift = idx % 4
            rotated = options[-shift:] + options[:-shift]
            correct_idx = rotated.index(target_word)
            mcqs.append({
                "question": f"Fill in the blank based on the document: \"{blank_sent}\"",
                "options": rotated,
                "correct_index": correct_idx,
                "explanation": f"In the source document, the exact term used is '{target_word}'.",
            })

        qa_pairs = []
        for i, sent in enumerate(top_sents[:4]):
            topic_label = topics[i] if i < len(topics) else "this section"
            qa_pairs.append({
                "question": f"What does the document state regarding {topic_label}?",
                "answer": sent,
            })

        return {
            "revision_notes": revision_notes,
            "topics": topics,
            "mcqs": mcqs,
            "qa_pairs": qa_pairs,
            "is_demo": True,
            "mode_used": "demo_fallback",
        }

    # ---------- 4b. Smart Flashcards ----------
    def generate_flashcards(self, text: str, topic: str = "", count: int = 10) -> Dict[str, Any]:
        topic_clean = (topic or "").strip()
        target_count = max(3, min(20, int(count or 10)))

        if self.is_configured:
            try:
                topic_clause = f" Focus specifically on the topic: '{topic_clean}'." if topic_clean else ""
                system_prompt = (
                    "You are OmniBridge AI Flashcard Tutor. Generate concise, accurate Q&A study flashcards "
                    f"strictly grounded in the provided document.{topic_clause} "
                    f"Generate up to {target_count} flashcards. Return strict JSON with keys: "
                    "'flashcards' (array of objects with 'id' (int), 'question' (string), 'answer' (string), 'topic' (string)), "
                    "'topics' (array of topic strings)."
                )
                data = self._chat_json(system_prompt, text[:12000])
                data.update({
                    "topic_filter": topic_clean,
                    "is_demo": False,
                    "mode_used": "azure_openai",
                })
                return data
            except Exception:
                pass

        sentences = self._split_sentences(text)
        keywords = self._top_keywords(text, 8)
        topics = [kw.capitalize() for kw in keywords]

        # Score and optionally prioritize sentences matching the requested topic
        scored = self._score_sentences(sentences, text)
        if topic_clean:
            matching = [item for item in scored if topic_clean.lower() in item[2].lower()]
            others = [item for item in scored if topic_clean.lower() not in item[2].lower()]
            ordered_sents = [item[2] for item in sorted(matching, key=lambda x: x[1], reverse=True)] + [
                item[2] for item in sorted(others, key=lambda x: x[1], reverse=True)
            ]
        else:
            ordered_sents = [item[2] for item in sorted(scored, key=lambda x: x[1], reverse=True)]

        flashcards: List[Dict[str, Any]] = []
        seen_questions = set()

        def add_card(question: str, answer: str, card_topic: str) -> None:
            q_norm = question.strip().lower()
            if not question.strip() or not answer.strip() or q_norm in seen_questions:
                return
            seen_questions.add(q_norm)
            flashcards.append({
                "id": len(flashcards) + 1,
                "question": question.strip(),
                "answer": answer.strip(),
                "topic": card_topic,
            })

        # Pass 1: Definition & explanation cards from sentences
        for idx, sent in enumerate(ordered_sents):
            if len(flashcards) >= target_count:
                break
            sent_words = [
                w for w in re.findall(r"\b[A-Za-z][A-Za-z-]{3,}\b", sent) if w.lower() not in STOPWORDS
            ]
            card_topic = topic_clean or next(
                (kw.capitalize() for kw in keywords if kw in sent.lower()),
                topics[idx % len(topics)] if topics else "Key Concept",
            )

            def_match = re.match(r"^([A-Z][A-Za-z0-9\s\-]{2,45}?)\s+(?:is|are|refers to|means)\s+(.+)$", sent)
            if def_match:
                subject = def_match.group(1).strip()
                add_card(f"What is {subject} according to the document?", sent, card_topic)
                continue

            if sent_words:
                focus_word = next(
                    (w for w in sent_words if w.lower() in keywords),
                    sent_words[0],
                )
                if idx % 3 == 1:
                    blanked = re.sub(rf"\b{re.escape(focus_word)}\b", "______", sent, count=1)
                    add_card(
                        f"Complete this key concept from the document:\n\"{blanked}\"",
                        f"{focus_word} — {sent}",
                        card_topic,
                    )
                else:
                    add_card(
                        f"What does the document explain about '{focus_word}'?",
                        sent,
                        card_topic,
                    )

        # Pass 2: Plain-language vocabulary cards if still under target_count
        if len(flashcards) < target_count:
            lowered_text = text.lower()
            for complex_word, simple_word in PLAIN_LANGUAGE_MAP.items():
                if len(flashcards) >= target_count:
                    break
                if re.search(rf"\b{re.escape(complex_word)}\b", lowered_text):
                    add_card(
                        f"In plain language, what does '{complex_word}' mean?",
                        f"{simple_word.capitalize()}.",
                        topic_clean or "Vocabulary",
                    )

        # Pass 3: Additional keyword/concept recall cards from remaining sentences
        if len(flashcards) < target_count:
            for sent in ordered_sents:
                if len(flashcards) >= target_count:
                    break
                words = [w for w in re.findall(r"\b[A-Za-z]{5,}\b", sent) if w.lower() not in STOPWORDS]
                if len(words) >= 2:
                    kw = words[-1]
                    card_topic = topic_clean or (topics[0] if topics else "Review")
                    add_card(
                        f"Why is '{kw}' mentioned in this section?",
                        sent,
                        card_topic,
                    )

        return {
            "flashcards": flashcards[:target_count],
            "topics": topics,
            "topic_filter": topic_clean,
            "is_demo": True,
            "mode_used": "demo_fallback",
        }

    # ---------- 5. Action Item Generator ----------
    def extract_actions(self, text: str) -> Dict[str, Any]:
        if self.is_configured:
            try:
                system_prompt = (
                    "You are OmniBridge AI. Extract concrete tasks, action items, or next steps from the document. "
                    "Return strict JSON with key 'actions' as an array of objects with 'id' (int), "
                    "'task' (string), 'priority' ('High' | 'Medium' | 'Low'), and 'completed' (boolean false)."
                )
                data = self._chat_json(system_prompt, text[:12000])
                data.update({"is_demo": False, "mode_used": "azure_openai"})
                return data
            except Exception:
                pass

        sentences = self._split_sentences(text)
        actions = []
        for sent in sentences:
            lowered = sent.lower()
            if any(re.search(rf"\b{re.escape(v)}\b", lowered) for v in ACTION_VERBS):
                priority = (
                    "High"
                    if any(w in lowered for w in ("urgent", "immediately", "must", "deadline", "today", "important"))
                    else "Medium"
                )
                actions.append({
                    "id": len(actions) + 1,
                    "task": sent,
                    "priority": priority,
                    "completed": False,
                })
            if len(actions) >= 8:
                break

        if not actions and sentences:
            actions.append({
                "id": 1,
                "task": f"Review key information: {sentences[0]}",
                "priority": "Medium",
                "completed": False,
            })

        return {
            "actions": actions,
            "is_demo": True,
            "mode_used": "demo_fallback",
        }

    # ---------- 6. AI Reading Assistant (Document Q&A) ----------
    def ask_question(self, text: str, question: str) -> Dict[str, Any]:
        if self.is_configured:
            try:
                system_prompt = (
                    "You are OmniBridge AI Reading Assistant. Answer the user's question strictly using ONLY "
                    "the provided document content. If the answer cannot be found in the document, clearly state: "
                    "'I could not find that information in the uploaded document.' "
                    "Return strict JSON with keys: 'answer' (string), 'found_in_document' (boolean), "
                    "'supporting_quote' (string or null)."
                )
                prompt = f"DOCUMENT:\n{text[:12000]}\n\nQUESTION:\n{question}"
                data = self._chat_json(system_prompt, prompt)
                data.update({"is_demo": False, "mode_used": "azure_openai"})
                return data
            except Exception:
                pass

        q_words = [
            w for w in re.findall(r"\b[a-zA-Z0-9]{3,}\b", question.lower()) if w not in STOPWORDS
        ]
        if not q_words:
            return {
                "answer": "Please ask a more specific question about the uploaded document.",
                "found_in_document": False,
                "supporting_quote": None,
                "is_demo": True,
                "mode_used": "demo_fallback",
            }

        # Expand common question-intent synonyms for better local matching
        synonym_groups = {
            "medication": {"medication", "medicine", "drug", "tablet", "capsule", "dosage", "mg", "ml", "take", "daily"},
            "medicine": {"medication", "medicine", "drug", "tablet", "capsule", "dosage", "mg", "ml", "take", "daily"},
            "dosage": {"dosage", "mg", "ml", "tablet", "capsule", "twice", "once", "daily"},
            "deadline": {"deadline", "before", "within", "days", "friday", "monday", "thursday", "wednesday", "due", "schedule"},
            "when": {"before", "within", "days", "am", "pm", "daily", "morning", "evening", "schedule"},
            "task": {"complete", "submit", "review", "prepare", "schedule", "attend", "take", "monitor"},
            "instruction": {"take", "complete", "submit", "review", "follow", "monitor", "do not"},
        }
        expanded_terms = set(q_words)
        for qw in q_words:
            if qw in synonym_groups:
                expanded_terms.update(synonym_groups[qw])

        sentences = self._split_sentences(text)
        best_matches = []
        for sent in sentences:
            s_lower = sent.lower()
            exact_hits = sum(2 for qw in q_words if qw in s_lower)
            synonym_hits = sum(1 for st in expanded_terms if st in s_lower)
            score = exact_hits + synonym_hits
            if score > 0:
                best_matches.append((score, sent))

        best_matches.sort(key=lambda x: x[0], reverse=True)

        if not best_matches:
            return {
                "answer": "I could not find that information in the uploaded document. Try rephrasing your question using terms from the document.",
                "found_in_document": False,
                "supporting_quote": None,
                "is_demo": True,
                "mode_used": "demo_fallback",
            }

        top_quotes = [m[1] for m in best_matches[:2]]
        return {
            "answer": " ".join(top_quotes),
            "found_in_document": True,
            "supporting_quote": top_quotes[0],
            "is_demo": True,
            "mode_used": "demo_fallback",
        }


ai_service = AzureOpenAIService()
