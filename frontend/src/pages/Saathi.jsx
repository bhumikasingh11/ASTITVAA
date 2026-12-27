import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  chatSaathi,
  draftSaathiComplaint,
  getAudioConfig,
  transcribeAudio,
  translateSaathiPlan,
} from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import { useAudioRecorder } from "../hooks/useAudioRecorder";
import { useSpeechSynthesis } from "../hooks/useSpeechSynthesis";
import ActionPlan from "../components/ActionPlan";
import ErrorBanner from "../components/ErrorBanner";

const PATHWAYS = [
  { id: "worker", label: "Worker", desc: "Wages, safety, exploitation, disputes" },
  { id: "woman", label: "Woman", desc: "Safety, harassment, violence, POSH" },
  { id: "child", label: "Child", desc: "Child labour, abuse, protection (1098)" },
  { id: "unsure", label: "Not Sure", desc: "Tell us what happened — we will guide you" },
];

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "hi-Latn", label: "Hinglish" },
];

export default function Saathi() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [pathway, setPathway] = useState("worker");
  const [targetLang, setTargetLang] = useState("en");
  const [conversationId, setConversationId] = useState(null);
  const [turns, setTurns] = useState([]);
  const [latestResult, setLatestResult] = useState(null);
  const [englishBaseline, setEnglishBaseline] = useState(null);

  const [input, setInput] = useState("");
  const [lastTranscript, setLastTranscript] = useState("");
  const [sending, setSending] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [retryingTrans, setRetryingTrans] = useState(false);
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [audioAvailable, setAudioAvailable] = useState(true);

  const { speaking, voiceNotice, speak, stop } = useSpeechSynthesis();

  useEffect(() => {
    getAudioConfig()
      .then((cfg) => setAudioAvailable(!!cfg.turn_by_turn_available))
      .catch(() => setAudioAvailable(false));
  }, []);

  const handleRecorded = useCallback(
    async (blob, filename) => {
      setTranscribing(true);
      setError("");
      try {
        const res = await transcribeAudio(blob, targetLang === "hi-Latn" ? "" : targetLang, filename);
        if (res.fallback || !res.text) {
          setError(res.error || "Could not transcribe recording. Please retry or type.");
          return;
        }
        setLastTranscript(res.text);
        setInput((prev) => (prev ? `${prev} ${res.text}` : res.text));
      } catch (err) {
        setError(getErrorMessage(err, "Audio transcription failed. Please retry or type your message."));
      } finally {
        setTranscribing(false);
      }
    },
    [targetLang]
  );

  const recorder = useAudioRecorder({ maxSeconds: 60, onRecorded: handleRecorded });

  const sendMessage = async (textOverride = null) => {
    const msg = (textOverride ?? input).trim();
    if (!msg || sending) return;
    setError("");
    setSending(true);

    const historyPayload = turns.map((t) => ({
      role: t.role,
      content: t.content,
      language: t.language,
      english_content: t.english_content,
    }));

    try {
      const data = await chatSaathi({
        conversation_id: conversationId,
        message: msg,
        pathway,
        category: latestResult?.ai_response?.category || null,
        target_language: targetLang,
        history: historyPayload,
        original_transcript: lastTranscript || null,
        save: isAuthenticated,
      });

      if (data.id) setConversationId(data.id);
      setLatestResult(data);
      if (data.target_language === "en" && data.ai_response) {
        setEnglishBaseline(data.ai_response);
      } else if (!englishBaseline) {
        setEnglishBaseline(data.ai_response);
      }

      setTurns((prev) => [
        ...prev,
        {
          role: "user",
          content: msg,
          language: data.original_language,
          english_content: data.english_text,
          transcript: lastTranscript || null,
        },
        {
          role: "assistant",
          content: data.ai_response?.reply || data.ai_response?.summary || "",
          language: data.target_language,
        },
      ]);
      setInput("");
      setLastTranscript("");
    } catch (err) {
      setError(getErrorMessage(err, "Saathi could not respond right now. Please retry."));
    } finally {
      setSending(false);
    }
  };

  // Switch language mid-conversation without losing context
  const handleLanguageChange = async (newLang) => {
    const prevLang = targetLang;
    setTargetLang(newLang);
    if (!latestResult?.ai_response || newLang === prevLang) return;

    setRetryingTrans(true);
    setError("");
    try {
      const sourceObj = newLang === "en" && englishBaseline ? englishBaseline : latestResult.ai_response;
      const sourceLang = newLang === "en" && englishBaseline ? "en" : latestResult.target_language || "en";
      if (newLang === "en" && englishBaseline) {
        setLatestResult((prev) => ({
          ...prev,
          target_language: "en",
          ai_response: englishBaseline,
          translation: { ...prev.translation, target_language: "en", failed: false, fallback: false, error: null },
        }));
      } else {
        const res = await translateSaathiPlan({
          ai_response: sourceObj,
          source_language: sourceLang,
          target_language: newLang,
        });
        setLatestResult((prev) => ({
          ...prev,
          target_language: newLang,
          ai_response: res.ai_response,
          translation: {
            ...prev.translation,
            target_language: newLang,
            failed: !!res.translation?.fallback && newLang !== "hi-Latn",
            fallback: !!res.translation?.fallback,
            error: res.translation?.error || null,
          },
        }));
      }
    } catch (err) {
      setError(getErrorMessage(err, "Language switch translation failed. You can retry."));
    } finally {
      setRetryingTrans(false);
    }
  };

  const handleRetryTranslation = async () => {
    if (!latestResult?.ai_response) return;
    setRetryingTrans(true);
    setError("");
    try {
      const res = await translateSaathiPlan({
        ai_response: englishBaseline || latestResult.ai_response,
        source_language: "en",
        target_language: targetLang,
      });
      setLatestResult((prev) => ({
        ...prev,
        ai_response: res.ai_response,
        translation: {
          ...prev.translation,
          failed: !!res.translation?.fallback,
          fallback: !!res.translation?.fallback,
          error: res.translation?.error || null,
        },
      }));
    } catch (err) {
      setError(getErrorMessage(err, "Retry failed. Please check connection."));
    } finally {
      setRetryingTrans(false);
    }
  };

  const handleGenerateDraft = async () => {
    if (turns.length === 0) return;
    setGeneratingDraft(true);
    setError("");
    try {
      const d = await draftSaathiComplaint({
        conversation_id: conversationId,
        pathway,
        category: latestResult?.ai_response?.category || null,
        target_language: targetLang,
        summary_context: latestResult?.ai_response?.summary || "",
        history: turns,
      });
      setDraft(d);
    } catch (err) {
      setError(getErrorMessage(err, "Could not generate complaint draft right now."));
    } finally {
      setGeneratingDraft(false);
    }
  };

  const handleUseDraftInMyCases = () => {
    if (!draft) return;
    navigate("/my-cases/new", {
      state: {
        prefill: {
          saathi_request_id: conversationId,
          pathway: draft.pathway || pathway,
          category: draft.category || "Other",
          title: draft.title || "",
          description: latestResult?.ai_response?.summary || turns.filter((t) => t.role === "user").map((t) => t.content).join("\n"),
          draft_text: draft.body || "",
          original_transcript: turns.filter((t) => t.transcript).map((t) => t.transcript).join("\n") || null,
          original_language: latestResult?.original_language || targetLang,
          location_text: draft.location_text || "",
          incident_date: draft.incident_date || "",
          respondent_name: draft.respondent_name || "",
          amount_disputed: draft.amount_disputed || "",
        },
      },
    });
  };

  const handleChoice = (choice) => {
    const low = choice.toLowerCase();
    if (low.includes("draft")) {
      handleGenerateDraft();
      return;
    }
    if (low.includes("find") && low.includes("help")) {
      navigate("/find-help");
      return;
    }
    if (low.includes("retry")) {
      const lastUser = [...turns].reverse().find((t) => t.role === "user");
      if (lastUser) sendMessage(lastUser.content);
      return;
    }
    sendMessage(choice);
  };

  const handleReset = () => {
    stop();
    setConversationId(null);
    setTurns([]);
    setLatestResult(null);
    setEnglishBaseline(null);
    setDraft(null);
    setInput("");
    setLastTranscript("");
    setError("");
  };

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-peach tracking-[0.2em]">ASTITVA SAATHI</p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-offwhite mt-1">
            Rights & Protection Assistant
          </h1>
          <p className="text-white/55 text-sm mt-1">
            Speak or type in Hindi, English, or Hinglish. Get simple guidance, verified contacts, and complaint drafts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isAuthenticated && (
            <Link to="/saathi/history" className="btn-secondary !px-3.5 !py-2 text-xs">
              History
            </Link>
          )}
          {turns.length > 0 && (
            <button onClick={handleReset} className="btn-secondary !px-3.5 !py-2 text-xs">
              New Chat
            </button>
          )}
        </div>
      </div>

      {/* Emergency quick strip */}
      <div className="rounded-xl border border-white/10 bg-surface px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-white/60">In immediate danger? Official helplines:</span>
        <div className="flex flex-wrap gap-4 font-bold">
          <a href="tel:112" className="text-sunsetred hover:underline">112 Emergency</a>
          <a href="tel:181" className="text-peach hover:underline">181 Women</a>
          <a href="tel:1098" className="text-coral hover:underline">1098 Child</a>
          <a href="tel:15100" className="text-orange hover:underline">15100 Legal Aid</a>
        </div>
      </div>

      {/* Pathway selector + Language switcher */}
      <div className="card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-bold text-white/60 uppercase tracking-wider">1. Who needs support?</p>
          <div className="flex items-center gap-1.5 bg-elevated p-1 rounded-full border border-white/10">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => handleLanguageChange(l.code)}
                className={`text-xs font-semibold px-3 py-1 rounded-full transition-colors ${
                  targetLang === l.code
                    ? "bg-sunset text-[#1a1213]"
                    : "text-white/65 hover:text-offwhite"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {PATHWAYS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPathway(p.id)}
              className={`rounded-xl p-3 text-left border transition-all ${
                pathway === p.id
                  ? "border-coral bg-coral/15 text-offwhite"
                  : "border-white/10 bg-elevated/50 text-white/65 hover:border-white/25"
              }`}
            >
              <p className="text-sm font-bold">{p.label}</p>
              <p className="text-[11px] text-white/50 mt-0.5 leading-snug">{p.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {(error || recorder.error) && <ErrorBanner message={error || recorder.error} />}
      {voiceNotice && (
        <p className="text-xs text-orange bg-orange/10 border border-orange/30 rounded-xl px-4 py-2">
          {voiceNotice}
        </p>
      )}

      {/* Conversation thread */}
      {turns.length > 0 && (
        <div className="space-y-3">
          {turns.map((t, idx) => (
            <div
              key={idx}
              className={`rounded-xl2 p-4 text-sm leading-relaxed ${
                t.role === "user"
                  ? "bg-elevated border border-coral/25 ml-6 md:ml-16"
                  : "bg-surface border border-white/10 mr-6 md:mr-16"
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/40 mb-1">
                {t.role === "user" ? "You" : "Saathi"}
                {t.language && ` • ${t.language === "hi" ? "Hindi" : t.language === "hi-Latn" ? "Hinglish" : "English"}`}
              </p>
              <p className="text-offwhite/90 whitespace-pre-wrap">{t.content}</p>
            </div>
          ))}
        </div>
      )}

      {/* Composer: Voice + Text */}
      <div className="card p-5 space-y-3">
        <div className="flex items-start gap-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            rows={3}
            placeholder={
              targetLang === "hi"
                ? "अपनी बात हिंदी में लिखें या माइक दबाकर बोलें..."
                : targetLang === "hi-Latn"
                ? "Apni baat Hinglish mein likhein ya mic dabakar bolein..."
                : "Describe what happened, or tap the microphone to speak..."
            }
            className="input-field resize-y text-sm flex-1"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => (recorder.recording ? recorder.stop() : recorder.start())}
              disabled={transcribing || !recorder.supported}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all border ${
                recorder.recording
                  ? "bg-sunsetred/20 border-sunsetred text-offwhite animate-pulse"
                  : "bg-elevated border-white/15 text-offwhite hover:border-coral"
              } disabled:opacity-40`}
            >
              <span>{recorder.recording ? `■ Stop (${recorder.seconds}s)` : "🎤 Speak"}</span>
            </button>
            {transcribing && <span className="text-xs text-peach">Transcribing audio...</span>}
            {!audioAvailable && !transcribing && (
              <span className="text-[11px] text-white/40">Voice STT unavailable (key unset) — type anytime.</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => sendMessage()}
            disabled={!input.trim() || sending || transcribing}
            className="btn-primary !px-6 !py-2.5 text-sm disabled:opacity-40"
          >
            {sending ? "Understanding..." : turns.length > 0 ? "Send Reply" : "Ask Saathi"}
          </button>
        </div>

        {!isAuthenticated && (
          <p className="text-[11px] text-white/40">
            Guest mode active — conversations won't be saved.{" "}
            <Link to="/login" className="text-coral font-semibold hover:underline">Sign in</Link>{" "}
            to save history and create cases.
          </p>
        )}
      </div>

      {/* Structured Action Plan */}
      {latestResult && (
        <ActionPlan
          result={latestResult}
          onSelectChoice={handleChoice}
          onSpeak={(txt) => speak(txt, targetLang)}
          speaking={speaking}
          onStopSpeak={stop}
          onRetryTranslation={handleRetryTranslation}
          retryingTranslation={retryingTrans}
          onGenerateDraft={handleGenerateDraft}
          generatingDraft={generatingDraft}
        />
      )}

      {/* Generated Complaint Draft Card */}
      {draft && (
        <div className="card p-6 border-coral/35 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-coral tracking-wider uppercase">Generated Complaint Draft</p>
              <h3 className="text-lg font-extrabold text-offwhite mt-0.5">{draft.title}</h3>
            </div>
            <button onClick={handleUseDraftInMyCases} className="btn-primary !px-4 !py-2 text-xs">
              Edit & Save to My Cases →
            </button>
          </div>
          <p className="text-xs text-white/50">
            To: <span className="text-white/80">{draft.to_authority}</span> • Subject:{" "}
            <span className="text-white/80">{draft.subject}</span>
          </p>
          <textarea
            value={draft.body}
            onChange={(e) => setDraft({ ...draft, body: e.target.value })}
            rows={10}
            className="input-field text-xs leading-relaxed font-mono"
          />
          <p className="text-[11px] text-orange/90 bg-orange/10 border border-orange/25 rounded-lg p-3">
            {draft.disclaimer}
          </p>
        </div>
      )}
    </div>
  );
}
