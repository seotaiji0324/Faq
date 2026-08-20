import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpenText,
  ChatCircleDots,
  CheckCircle,
  Circle,
  CircleNotch,
  ClockCountdown,
  Headset,
  ListChecks,
  MagnifyingGlass,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
  SpeakerHigh,
  Waveform,
  X,
} from "@phosphor-icons/react";
import { findClosestFaq } from "./faq-match.js";

const topicCards = [
  { label: "접수 확인", keyword: "접수", icon: ListChecks },
  { label: "처리 기한", keyword: "기간", icon: ClockCountdown },
  { label: "심의 안내", keyword: "심의", icon: BookOpenText },
  { label: "개인정보 보호", keyword: "개인정보", icon: ShieldCheck, accent: true },
];

const assetBase = import.meta.env.BASE_URL || "/";
const faqDataUrl = import.meta.env.PROD ? `${assetBase}data/faqs.json` : "/api/faqs";

function resolveAudioUrl(audioUrl) {
  if (!audioUrl || /^(?:https?:)?\/\//.test(audioUrl) || audioUrl.startsWith("/")) {
    return audioUrl;
  }

  return `${assetBase}${audioUrl.replace(/^\.\//, "")}`;
}

function formatFaqNumber(id) {
  return String(id).padStart(2, "0");
}

export function App() {
  const [faqs, setFaqs] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState("");
  const [searchFeedback, setSearchFeedback] = useState("");
  const [dataStatus, setDataStatus] = useState("Databricks 연결 중");
  const audioRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFaqs() {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(faqDataUrl, { signal: controller.signal });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload.message || "FAQ를 불러오지 못했습니다.");
        }

        setFaqs(payload.faqs || []);
        setSelectedId((payload.faqs || [])[0]?.faq_id ?? null);
        setDataStatus(import.meta.env.PROD ? "Databricks 동기화본" : "Databricks 연결됨");
      } catch (loadError) {
        if (loadError.name !== "AbortError") {
          setError(loadError.message || "FAQ를 불러오지 못했습니다.");
        }
      } finally {
        setLoading(false);
      }
    }

    loadFaqs();
    return () => controller.abort();
  }, []);

  const filteredFaqs = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return faqs;
    return faqs.filter((faq) =>
      `${faq.question} ${faq.text_answer}`.toLowerCase().includes(normalized),
    );
  }, [faqs, query]);

  const selectedFaq = faqs.find((faq) => faq.faq_id === selectedId) || null;

  async function playFaq(faq) {
    const audio = audioRef.current;
    if (!audio) return;

    setAudioError("");
    audio.pause();
    audio.src = resolveAudioUrl(faq.audio_url);
    audio.load();

    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setAudioError("음성 재생이 차단되었습니다. 재생 버튼을 눌러주세요.");
    }
  }

  function selectFaq(faq) {
    setSelectedId(faq.faq_id);
    playFaq(faq);
  }

  async function togglePlayback() {
    if (!selectedFaq || !audioRef.current) return;
    if (audioRef.current.paused) {
      await playFaq(selectedFaq);
    } else {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }

  function chooseTopic(keyword) {
    setQuery(keyword);
    setSearchFeedback("");
    document.getElementById("faq-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleVoiceSearch(event) {
    event.preventDefault();
    const matchedFaq = findClosestFaq(query, faqs);

    if (!matchedFaq) {
      setSearchFeedback("비슷한 FAQ를 찾지 못했습니다. 다른 표현으로 질문해 주세요.");
      return;
    }

    setQuery(matchedFaq.question);
    setSearchFeedback(`“${matchedFaq.question}” 답변을 음성으로 안내합니다.`);
    selectFaq(matchedFaq);
    document.getElementById("support-answer")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#top" aria-label="보이스 FAQ 홈">
            <span className="brand-mark"><Headset weight="duotone" size={24} /></span>
            <span>Voice FAQ</span>
          </a>
          <nav className="primary-nav" aria-label="주요 메뉴">
            <a className="active" href="#top">홈</a>
            <a href="#faq-list">자주 묻는 질문</a>
            <a href="#support-answer">음성 상담</a>
            <a href="#security-note">이용 안내</a>
          </nav>
          <div className="header-status">
            <Circle size={9} weight="fill" />
            <span>음성 안내 운영 중</span>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-shade" aria-hidden="true" />
          <div className="hero-content">
            <h1 id="hero-title">무엇을 도와드릴까요?</h1>
            <form className="search-box" onSubmit={handleVoiceSearch}>
              <MagnifyingGlass size={22} aria-hidden="true" />
              <span className="sr-only">FAQ 검색</span>
              <input
                aria-label="FAQ 검색"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchFeedback("");
                }}
                placeholder="질문 또는 키워드를 검색해 보세요"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSearchFeedback("");
                  }}
                  aria-label="검색어 지우기"
                >
                  <X size={18} />
                </button>
              )}
              <button className="voice-search-button" type="submit" aria-label="유사한 FAQ 음성 답변 듣기">
                <Waveform size={20} weight="bold" />
              </button>
            </form>
            {searchFeedback && <p className="search-feedback" role="status">{searchFeedback}</p>}
          </div>
        </section>

        <section className="topic-strip" aria-label="FAQ 주제 바로가기">
          {topicCards.map(({ label, keyword, icon: Icon, accent }) => (
            <button
              className={`topic-card${accent ? " accent" : ""}`}
              key={label}
              type="button"
              onClick={() => chooseTopic(keyword)}
            >
              <Icon size={34} weight="duotone" />
              <span>{label}</span>
              <ArrowRight size={16} />
            </button>
          ))}
        </section>

        <section className="content-layout">
          <div className="faq-column" id="faq-list">
            <div className="section-heading">
              <div>
                <p className="section-kicker">KNOWLEDGE BASE</p>
                <h2>자주 묻는 질문</h2>
              </div>
              <span className="faq-count">{filteredFaqs.length}개의 질문</span>
            </div>

            {loading && (
              <div className="state-card loading-state">
                <CircleNotch className="spin" size={28} />
                <strong>FAQ를 불러오는 중입니다</strong>
                <span>잠시만 기다려 주세요.</span>
              </div>
            )}

            {!loading && error && (
              <div className="state-card error-state" role="alert">
                <ChatCircleDots size={30} />
                <strong>FAQ 연결을 확인해 주세요</strong>
                <span>{error}</span>
                <button type="button" onClick={() => window.location.reload()}>다시 시도</button>
              </div>
            )}

            {!loading && !error && filteredFaqs.length === 0 && (
              <div className="state-card">
                <MagnifyingGlass size={30} />
                <strong>검색 결과가 없습니다</strong>
                <span>다른 키워드로 검색해 보세요.</span>
              </div>
            )}

            <div className="faq-list">
              {filteredFaqs.map((faq) => {
                const selected = faq.faq_id === selectedId;
                return (
                  <button
                    type="button"
                    className={`faq-item${selected ? " selected" : ""}`}
                    key={faq.faq_id}
                    onClick={() => selectFaq(faq)}
                    aria-pressed={selected}
                  >
                    <span className="faq-number">{formatFaqNumber(faq.faq_id)}</span>
                    <span className="faq-question">{faq.question}</span>
                    <span className="faq-action">
                      {selected && isPlaying ? <Waveform size={22} /> : <SpeakerHigh size={22} />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="security-note" id="security-note">
              <ShieldCheck size={24} weight="duotone" />
              <p>
                <strong>개인정보 보호 안내</strong>
                본인 확인에 꼭 필요한 최소한의 정보만 공식 채널을 통해 제출해 주세요.
              </p>
            </div>
          </div>

          <aside className="assistant-card" id="support-answer" aria-live="polite">
            <div className="assistant-header">
              <img src={`${assetBase}assets/support-agent.png`} alt="보이스 FAQ 상담 안내원" />
              <div>
                <strong>FAQ 음성 안내</strong>
                <span><CheckCircle size={14} weight="fill" /> {dataStatus}</span>
              </div>
              <Headset size={25} />
            </div>

            <div className="conversation">
              {selectedFaq ? (
                <>
                  <div className="message-label">선택한 질문</div>
                  <div className="message question-message">{selectedFaq.question}</div>
                  <div className="message-label agent-label">음성 안내 답변</div>
                  <div className="message answer-message">{selectedFaq.text_answer}</div>
                </>
              ) : (
                <div className="empty-answer">
                  <ChatCircleDots size={34} />
                  <strong>질문을 선택해 주세요</strong>
                  <span>선택한 질문의 답변을 음성으로 안내합니다.</span>
                </div>
              )}
            </div>

            <div className="audio-control">
              <button
                type="button"
                onClick={togglePlayback}
                disabled={!selectedFaq}
                aria-label={isPlaying ? "음성 일시정지" : "음성 답변 재생"}
              >
                {isPlaying ? <PauseCircle size={34} weight="fill" /> : <PlayCircle size={34} weight="fill" />}
              </button>
              <div>
                <strong>{isPlaying ? "답변을 재생하고 있습니다" : "음성으로 답변 듣기"}</strong>
                <span>{audioError || "질문을 선택하면 자동으로 재생됩니다."}</span>
              </div>
              <SpeakerHigh size={22} />
            </div>
            <audio
              ref={audioRef}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              onError={() => {
                setIsPlaying(false);
                setAudioError("음성 파일을 불러오지 못했습니다.");
              }}
            />
          </aside>
        </section>
      </main>

      <footer>
        <span>Voice FAQ Support</span>
        <span>문자와 음성으로 더 빠른 고객 안내</span>
      </footer>
    </div>
  );
}
