import { useEffect, useRef, useState } from "react"
import { Link, useParams } from "react-router"
import { api } from "@/lib/api"
import { markdownHtml } from "@/lib/presentationHtml"
import type { Interview, InterviewModality, InterviewQuestion } from "@/lib/interviews"
import { siteText, type SiteLanguage } from "@/lib/siteText"

interface InterviewWithModality extends Interview {
  modality: InterviewModality
}

interface TranslatedInterview {
  guestRole?: string
  guestSpecialty?: string
  introduction?: string
  questions?: InterviewQuestion[]
  reflection?: string
  guestProfile?: string
  modalityTitle?: string
}

function isLinkedinProfileUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (
      url.protocol === "https:" &&
      ["linkedin.com", "www.linkedin.com"].includes(url.hostname.toLowerCase()) &&
      url.pathname.startsWith("/in/") &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}

export default function InterviewDetail() {
  const { id } = useParams<{ id: string }>()
  const [interview, setInterview] = useState<InterviewWithModality | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [language, setLanguage] = useState<SiteLanguage>(() =>
    window.localStorage.getItem("blog-language") === "en" ? "en" : "original",
  )
  const [translated, setTranslated] = useState<TranslatedInterview | null>(null)
  const [translatedTitle, setTranslatedTitle] = useState<string | null>(null)
  const [translatedSummary, setTranslatedSummary] = useState<string | null>(null)
  const [translationError, setTranslationError] = useState("")
  const [translating, setTranslating] = useState(false)
  const [photoFailed, setPhotoFailed] = useState(false)
  const [audioUrl, setAudioUrl] = useState("")
  const [audioLoading, setAudioLoading] = useState(false)
  const [audioError, setAudioError] = useState("")
  const requestId = useRef(0)
  const text = siteText[language]

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError("")

    api<InterviewWithModality>(`/interviews/${encodeURIComponent(id ?? "")}`)
      .then((result) => {
        if (!cancelled) setInterview(result)
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : text.interviewsLoadError,
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    let cancelled = false
    setAudioUrl("")
    setAudioError("")
    if (!interview?.hasAudio) return

    setAudioLoading(true)
    api<{ url: string }>(`/interviews/${encodeURIComponent(interview.id)}/audio-url`)
      .then((result) => {
        if (!cancelled) setAudioUrl(result.url)
      })
      .catch((loadError) => {
        if (!cancelled) {
          setAudioError(
            loadError instanceof Error
              ? loadError.message
              : text.interviewAudioLoadError,
          )
        }
      })
      .finally(() => {
        if (!cancelled) setAudioLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [interview?.id, interview?.hasAudio, text.interviewAudioLoadError])

  useEffect(() => {
    const handleLanguageChange = (event: Event) => {
      const selectedLanguage = (event as CustomEvent<SiteLanguage>).detail
      if (selectedLanguage === "original" || selectedLanguage === "en") {
        setLanguage(selectedLanguage)
      }
    }

    window.addEventListener("blog-language-change", handleLanguageChange)
    return () =>
      window.removeEventListener("blog-language-change", handleLanguageChange)
  }, [])

  useEffect(() => {
    setPhotoFailed(!interview?.guestPhoto)
  }, [interview?.guestPhoto])

  useEffect(() => {
    if (!interview || language !== "en") {
      setTranslated(null)
      setTranslatedTitle(null)
      setTranslatedSummary(null)
      setTranslationError("")
      return
    }

    const currentRequestId = ++requestId.current
    let cancelled = false
    setTranslating(true)
    setTranslationError("")

    api<{
      title?: string
      excerpt?: string
      content?: string
    }>("/posts/translate", {
      method: "POST",
      body: JSON.stringify({
        title: interview.title,
        excerpt: interview.summary,
        content: JSON.stringify({
          guestRole: interview.guestRole,
          guestSpecialty: interview.guestSpecialty,
          introduction: interview.introduction || interview.content,
          questions: interview.questions,
          reflection: interview.reflection,
          guestProfile: interview.guestProfile,
          modalityTitle: interview.modality.title,
        }),
        structuredContent: true,
        sourceLanguage: "auto",
        targetLanguage: "en",
      }),
    })
      .then((result) => {
        if (cancelled || currentRequestId !== requestId.current) return
        const content = JSON.parse(result.content || "{}") as TranslatedInterview
        setTranslated(content)
        setTranslatedTitle(result.title ?? interview.title)
        setTranslatedSummary(result.excerpt ?? interview.summary)
      })
      .catch((translationFailure) => {
        if (cancelled || currentRequestId !== requestId.current) return
        setTranslationError(
          translationFailure instanceof Error
            ? translationFailure.message
            : text.translationFailed,
        )
      })
      .finally(() => {
        if (!cancelled && currentRequestId === requestId.current) {
          setTranslating(false)
        }
      })

    return () => {
      cancelled = true
      if (currentRequestId === requestId.current) requestId.current += 1
    }
  }, [interview, language])

  const backToInterviews = (
    <Link
      to="/"
      state={{ scrollTo: "voces" }}
      className="editorial-filter editorial-interview-back"
    >
      <span aria-hidden="true">←</span> {text.backToInterviews}
    </Link>
  )

  if (loading) {
    return (
      <div className="editorial-wrap editorial-interview-detail-page">
        {backToInterviews}
        <p role="status" className="editorial-message">
          {text.loadingInterviews}
        </p>
      </div>
    )
  }

  if (error || !interview) {
    return (
      <div className="editorial-wrap editorial-interview-detail-page">
        {backToInterviews}
        <section role={error ? "alert" : "status"} className="editorial-message">
          {error || text.interviewNotFound}
        </section>
      </div>
    )
  }

  const introduction =
    (translated?.introduction ?? interview.introduction) || interview.content
  const questions = translated?.questions ?? interview.questions
  const linkedinAllowed =
    interview.linkedinAuthorized &&
    isLinkedinProfileUrl(interview.guestLinkedinUrl)

  return (
    <div className="editorial-wrap editorial-interview-detail-page">
      {backToInterviews}
      <article className="editorial-interview-detail">
        <header className="editorial-interview-detail-header">
          <p className="editorial-eyebrow">
            {translated?.modalityTitle ?? interview.modality.title}
          </p>
          <h1>{translatedTitle ?? interview.title}</h1>
          {(translatedSummary ?? interview.summary) && (
            <p className="editorial-interview-detail-summary">
              {translatedSummary ?? interview.summary}
            </p>
          )}
        </header>

        <div
          className={`editorial-interview-top-grid${interview.hasAudio ? " has-audio" : ""}`}
        >
          <section
            className="editorial-interview-guest"
            aria-label={text.interviewGuestProfile}
          >
            {interview.guestPhoto && !photoFailed ? (
              <img
                src={interview.guestPhoto}
                alt={interview.guestName}
                onError={() => setPhotoFailed(true)}
              />
            ) : (
              <div
                className="editorial-interview-guest-placeholder"
                aria-hidden="true"
              >
                {interview.guestName
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0]?.toLocaleUpperCase())
                  .join("")}
              </div>
            )}
            <div>
              <h2>{interview.guestName}</h2>
              <p>{translated?.guestRole ?? interview.guestRole}</p>
              <p>{translated?.guestSpecialty ?? interview.guestSpecialty}</p>
            </div>
          </section>

          {interview.hasAudio && (
            <section
              className="editorial-interview-audio-panel"
              aria-label={text.interviewAudio}
            >
              <h2>
                <span aria-hidden="true">♪</span>
                {text.interviewAudio}
              </h2>
              {audioLoading && (
                <p role="status" className="editorial-message">
                  {text.loadingInterviewAudio}
                </p>
              )}
              {audioError && (
                <p role="alert" className="editorial-message">
                  {audioError}
                </p>
              )}
              {audioUrl && (
                <audio controls preload="metadata" src={audioUrl}>
                  Tu navegador no permite reproducir este audio.
                </audio>
              )}
            </section>
          )}
        </div>

        <div className="editorial-interview-content-grid">
          <section
            className="editorial-interview-conversation-card"
            aria-label={text.interviewConversation}
          >
            <p className="editorial-interview-section-kicker">
              {text.interviewConversation}
            </p>
            {introduction && (
              <>
                <h2>{text.interviewIntroduction}</h2>
                <div
                  className="prose-blog"
                  dangerouslySetInnerHTML={{
                    __html: markdownHtml(introduction),
                  }}
                />
              </>
            )}
            {questions.length > 0 && (
              <section className="editorial-interview-questions">
                <h2>{text.interviewQuestions}</h2>
                <ol className="editorial-interview-qa-list">
                  {questions.map((item, index) => (
                    <li key={`${interview.id}-question-${index}`}>
                      <h3>
                        <span>
                          {text.interviewInterviewer} · {text.interviewQuestion}{" "}
                          {index + 1}
                        </span>
                        {item.question}
                      </h3>
                      <p className="editorial-interview-answer-label">
                        {text.interviewAnswer}: {interview.guestName}
                      </p>
                      <div
                        className="prose-blog"
                        dangerouslySetInnerHTML={{
                          __html: markdownHtml(item.answer),
                        }}
                      />
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </section>

          <aside className="editorial-interview-sidebar">
            {(interview.guestProfile || linkedinAllowed) && (
              <section className="editorial-interview-sidebar-card">
                <p className="editorial-interview-section-kicker">
                  {text.interviewAboutGuest}
                </p>
                <h2>{text.interviewGuestProfile}</h2>
                {interview.guestProfile && (
                  <p>{translated?.guestProfile ?? interview.guestProfile}</p>
                )}
                {linkedinAllowed && (
                  <a
                    href={interview.guestLinkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {text.interviewLinkedIn} ↗
                  </a>
                )}
              </section>
            )}
          </aside>
        </div>

        {interview.reflection && (
          <section className="editorial-interview-reflection-card">
            <p className="editorial-interview-section-kicker">
              {text.interviewPerspective}
            </p>
            <h2>{text.interviewReflection}</h2>
            <div
              className="prose-blog"
              dangerouslySetInnerHTML={{
                __html: markdownHtml(
                  translated?.reflection ?? interview.reflection,
                ),
              }}
            />
          </section>
        )}

        {translating && (
          <p role="status" className="editorial-message">
            {text.translatingInterview}
          </p>
        )}
        {translationError && (
          <p role="alert" className="editorial-message">
            {translationError}
          </p>
        )}
      </article>
      {backToInterviews}
    </div>
  )
}
