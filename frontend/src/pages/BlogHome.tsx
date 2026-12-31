import { useEffect, useMemo, useRef, useState } from "react"

import { Link, useNavigate, useSearchParams } from "react-router"

import { LikeButton } from "@/components/LikeButton"
import FeaturedInterviewCard from "@/components/FeaturedInterviewCard"
import InterviewRow from "@/components/InterviewRow"
import PostCard, { PostCoverImage } from "@/components/PostCard"

import { useAbout, type AboutData } from "@/context/AboutContext"

import { usePosts } from "@/context/PostsContext"

import type { Post } from "@/data/posts"

import { api } from "@/lib/api"

import { markdownHtml, presentationHtml } from "@/lib/presentationHtml"

import type {
  Interview,
  InterviewData,
  InterviewModality,
} from "@/lib/interviews"

import { parseSkillGroups, type SkillGroup } from "@/lib/skillGroups"

import { categoryLabel, siteText, type SiteLanguage } from "@/lib/siteText"

const ARTICLE_LIMIT = 3

type TranslatedAbout = Partial<Pick<AboutData, "welcome" | "aboutTitle" | "aboutIntro" | "bio" | "ctaTitle" | "ctaText" | "ctaButtonLabel">> & {
  skillGroups?: SkillGroup[]
}

type TranslatedInterviewData = {
  modalities?: Array<Partial<InterviewModality> & { key: string }>

  interviews?: Array<Partial<Interview> & { id: string }>
}

const normalize = (value: string) =>
  value

    .normalize("NFD")

    .replace(/[\u0300-\u036f]/g, "")

    .toLocaleLowerCase("es")

type ProfessionalTopic = "digital-transformation" | "artificial-intelligence" | "leadership" | "technology-development"

const TOPIC_TERMS: Record<ProfessionalTopic, string[]> = {
  "digital-transformation": [
    "transformaciondigital",

    "digitaltransformation",

    "digitalstrategy",

    "transformacionempresarial",
  ],

  "artificial-intelligence": [
    "inteligenciaartificial",

    "artificialintelligence",

    "ia",

    "ai",

    "automatizacion",

    "automation",

    "copilot",
  ],

  leadership: [
    "liderazgo",

    "leadership",

    "liderazgoestrategico",

    "strategicleadership",

    "crecimientoprofesional",

    "gestiondeequipos",
  ],

  "technology-development": [
    "engineering",

    "desarrollotecnologico",

    "tecnologia",

    "technology",

    "software",

    "arquitectura",

    "architecture",

    "programacion",

    "programming",

    "powerplatform",
  ],
}

function matchesProfessionalTopic(
  post: Pick<Post, "category" | "tags">,

  topic: ProfessionalTopic,
): boolean {
  const metadata = [post.category, ...post.tags].map((value) =>
    normalize(value).replace(/[^a-z0-9]/g, ""),
  )

  return TOPIC_TERMS[topic].some((term) => metadata.includes(term))
}

function getProfileUrl(value: string, domain: string): string | null {
  try {
    const url = new URL(value)

    const hostname = url.hostname.toLowerCase().replace(/^www\./, "")

    if (
      !["http:", "https:"].includes(url.protocol) ||
      hostname !== domain ||
      url.username ||
      url.password
    ) {
      return null
    }

    return url.href
  } catch {
    return null
  }
}

function OrbitIllustration({ language }: { language: SiteLanguage }) {
  const text = siteText[language]

  return (
    <div
      className="editorial-orbit"
      aria-label={text.orbitIllustration}
      role="img"
    >
      <svg viewBox="0 0 520 364" aria-hidden="true">
        <defs>
          <pattern
            id="editorial-stars"
            width="19"
            height="19"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1" fill="var(--accent)" opacity=".4" />
          </pattern>
          <radialGradient id="editorial-halo">
            <stop stopColor="var(--accent)" stopOpacity=".55" />
            <stop offset="1" stopColor="var(--sidebar)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="editorial-orb" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="var(--accent)" />
            <stop offset=".55" stopColor="#7755ad" />
            <stop offset="1" stopColor="var(--sidebar)" />
          </linearGradient>
          <clipPath id="editorial-planet">
            <circle cx="260" cy="182" r="89" />
          </clipPath>
        </defs>
        <path fill="url(#editorial-stars)" d="M0 0h520v364H0z" />
        <ellipse
          cx="260"
          cy="182"
          rx="243"
          ry="171"
          fill="url(#editorial-halo)"
        />
        <g fill="none" stroke="var(--accent)" opacity=".42">
          <circle cx="260" cy="182" r="112" strokeDasharray="2 6" />
          <circle cx="260" cy="182" r="140" />
          <path d="M34 182h452M260 29v305" strokeDasharray="3 7" />
          <ellipse
            cx="260"
            cy="182"
            rx="200"
            ry="65"
            transform="rotate(-27 260 182)"
          />
          <ellipse
            cx="260"
            cy="182"
            rx="173"
            ry="67"
            transform="rotate(30 260 182)"
          />
        </g>
        <circle
          cx="260"
          cy="182"
          r="89"
          fill="url(#editorial-orb)"
          stroke="var(--accent)"
        />
        <g
          clipPath="url(#editorial-planet)"
          fill="none"
          stroke="var(--accent-fg)"
          opacity=".58"
        >
          {[24, 49, 72, 89].map((radius) => (
            <ellipse
              key={radius}
              cx="260"
              cy="182"
              rx={radius}
              ry="89"
              transform="rotate(-22 260 182)"
            />
          ))}
          {[-72, -50, -25, 0, 25, 50, 72].map((offset) => (
            <ellipse
              key={offset}
              cx="260"
              cy={182 + offset}
              rx={Math.sqrt(89 ** 2 - offset ** 2)}
              ry="13"
              transform="rotate(-14 260 182)"
            />
          ))}
        </g>
        <path
          d="M81 240c26 35 132 21 231-26 87-42 138-92 127-119"
          stroke="#ffad8d"
          strokeWidth="2.5"
          fill="none"
        />
        <circle cx="381" cy="173" r="7" fill="#ffad8d" />
        <circle
          cx="381"
          cy="173"
          r="13"
          fill="none"
          stroke="#ffad8d"
          opacity=".65"
        />
        <circle cx="131" cy="120" r="5" fill="var(--accent)" />
        <circle cx="318" cy="305" r="4" fill="var(--accent)" />
      </svg>
      <span className="editorial-orbit-index">{text.perspectives}</span>
      <span className="editorial-orbit-caption">{text.strategyTechnology}</span>
    </div>
  )
}

export default function BlogHome() {
  const { posts, loading, error, postLikes, refresh, toggleLike } = usePosts()

  const { about, loading: aboutLoading } = useAbout()

  const [searchParams, setSearchParams] = useSearchParams()

  const [activeTopic, setActiveTopic] = useState<ProfessionalTopic | null>(null)

  const [translatedPosts, setTranslatedPosts] =
    useState<Record<string, Partial<Post>>>({})

  const [translatedAbout, setTranslatedAbout] =
    useState<TranslatedAbout | null>(null)

  const [translatedArticleContents, setTranslatedArticleContents] =
    useState<Record<string, string>>({})

  const [interviewsData, setInterviewsData] = useState<InterviewData | null>(
    null,
  )

  const [interviewsLoading, setInterviewsLoading] = useState(true)

  const [interviewsError, setInterviewsError] = useState<string | null>(null)

  const [translatedInterviewData, setTranslatedInterviewData] =
    useState<TranslatedInterviewData | null>(null)

  const languageRequestId = useRef(0)

  const [activePost, setActivePost] = useState<Post | null>(null)

  const dialogRef = useRef<HTMLDialogElement>(null)

  const triggerRef = useRef<HTMLElement | null>(null)

  const [translating, setTranslating] = useState(false)

  const [translatingArticle, setTranslatingArticle] = useState(false)

  const [translationError, setTranslationError] = useState<string | null>(null)

  const [searchText, setSearchText] = useState(searchParams.get("q") || "")

  const [blogLanguage, setBlogLanguage] = useState<SiteLanguage>(() =>
    window.localStorage.getItem("blog-language") === "en" ? "en" : "original",
  )

  const query = searchParams.get("q") || ""

  const text = siteText[blogLanguage]

  const navigate = useNavigate()

  const topicFilters: Array<{ id: ProfessionalTopic; label: string }> = [
    { id: "digital-transformation", label: text.digitalTransformation },

    { id: "artificial-intelligence", label: text.artificialIntelligence },

    { id: "leadership", label: text.leadership },

    { id: "technology-development", label: text.technologyDevelopment },
  ]

  useEffect(() => {
    setSearchText(query)
  }, [query])

  useEffect(() => {
    let cancelled = false

    api<InterviewData>("/interviews")

      .then((data) => {
        if (!cancelled) setInterviewsData(data)
      })

      .catch((error) => {
        if (!cancelled) {
          setInterviewsError(
            error instanceof Error
              ? error.message
              : "No se pudieron cargar las entrevistas.",
          )
        }
      })

      .finally(() => {
        if (!cancelled) setInterviewsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const handleLanguageChange = async (event: Event) => {
      const language = (event as CustomEvent<"original" | "en">).detail

      if (language === "original") {
        languageRequestId.current += 1

        setTranslating(false)

        setTranslatedPosts({})

        setTranslatedAbout(null)

        setTranslatedArticleContents({})

        setTranslatedInterviewData(null)

        setBlogLanguage(language)

        setTranslationError(null)

        return
      }

      const requestId = ++languageRequestId.current

      const publishedPosts = posts.filter((post) => post.status === "published")

      if (!publishedPosts.length && !about && !interviewsData) {
        setBlogLanguage(language)

        return
      }

      setBlogLanguage(language)

      try {
        setTranslating(true)

        setTranslationError(null)

        const result = await api<{ content?: string }>("/posts/translate", {
          method: "POST",

          body: JSON.stringify({
            title: "",

            excerpt: "",

            content: JSON.stringify(
              {
                posts: publishedPosts.map((post) => ({
                  id: post.id,

                  title: post.title,

                  excerpt: post.excerpt,

                  category: post.category,

                  tags: post.tags,
                })),

                about: about
                  ? {
                      welcome: about.welcome,

                      aboutTitle: about.aboutTitle,

                      aboutIntro: about.aboutIntro,

                      bio: about.bio,

                      skillGroups: parseSkillGroups(about.skills),

                      ctaTitle: about.ctaTitle,

                      ctaText: about.ctaText,

                      ctaButtonLabel: about.ctaButtonLabel,
                    }
                  : null,

                interviews: interviewsData
                  ? {
                      modalities: interviewsData.modalities,

                      interviews: interviewsData.interviews.map(
                        (interview) => ({
                          id: interview.id,
                          title: interview.title,
                          summary: interview.summary,
                          guestName: interview.guestName,

                          guestRole: interview.guestRole,

                          modalityKey: interview.modalityKey,
                        }),
                      ),
                    }
                  : null,
              },
            ),

            structuredContent: true,

            sourceLanguage: "auto",

            targetLanguage: language,
          }),
        })

        if (requestId !== languageRequestId.current) return

        const translated = JSON.parse(result.content || "{}") as {
          posts?: Array<Partial<Post> & { id: string }>

          about?: TranslatedAbout | null

          interviews?: TranslatedInterviewData | null
        }

        setTranslatedPosts(
          Object.fromEntries(
            (translated.posts ?? []).map((post) => [post.id, post]),
          ),
        )

        setTranslatedAbout(translated.about ?? null)

        setTranslatedInterviewData(translated.interviews ?? null)
      } catch (error) {
        if (requestId !== languageRequestId.current) return

        console.error("Failed to translate blog posts", error)

        setTranslationError(
          error instanceof Error ? error.message : text.translationFailed,
        )
      } finally {
        if (requestId === languageRequestId.current) setTranslating(false)
      }
    }

    window.addEventListener("blog-language-change", handleLanguageChange)

    if (
      window.localStorage.getItem("blog-language") === "en" &&
      !loading &&
      !aboutLoading &&
      !interviewsLoading
    ) {
      void handleLanguageChange(
        new CustomEvent("blog-language-change", { detail: "en" }),
      )
    }

    return () =>
      window.removeEventListener("blog-language-change", handleLanguageChange)
  }, [posts, about, loading, aboutLoading, interviewsData, interviewsLoading])

  const published = useMemo(
    () => posts.filter((post) => post.status === "published"),

    [posts],
  )

  const featured = useMemo(
    () => published.filter((post) => post.featured).slice(0, 3),

    [published],
  )

  const latestPublished = useMemo(
    () =>
      published

        .slice()

        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0],

    [published],
  )

  const editorialPosts = useMemo(() => {
    const items = featured.slice()

    if (
      latestPublished &&
      !items.some((post) => post.id === latestPublished.id)
    ) {
      items.push(latestPublished)
    }

    return items
  }, [featured, latestPublished])

  const results = useMemo(() => {
    const search = normalize(searchText.trim())

    return published
      .filter((post) => {
        if (activeTopic && !matchesProfessionalTopic(post, activeTopic)) {
          return false
        }

        if (!search) return true

        const translatedPost = translatedPosts[post.id]

        return normalize(
          `${post.title} ${post.excerpt} ${post.category} ${post.tags.join(" ")} ${
            translatedPost?.title ?? ""
          } ${translatedPost?.excerpt ?? ""} ${translatedPost?.category ?? ""} ${
            translatedPost?.tags?.join(" ") ?? ""
          }`,
        ).includes(search)
      })
      .slice()
      .sort(
        (a, b) =>
          b.views - a.views ||
          b.publishedAt.localeCompare(a.publishedAt),
      )
  }, [published, activeTopic, searchText, translatedPosts])

  const visible = results.slice(0, ARTICLE_LIMIT)

  const authorName =
    about?.name?.trim() ||
    published[0]?.author.name ||
    "Lic. Jonathan Salgado Vega"

  const heroCopy =
    (blogLanguage === "en"
      ? translatedAbout?.welcome
      : about?.welcome
    )?.trim() || ""

  const bio =
    (blogLanguage === "en" ? translatedAbout?.bio : about?.bio)?.trim() || ""

  const aboutSectionTitle =
    (blogLanguage === "en"
      ? translatedAbout?.aboutTitle
      : about?.aboutTitle
    )?.trim() || text.about

  const aboutIntro =
    (blogLanguage === "en"
      ? translatedAbout?.aboutIntro
      : about?.aboutIntro
    )?.trim() || ""

  const skillGroups =
    blogLanguage === "en" && translatedAbout?.skillGroups
      ? translatedAbout.skillGroups
      : about
        ? parseSkillGroups(about.skills)
        : []

  const linkedinUrl = getProfileUrl(
    about?.linkedinUrl?.trim() || "",
    "linkedin.com",
  )

  const githubUrl = getProfileUrl(about?.githubUrl?.trim() || "", "github.com")

  const email = about?.email?.trim() || ""

  const hasContactEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  const ctaTitle =
    (blogLanguage === "en"
      ? translatedAbout?.ctaTitle
      : about?.ctaTitle
    )?.trim() || ""

  const ctaText =
    (blogLanguage === "en"
      ? translatedAbout?.ctaText
      : about?.ctaText
    )?.trim() || ""

  const ctaButtonLabel =
    (blogLanguage === "en"
      ? translatedAbout?.ctaButtonLabel
      : about?.ctaButtonLabel
    )?.trim() || ""

  const activePostDisplay = activePost
    ? { ...activePost, ...translatedPosts[activePost.id] }
    : null

  const featuredInterview =
    interviewsData?.interviews.find((interview) => interview.isFeatured) ??
    interviewsData?.interviews[0] ??
    null
  const otherInterviews =
    interviewsData?.interviews
      .filter((interview) => interview.id !== featuredInterview?.id)
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 3) ?? []

  const activeContentHtml = useMemo(
    () =>
      activePost
        ? markdownHtml(
            translatedArticleContents[activePost.id] ?? activePost.content,
          )
        : "",

    [activePost?.id, activePost?.content, translatedArticleContents],
  )

  const bioHtml = useMemo(() => presentationHtml(bio), [bio])

  const aboutIntroHtml = useMemo(
    () => presentationHtml(aboutIntro),
    [aboutIntro],
  )

  useEffect(() => {
    if (
      !activePost ||
      blogLanguage !== "en" ||
      translatedArticleContents[activePost.id] !== undefined
    ) {
      return
    }

    let cancelled = false

    setTranslatingArticle(true)

    api<{ content?: string }>("/posts/translate", {
      method: "POST",

      body: JSON.stringify({
        title: "",

        excerpt: "",

        content: activePost.content,

        sourceLanguage: "auto",

        targetLanguage: "en",
      }),
    })

      .then((result) => {
        const translatedContent = result.content

        if (!cancelled && translatedContent) {
          setTranslatedArticleContents((current) => ({
            ...current,

            [activePost.id]: translatedContent,
          }))
        }
      })

      .catch((error) => {
        if (!cancelled) {
          setTranslationError(
            error instanceof Error ? error.message : text.translationFailed,
          )
        }
      })

      .finally(() => {
        if (!cancelled) setTranslatingArticle(false)
      })

    return () => {
      cancelled = true
    }
  }, [
    activePost?.id,
    activePost?.content,
    blogLanguage,
    translatedArticleContents,
  ])

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextParams = new URLSearchParams(searchParams)

    const value = searchText.trim()

    if (value) nextParams.set("q", value)
    else nextParams.delete("q")

    setSearchParams(nextParams, { replace: true })
  }

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })
  }

  const openArticle = (post: Post, event?: React.MouseEvent<HTMLElement>) => {
    if (!dialogRef.current?.open) {
      triggerRef.current =
        event?.currentTarget ??
        (document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null)

      dialogRef.current?.showModal()
    }

    setActivePost(post)

    window.requestAnimationFrame(() => {
      dialogRef.current?.scrollTo({ top: 0 })

      dialogRef.current?.querySelector("button")?.focus()
    })
  }

  const openInterview = (interview: Interview) => {
    navigate(`/interview/${encodeURIComponent(interview.id)}`)
  }

  return (
    <div className="editorial-home">
      <section id="inicio" className="editorial-wrap editorial-hero">
        <div className="editorial-about-copy-column">
          <p className="editorial-eyebrow editorial-hero-kicker">
            {text.heroKicker}
          </p>
          <h1 className="editorial-hero-title">{authorName}</h1>
          <p className="editorial-hero-tagline">{text.heroTagline}</p>
          {heroCopy && (
            <div
              className="editorial-hero-copy prose-blog"
              style={{
                maxWidth: 620,

                margin: "24px 0 0",

                fontSize: "1.1rem",

                lineHeight: 1.6,
              }}
              dangerouslySetInnerHTML={{ __html: presentationHtml(heroCopy) }}
            />
          )}
          <div
            style={{
              display: "flex",

              flexWrap: "wrap",

              gap: 12,

              marginTop: 28,
            }}
          >
            <button
              type="button"
              className="editorial-filter"
              onClick={() => scrollToSection("articulos")}
              style={{
                display: "inline-flex",

                alignItems: "center",
              }}
            >
              {text.exploreArticles}
            </button>
          </div>
        </div>
        <OrbitIllustration language={blogLanguage} />
      </section>

      <section aria-labelledby="destacados" className="editorial-featured">
        <div className="editorial-wrap editorial-section">
          <div
            style={{
              display: "flex",

              flexWrap: "wrap",

              alignItems: "end",

              justifyContent: "space-between",

              gap: 16,
            }}
          >
            <div>
              <p className="editorial-eyebrow">{text.editorialSelection}</p>
              <h2 id="destacados" className="editorial-section-heading">
                {text.featuredArticles}
              </h2>
            </div>
            <button
              type="button"
              className="editorial-text-link"
              onClick={() => scrollToSection("articulos")}
              style={{
                color: "var(--accent)",

                fontWeight: 700,
              }}
            >
              {text.viewAll}
            </button>
          </div>
          {editorialPosts.length ? (
            <div className="editorial-card-grid">
              {editorialPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={{ ...post, ...translatedPosts[post.id] }}
                  language={blogLanguage}
                  onOpen={(event) => openArticle(post, event)}
                />
              ))}
            </div>
          ) : (
            <p className="editorial-message">
              {loading ? text.loadingFeatured : text.noFeatured}
            </p>
          )}
        </div>
      </section>

      <section
        id="articulos"
        aria-labelledby="explorar"
        className="editorial-wrap editorial-section"
      >
        <p className="editorial-eyebrow">{text.library}</p>
        <div
          style={{
            display: "flex",

            flexWrap: "wrap",

            alignItems: "end",

            justifyContent: "space-between",

            gap: 20,

            marginTop: 8,
          }}
        >
          <h2 id="explorar" className="editorial-section-heading">
            {text.exploreTopics}
          </h2>
          <form className="editorial-search" onSubmit={handleSearchSubmit}>
            <span aria-hidden="true">⌕</span>
            <label className="sr-only" htmlFor="article-search">
              {text.searchArticles}
            </label>
            <input
              id="article-search"
              type="search"
              placeholder={text.searchPlaceholder}
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
          </form>
        </div>
        <div
          className="editorial-filter-row"
          aria-label={text.filterCategory}
          role="group"
        >
          <button
            type="button"
            className="editorial-filter"
            aria-pressed={activeTopic === null}
            onClick={() => setActiveTopic(null)}
          >
            {text.all}
          </button>
          {topicFilters.map((topic) => (
            <button
              type="button"
              key={topic.id}
              className="editorial-filter"
              aria-pressed={activeTopic === topic.id}
              onClick={() =>
                setActiveTopic(
                  activeTopic === topic.id ? null : topic.id,
                )
              }
            >
              {topic.label}
            </button>
          ))}
        </div>

        {translating && (
          <p className="editorial-message" role="status">
            {text.translating}
          </p>
        )}
        {translatingArticle && (
          <p className="editorial-message" role="status">
            {text.translatingArticle}
          </p>
        )}
        {translationError && (
          <p className="editorial-message" role="alert">
            {translationError}
          </p>
        )}
        {error && (
          <div className="editorial-message" role="alert">
            <p style={{ margin: "0 0 12px" }}>
              {text.cannotLoadArticles} {error}
            </p>
            <button
              type="button"
              className="editorial-filter"
              onClick={() => void refresh()}
            >
              {text.retry}
            </button>
          </div>
        )}
        <p
          aria-live="polite"
          style={{ marginTop: 24, color: "var(--muted-fg)" }}
        >
          {visible.length} {visible.length === 1 ? text.article : text.articles}
        </p>
        {loading && !published.length ? (
          <p className="editorial-message" role="status">
            {text.loadingArticles}
          </p>
        ) : visible.length === 0 ? (
          <div className="editorial-message">
            <p style={{ margin: 0 }}>
              {error ? text.checkService : text.noResults}
            </p>
            {!error && (
              <Link
                to="/"
                style={{
                  display: "inline-block",

                  marginTop: 12,

                  color: "var(--accent)",
                }}
              >
                {text.clearSearch}
              </Link>
            )}
          </div>
        ) : (
          <ul className="editorial-article-list">
            {visible.map((post, index) => {
              const displayPost = { ...post, ...translatedPosts[post.id] }

              const likes = postLikes[post.id] || {
                totalLikes: 0,

                hasUserLiked: false,
              }

              return (
                <li className="editorial-article-row" key={post.id}>
                  <Link
                    className="editorial-article-link"
                    to={`/post/${post.slug}`}
                    onClick={(event) => {
                      event.preventDefault()

                      openArticle(post, event)
                    }}
                  >
                    <span className="editorial-article-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="editorial-article-copy">
                      <span className="editorial-article-meta">
                        {categoryLabel(displayPost.category, blogLanguage)} ·{" "}
                        {displayPost.readTime} {text.readTime}
                      </span>
                      <span className="editorial-article-title">
                        {displayPost.title}
                      </span>
                      <span className="editorial-article-excerpt">
                        {displayPost.excerpt}
                      </span>
                    </span>
                    <span
                      className="editorial-article-arrow"
                      aria-hidden="true"
                    >
                      →
                    </span>
                  </Link>
                  <LikeButton
                    postId={post.id}
                    totalLikes={likes.totalLikes}
                    hasLiked={likes.hasUserLiked}
                    language={blogLanguage}
                    onToggleLike={() => toggleLike(post.id)}
                  />
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section
        id="voces"
        aria-labelledby="voces-title"
        className="editorial-voices"
      >
        <div className="editorial-wrap editorial-section">
          <div className="editorial-voices-header">
            <div>
              <p className="editorial-eyebrow">{text.voicesKicker}</p>
              <h2 id="voces-title" className="editorial-section-heading">
                {text.voicesTitle}
              </h2>
              <p className="editorial-voices-subtitle">
                {text.voicesSubtitle}
              </p>
            </div>
            {featuredInterview && (
              <button
                type="button"
                className="editorial-voices-header-link"
                onClick={() => openInterview(featuredInterview)}
              >
                {text.readInterview} <span aria-hidden="true">→</span>
              </button>
            )}
          </div>

          {interviewsLoading ? (
            <p role="status" className="editorial-message">
              {text.loadingInterviews}
            </p>
          ) : interviewsError ? (
            <div role="alert" className="editorial-message">
              <p>{interviewsError || text.interviewsLoadError}</p>
              <button
                type="button"
                className="editorial-filter"
                onClick={() => {
                  setInterviewsLoading(true)

                  setInterviewsError(null)

                  api<InterviewData>("/interviews")

                    .then(setInterviewsData)

                    .catch((error) =>
                      setInterviewsError(
                        error instanceof Error
                          ? error.message
                          : text.interviewsLoadError,
                      ),
                    )

                    .finally(() => setInterviewsLoading(false))
                }}
              >
                {text.retry}
              </button>
            </div>
          ) : (
            <div>
              {featuredInterview ? (
                <FeaturedInterviewCard
                  id={featuredInterview.id}
                  image={featuredInterview.coverImage}
                  kicker={text.featuredInterviewKicker}
                  title={
                    blogLanguage === "en"
                      ? translatedInterviewData?.interviews?.find(
                          (item) => item.id === featuredInterview.id,
                        )?.title ?? featuredInterview.title
                      : featuredInterview.title
                  }
                  summary={
                    blogLanguage === "en"
                      ? translatedInterviewData?.interviews?.find(
                          (item) => item.id === featuredInterview.id,
                        )?.summary ?? featuredInterview.summary
                      : featuredInterview.summary
                  }
                  guestName={
                    blogLanguage === "en"
                      ? translatedInterviewData?.interviews?.find(
                          (item) => item.id === featuredInterview.id,
                        )?.guestName ?? featuredInterview.guestName
                      : featuredInterview.guestName
                  }
                  guestRole={
                    blogLanguage === "en"
                      ? translatedInterviewData?.interviews?.find(
                          (item) => item.id === featuredInterview.id,
                        )?.guestRole ?? featuredInterview.guestRole
                      : featuredInterview.guestRole
                  }
                  readLabel={text.readInterview}
                  onOpen={() => openInterview(featuredInterview)}
                />
              ) : (
                <p className="editorial-message editorial-interviews-empty">
                  {text.noInterviews}
                </p>
              )}
              {otherInterviews.length > 0 ? (
                <section
                  className="editorial-published-interviews"
                  aria-labelledby="interview-list-title"
                >
                  <h3
                    id="interview-list-title"
                    className="editorial-interviews-heading"
                  >
                  {text.interviewsHeading}
                  </h3>
                  <ul className="editorial-article-list editorial-interview-list">
                    {otherInterviews.map((interview, index) => {
                      const translatedInterview =
                        blogLanguage === "en"
                          ? translatedInterviewData?.interviews?.find(
                              (item) => item.id === interview.id,
                            )
                          : undefined
                      const translatedModality =
                        blogLanguage === "en"
                          ? translatedInterviewData?.modalities?.find(
                              (item) => item.key === interview.modalityKey,
                            )
                          : undefined
                      const modality =
                        interviewsData?.modalities.find(
                          (item) => item.key === interview.modalityKey,
                        )?.title ?? interview.modalityKey

                      return (
                        <InterviewRow
                          key={interview.id}
                          index={index}
                          interview={{
                            ...interview,
                            ...translatedInterview,
                            title:
                              translatedInterview?.title ?? interview.title,
                            summary:
                              translatedInterview?.summary ??
                              interview.summary,
                            guestName:
                              translatedInterview?.guestName ??
                              interview.guestName,
                            guestRole:
                              translatedInterview?.guestRole ??
                              interview.guestRole,
                          }}
                          modality={
                            translatedModality?.title ?? modality
                          }
                          language={blogLanguage}
                          onOpen={() => openInterview(interview)}
                        />
                      )
                    })}
                  </ul>
                </section>
              ) : null}
            </div>
          )}
        </div>
      </section>

      <section id="sobre-mi" className="editorial-about">
        <div className="editorial-wrap editorial-section">
          <div
            className="editorial-about-content"
            style={{
              display: "grid",

              gridTemplateColumns: about?.avatarImage
                ? "88px minmax(0, 1fr)"
                : "minmax(0, 1fr)",

              alignItems: "start",

              gap: 20,
            }}
          >
            {about?.avatarImage && (
              <img
                src={about.avatarImage}
                alt={`Foto de ${authorName}`}
                style={{
                  width: 76,

                  height: 76,

                  borderRadius: "50%",

                  objectFit: "cover",
                }}
              />
            )}
            <div>
              <p className="editorial-eyebrow">04 / {aboutSectionTitle}</p>
              <h2 className="editorial-section-heading">{aboutSectionTitle}</h2>
              {aboutIntro && (
                <div
                  className="prose-blog about-biography"
                  style={{
                    margin: "18px 0 0",

                    fontSize: "16px",

                    fontWeight: 400,

                    lineHeight: 1.7,
                  }}
                  dangerouslySetInnerHTML={{ __html: aboutIntroHtml }}
                />
              )}
              {(linkedinUrl || githubUrl) && (
                <div
                  style={{
                    display: "flex",

                    flexWrap: "wrap",

                    gap: 10,

                    marginTop: 16,
                  }}
                >
                  {linkedinUrl && (
                    <a
                      className="site-linkedin"
                      href={linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      LinkedIn ↗
                    </a>
                  )}
                  {githubUrl && (
                    <a
                      className="site-linkedin"
                      href={githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub ↗
                    </a>
                  )}
                </div>
              )}
              {bio && (
                <div
                  className="editorial-about-copy prose-blog"
                  style={{ marginTop: 10 }}
                  dangerouslySetInnerHTML={{ __html: bioHtml }}
                />
              )}
              {skillGroups.length > 0 && (
                <div style={{ marginTop: 28 }}>
                  <h3 style={{ fontSize: "18px", margin: "0 0 12px" }}>
                    {text.skills}
                  </h3>
                  <div
                    style={{
                      display: "grid",

                      gap: 20,
                    }}
                  >
                    {skillGroups.map((group, index) => (
                      <div key={`${group.title}-${index}`}>
                        {group.title && (
                          <h4
                            style={{
                              fontSize: "18px",

                              margin: "0 0 10px",
                            }}
                          >
                            {group.title}
                          </h4>
                        )}
                        <ul
                          style={{
                            display: "flex",

                            flexWrap: "wrap",

                            gap: 8,

                            listStyle: "none",

                            margin: 0,

                            padding: 0,
                          }}
                        >
                          {group.skills.map((skill) => (
                            <li
                              key={skill}
                              style={{
                                border: "1px solid var(--border)",

                                borderRadius: 999,

                                color: "var(--muted-fg)",

                                padding: "6px 12px",

                                fontSize: "13px",
                              }}
                            >
                              {skill}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {(ctaTitle || ctaText) && (
                <aside
                  style={{
                    marginTop: 32,

                    padding: 24,

                    border: "1px solid var(--border)",

                    borderRadius: 8,

                    background: "var(--card)",
                  }}
                >
                  {ctaTitle && (
                    <h3 style={{ margin: 0, fontSize: "18px" }}>{ctaTitle}</h3>
                  )}
                  {ctaText && (
                    <p
                      style={{
                        color: "var(--muted-fg)",

                        lineHeight: 1.65,

                        margin: ctaTitle ? "8px 0 0" : 0,
                      }}
                    >
                      {ctaText}
                    </p>
                  )}
                  {hasContactEmail && ctaButtonLabel && (
                    <a
                      href={`mailto:${email}`}
                      className="editorial-filter"
                      style={{
                        display: "inline-flex",

                        marginTop: 16,

                        textDecoration: "none",
                      }}
                    >
                      {ctaButtonLabel}
                    </a>
                  )}
                </aside>
              )}
            </div>
          </div>
        </div>
      </section>
      <dialog
        ref={dialogRef}
        className="editorial-dialog"
        aria-labelledby="article-dialog-title"
        onClose={() => {
          setActivePost(null)

          triggerRef.current?.focus()
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close()
        }}
      >
        <div className="editorial-dialog-toolbar">
          <Link
            to={activePost ? `/post/${activePost.slug}` : "/"}
            onClick={() => dialogRef.current?.close()}
            className="editorial-dialog-full-link"
          >
            {text.openFullArticle}
          </Link>
          <button
            type="button"
            aria-label={text.closeArticle}
            onClick={() => dialogRef.current?.close()}
            className="editorial-dialog-close"
          >
            ×
          </button>
        </div>
        {activePost && activePostDisplay && (
          <article>
            <p className="editorial-dialog-meta">
              {categoryLabel(activePostDisplay.category, blogLanguage)} ·{" "}
              {activePost.readTime} {text.readTime}
            </p>
            <h2 id="article-dialog-title" className="editorial-dialog-title">
              {activePostDisplay.title}
            </h2>
            <p className="editorial-dialog-excerpt">
              {activePostDisplay.excerpt}
            </p>
            {activePost.coverImage && (
              <div className="editorial-dialog-cover">
                <PostCoverImage key={activePost.coverImage} post={activePost} />
              </div>
            )}
            <div
              className="prose-blog editorial-dialog-content"
              dangerouslySetInnerHTML={{ __html: activeContentHtml }}
            />
            {translatingArticle && (
              <p role="status" className="editorial-message">
                {text.translatingArticle}
              </p>
            )}
            <div className="editorial-dialog-author">
              <img src={activePost.author.avatar} alt="" />
              <div>
                <strong>{activePost.author.name}</strong>
              </div>
              <LikeButton
                postId={activePost.id}
                totalLikes={postLikes[activePost.id]?.totalLikes ?? 0}
                hasLiked={postLikes[activePost.id]?.hasUserLiked ?? false}
                language={blogLanguage}
                onToggleLike={() => toggleLike(activePost.id)}
              />
            </div>
            {published.some((post) => post.id !== activePost.id) && (
              <>
                <h3 className="editorial-dialog-related-title">
                  {text.continueReading}
                </h3>
                <div className="editorial-dialog-related">
                  {published

                    .filter((post) => post.id !== activePost.id)

                    .slice(0, 2)

                    .map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => openArticle(post)}
                      >
                        {post.title} →
                      </button>
                    ))}
                </div>
              </>
            )}
          </article>
        )}
      </dialog>
    </div>
  )
}
