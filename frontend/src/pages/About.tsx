import { useEffect, useRef, useState } from "react"

import { markdownHtml, presentationHtml } from "@/lib/presentationHtml"
import { useAbout, type Experience } from "@/context/AboutContext"

import { api } from "@/lib/api"
import { parseSkillGroups, type SkillGroup } from "@/lib/skillGroups"

export default function About() {
  const { about, loading } = useAbout()

  const [selectedLanguage, setSelectedLanguage] = useState<"original" | "en">(
    () => {
      return window.localStorage.getItem("blog-language") === "en"
        ? "en"
        : "original"
    },
  )

  const [translatedHeadline, setTranslatedHeadline] = useState<string | null>(
    null,
  )

  const [translatedAboutTitle, setTranslatedAboutTitle] =
    useState<string | null>(null)

  const [translatedAboutIntro, setTranslatedAboutIntro] =
    useState<string | null>(null)

  const [translatedBio, setTranslatedBio] = useState<string | null>(null)

  const [translatedCtaText, setTranslatedCtaText] = useState<string | null>(
    null,
  )

  const [translatedCtaTitle, setTranslatedCtaTitle] = useState<string | null>(
    null,
  )

  const [translatedCtaButtonLabel, setTranslatedCtaButtonLabel] =
    useState<string | null>(null)

  const [translatedSkills, setTranslatedSkills] =
    useState<SkillGroup[] | null>(null)

  const [translatedExperience, setTranslatedExperience] =
    useState<Experience[] | null>(null)

  const [translating, setTranslating] = useState(false)

  const [translationError, setTranslationError] = useState<string | null>(null)
  const translationRequestId = useRef(0)

  const handleLanguageChange = async (language: "original" | "en") => {
    if (!about) return

    if (language === "original") {
      translationRequestId.current += 1
      setTranslating(false)
      setTranslatedHeadline(null)

      setTranslatedAboutTitle(null)

      setTranslatedAboutIntro(null)

      setTranslatedBio(null)

      setTranslatedCtaText(null)

      setTranslatedCtaTitle(null)

      setTranslatedCtaButtonLabel(null)

      setTranslatedSkills(null)

      setTranslatedExperience(null)

      setTranslationError(null)

      setSelectedLanguage(language)

      return
    }

    const requestId = ++translationRequestId.current
    setSelectedLanguage(language)

    try {
      setTranslating(true)

      setTranslationError(null)

      const result = await api<{
        title?: string
        excerpt?: string
        content?: string
      }>("/posts/translate", {
        method: "POST",

        body: JSON.stringify({
          title: JSON.stringify({
            headline: about.headline,

            aboutTitle: about.aboutTitle,

            aboutIntro: about.aboutIntro,

            ctaTitle: about.ctaTitle,

            ctaButtonLabel: about.ctaButtonLabel,
          }),

          excerpt: JSON.stringify({ ctaText: about.ctaText }),

          content: JSON.stringify({
            bio: about.bio,
            skillGroups: parseSkillGroups(about.skills),
            experience: about.experience,
          }),

          structuredContent: true,

          sourceLanguage: "auto",

          targetLanguage: language,
        }),
      })
      if (requestId !== translationRequestId.current) return

      const translatedHeader = JSON.parse(result.title || "{}") as Partial<{
        headline: string

        aboutTitle: string

        aboutIntro: string

        ctaTitle: string

        ctaButtonLabel: string
      }>

      const translatedCta = JSON.parse(result.excerpt || "{}") as Partial<{
        ctaText: string
      }>

      const translatedPage = JSON.parse(result.content || "{}") as Partial<{
        bio: string
        skillGroups: SkillGroup[]
        experience: typeof about.experience
      }>

      setTranslatedHeadline(translatedHeader.headline || about.headline)

      setTranslatedAboutTitle(translatedHeader.aboutTitle || about.aboutTitle)

      setTranslatedAboutIntro(translatedHeader.aboutIntro || about.aboutIntro)

      setTranslatedCtaTitle(translatedHeader.ctaTitle || about.ctaTitle)

      setTranslatedCtaButtonLabel(
        translatedHeader.ctaButtonLabel || about.ctaButtonLabel,
      )

      setTranslatedCtaText(translatedCta.ctaText || about.ctaText)

      setTranslatedBio(translatedPage.bio || about.bio)

      setTranslatedSkills(
        translatedPage.skillGroups || parseSkillGroups(about.skills),
      )

      setTranslatedExperience(translatedPage.experience || about.experience)

      setSelectedLanguage(language)
    } catch (error) {
      if (requestId !== translationRequestId.current) return
      setTranslationError(
        error instanceof Error
          ? error.message
          : "No se pudo traducir esta página",
      )
    } finally {
      if (requestId === translationRequestId.current) setTranslating(false)
    }
  }

  useEffect(() => {
    const handleExternalLanguageChange = (event: Event) => {
      void handleLanguageChange(
        (event as CustomEvent<"original" | "en">).detail,
      )
    }

    window.addEventListener(
      "blog-language-change",
      handleExternalLanguageChange,
    )

    if (window.localStorage.getItem("blog-language") === "en" && about) {
      void handleLanguageChange("en")
    }

    return () =>
      window.removeEventListener(
        "blog-language-change",
        handleExternalLanguageChange,
      )
  }, [about?.id])

  if (loading || !about) return null

  const displayedHeadline = translatedHeadline ?? about.headline

  const displayedAboutTitle = translatedAboutTitle ?? about.aboutTitle

  const displayedAboutIntro = translatedAboutIntro ?? about.aboutIntro

  const displayedBio = translatedBio ?? about.bio

  const displayedCtaText = translatedCtaText ?? about.ctaText

  const displayedCtaTitle = translatedCtaTitle ?? about.ctaTitle

  const displayedCtaButtonLabel =
    translatedCtaButtonLabel ?? about.ctaButtonLabel

  const displayedSkills =
    translatedSkills ?? parseSkillGroups(about.skills)

  const displayedExperience = translatedExperience ?? about.experience

  const displayedHeadlineHtml = presentationHtml(displayedHeadline)

  const displayedAboutIntroHtml = presentationHtml(displayedAboutIntro)

  const displayedBioHtml = presentationHtml(displayedBio)

  return (
    <div
      style={{
        maxWidth: 860,
        margin: "0 auto",
        padding: "clamp(40px, 6vw, 72px) 24px 80px",
      }}
    >
      {/* Header */}
      <div style={{ marginBottom: 56 }}>
        <div className="about-profile-banner">
          <img
            className="about-profile-banner-avatar"
            src={about.avatarImage}
            alt={about.name}
          />
          <div className="about-profile-banner-info">
            <div className="about-profile-banner-name">{about.name}</div>
            <div className="about-profile-banner-handle">{about.handle}</div>
          </div>
        </div>
        <div style={{ margin: "18px 0 14px" }}>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.6875rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--accent)",
            }}
          >
            {displayedAboutTitle ||
              (selectedLanguage === "en" ? "About me" : "Sobre mí")}
          </div>
        </div>
        <div
          className="about-profile-header"
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 36,
            flexWrap: "wrap",
            marginTop: 28,
          }}
        >
          <div style={{ flex: 1, minWidth: 260 }}>
            <div
              className="prose-blog about-biography"
              style={{
                fontSize: "1.0625rem",
                color: "var(--muted-fg)",
                lineHeight: 1.8,
                margin: "0 0 20px",
              }}
              dangerouslySetInnerHTML={{ __html: displayedHeadlineHtml }}
            ></div>
            {displayedAboutIntro && (
              <div
                className="prose-blog about-biography"
                style={{
                  fontSize: "1.0625rem",
                  color: "var(--muted-fg)",
                  lineHeight: 1.8,
                  margin: "0 0 20px",
                }}
                dangerouslySetInnerHTML={{ __html: displayedAboutIntroHtml }}
              ></div>
            )}
            <div
              className="prose-blog about-biography"
              style={{
                fontSize: "1.0625rem",
                color: "var(--muted-fg)",
                lineHeight: 1.8,
              }}
              dangerouslySetInnerHTML={{ __html: displayedBioHtml }}
            />
          </div>
        </div>
      </div>

      <div style={{ borderTop: "1px solid var(--border)", marginBottom: 48 }} />

      {/* Skills */}
      <div style={{ marginBottom: 56 }}>
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "1.375rem",
            fontWeight: 600,
            margin: "0 0 20px",
          }}
        >
          {selectedLanguage === "en"
            ? "Technologies & areas of expertise"
            : "Tecnologías & áreas de expertise"}
        </h2>
        <div style={{ display: "grid", gap: 24 }}>
          {displayedSkills.map((group, groupIndex) => (
            <section key={`${group.title}-${groupIndex}`}>
              {group.title && (
                <h3 style={{ fontSize: "1rem", margin: "0 0 12px" }}>
                  {group.title}
                </h3>
              )}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {group.skills.map((skill) => (
                  <span
                    key={skill}
                    style={{
                      padding: "7px 14px",
                      border: "1px solid var(--border)",
                      borderRadius: 100,
                      fontSize: "0.875rem",
                      color: "var(--muted-fg)",
                      backgroundColor: "var(--muted)",
                      fontFamily: "var(--font-mono)",
                      transition: "all 0.15s",
                      cursor: "default",
                    }}
                    onMouseOver={(event) => {
                      event.currentTarget.style.borderColor = "var(--accent)"
                      event.currentTarget.style.color = "var(--foreground)"
                    }}
                    onMouseOut={(event) => {
                      event.currentTarget.style.borderColor = "var(--border)"
                      event.currentTarget.style.color = "var(--muted-fg)"
                    }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div style={{ borderTop: "1px solid var(--border)", marginBottom: 48 }} />

      {/* Experience */}
      <div style={{ marginBottom: 56 }}>
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "1.375rem",
            fontWeight: 600,
            margin: "0 0 28px",
          }}
        >
          {selectedLanguage === "en" ? "Experience" : "Experiencia"}
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          {displayedExperience.map((item, i) => (
            <div
              key={item.id}
              className="experience-timeline-item"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                padding: "24px 0",
                borderBottom:
                  i < about.experience.length - 1
                    ? "1px solid var(--border)"
                    : "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 8,
                  fontSize: "0.8125rem",
                  lineHeight: 1.5,
                }}
              >
                <span
                  style={{
                    color: "var(--muted-fg)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {item.period}
                </span>
                <span aria-hidden="true" style={{ color: "var(--subtext)" }}>
                  ·
                </span>
                <span style={{ color: "var(--subtext)" }}>{item.company}</span>
              </div>
              <h3
                style={{
                  fontWeight: 600,
                  fontSize: "1rem",
                  margin: 0,
                }}
              >
                {item.role}
              </h3>
              <div
                className="prose-blog"
                style={{
                  fontSize: "0.9rem",
                  marginTop: 0,
                }}
                dangerouslySetInnerHTML={{
                  __html: markdownHtml(item.description),
                }}
              ></div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ borderTop: "1px solid var(--border)", marginBottom: 48 }} />

      {/* Contact CTA */}
      <div
        style={{
          padding: "36px 40px",

          backgroundColor: "var(--card)",

          border: "1px solid var(--border)",

          borderRadius: 12,

          display: "flex",

          alignItems: "center",

          justifyContent: "space-between",

          gap: 24,

          flexWrap: "wrap",
        }}
      >
        <div>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.25rem",
              fontWeight: 600,
              margin: "0 0 6px",
            }}
          >
            {displayedCtaTitle}
          </h3>
          <p
            style={{
              color: "var(--muted-fg)",
              margin: 0,
              fontSize: "0.9375rem",
            }}
          >
            {displayedCtaText}
          </p>
        </div>
        <a
          href={`mailto:${about.email}`}
          style={{
            padding: "11px 24px",

            backgroundColor: "var(--accent)",

            color: "var(--accent-fg)",

            borderRadius: 6,

            textDecoration: "none",

            fontSize: "0.9375rem",

            fontWeight: 600,

            whiteSpace: "nowrap",

            transition: "opacity 0.15s",

            flexShrink: 0,
          }}
          onMouseOver={(e) => (e.currentTarget.style.opacity = "0.85")}
          onMouseOut={(e) => (e.currentTarget.style.opacity = "1")}
        >
          {displayedCtaButtonLabel}
        </a>
      </div>
    </div>
  )
}
