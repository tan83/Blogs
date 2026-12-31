import { useEffect, useRef, useState } from "react"

import { Link, Outlet, useLocation, useNavigate } from "react-router"

import { useAbout } from "@/context/AboutContext"

import { useTheme } from "@/context/ThemeContext"

import { siteText, type SiteLanguage } from "@/lib/siteText"

function SunIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  )
}

export default function Layout() {
  const { theme, toggleTheme } = useTheme()

  const { about } = useAbout()

  const [scrolled, setScrolled] = useState(false)

  const [searchOpen, setSearchOpen] = useState(false)

  const [searchValue, setSearchValue] = useState("")

  const searchRef = useRef<HTMLInputElement>(null)

  const navigate = useNavigate()

  const location = useLocation()

  const [language, setLanguage] = useState<SiteLanguage>(() => {
    return window.localStorage.getItem("blog-language") === "en"
      ? "en"
      : "original"
  })
  const text = siteText[language]

  useEffect(() => {
    document.documentElement.lang = language === "en" ? "en" : "es"
  }, [language])

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40)

    window.addEventListener("scroll", handleScroll, { passive: true })

    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])

  useEffect(() => {
    const state = location.state as { scrollTo?: string } | null

    if (location.pathname !== "/" || !state?.scrollTo) return

    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById(state.scrollTo!)
        ?.scrollIntoView({ behavior: "smooth" })
    })

    return () => window.cancelAnimationFrame(frame)
  }, [location.pathname, location.state])

  const navigateToSection = (id: string) => {
    if (location.pathname === "/") {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })

      return
    }

    navigate("/", { state: { scrollTo: id } })
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (searchValue.trim()) {
      navigate(`/?q=${encodeURIComponent(searchValue.trim())}`)

      setSearchOpen(false)

      setSearchValue("")
    }
  }

  return (
    <div
      className="site-layout"
      style={{
        backgroundColor: "var(--background)",
        color: "var(--foreground)",
        minHeight: "100vh",
        fontFamily: "var(--font-sans)",
      }}
    >
      {/* Header */}
      <header
        className={`site-header ${scrolled ? "is-scrolled" : ""}`}
        style={{
          position: "sticky",

          top: 0,

          zIndex: 50,

          borderBottom: `1px solid ${
            scrolled ? "var(--border)" : "transparent"
          }`,

          backgroundColor: scrolled ? "var(--background)" : "transparent",

          backdropFilter: scrolled ? "blur(12px)" : "none",

          transition: "all 0.25s ease",
        }}
      >
        <div
          className="site-header-inner"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Link
              to="/"
              className="site-brand"
              aria-label="JVSV, inicio del blog"
            >
              <span className="site-wordmark">JVSV</span>
            </Link>
          </div>

          <nav
            className="site-nav"
            style={{ display: "flex", alignItems: "center", gap: 4 }}
          >
            <button
              className="site-nav-link"
              type="button"
              onClick={() => navigateToSection("articulos")}
              style={{
                padding: "6px 14px",
                fontSize: "0.875rem",
                color: "var(--muted-fg)",
                border: 0,
                font: "inherit",
                cursor: "pointer",
                borderRadius: 4,
                transition: "color 0.15s",
              }}
            >
              {text.articles}
            </button>
            <button
              className="site-nav-link"
              type="button"
              onClick={() => navigateToSection("voces")}
              style={{
                padding: "6px 14px",
                fontSize: "0.875rem",
                color: "var(--muted-fg)",
                border: 0,
                font: "inherit",
                cursor: "pointer",
                borderRadius: 4,
                transition: "color 0.15s",
              }}
            >
              {language === "en" ? "Voices" : "Voces"}
            </button>
            <button
              className="site-nav-link"
              type="button"
              onClick={() => navigateToSection("sobre-mi")}
              style={{
                padding: "6px 14px",
                fontSize: "0.875rem",
                color: "var(--muted-fg)",
                border: 0,
                font: "inherit",
                cursor: "pointer",
                borderRadius: 4,
                transition: "color 0.15s",
              }}
            >
              {text.about}
            </button>
            {searchOpen ? (
              <form
                onSubmit={handleSearchSubmit}
                style={{ display: "flex", alignItems: "center" }}
              >
                <input
                  ref={searchRef}
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  onBlur={() => {
                    if (!searchValue) setSearchOpen(false)
                  }}
                  placeholder={text.searchPlaceholder}
                  aria-label={text.searchArticles}
                  style={{
                    background: "var(--muted)",

                    border: "1px solid var(--border)",

                    color: "var(--foreground)",

                    padding: "6px 12px",

                    borderRadius: 4,

                    fontSize: "0.875rem",

                    outline: "none",

                    width: 200,

                    fontFamily: "var(--font-sans)",
                  }}
                />
              </form>
            ) : (
              <button
                onClick={() => setSearchOpen(true)}
                className="icon-button"
                style={{
                  padding: 8,
                  background: "none",
                  border: "none",
                  color: "var(--muted-fg)",
                  cursor: "pointer",
                  borderRadius: 4,
                  display: "flex",
                  transition: "color 0.15s",
                }}
                onMouseOver={(e) =>
                  (e.currentTarget.style.color = "var(--foreground)")
                }
                onMouseOut={(e) =>
                  (e.currentTarget.style.color = "var(--muted-fg)")
                }
                aria-label={text.searchArticles}
              >
                <SearchIcon />
              </button>
            )}

            <button
              onClick={toggleTheme}
              className="icon-button"
              style={{
                padding: 8,
                background: "none",
                border: "none",
                color: "var(--muted-fg)",
                cursor: "pointer",
                borderRadius: 4,
                display: "flex",
                transition: "color 0.15s",
              }}
              onMouseOver={(e) =>
                (e.currentTarget.style.color = "var(--foreground)")
              }
              onMouseOut={(e) =>
                (e.currentTarget.style.color = "var(--muted-fg)")
              }
              aria-label={
                theme === "dark"
                  ? text.themeLight
                  : text.themeDark
              }
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>
          </nav>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer
        className="site-footer"
        style={{
          borderTop: "1px solid var(--border)",
          marginTop: 80,
          padding: "24px",
        }}
      >
        <div
          className="site-footer-inner"
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                borderRadius: 12,
                backgroundColor: "var(--sidebar)",
                padding: "8px 12px",
                fontFamily: "var(--font-display)",
                fontSize: "1.125rem",
                fontWeight: 600,
              }}
            >
              <span
                style={{
                  letterSpacing: "0.35em",
                  fontWeight: 400,
                  textTransform: "uppercase",
                  color: "#fbf7ff",
                }}
              >
                JVSV
              </span>
            </span>
            <div role="group" aria-label={text.language}>
              <div className="post-translation-control">
                <span className="post-translation-label">{text.language}</span>
                <select
                  value={language}
                  onChange={(event) => {
                    const selectedLanguage =
                      event.target.value as SiteLanguage

                    setLanguage(selectedLanguage)

                    window.localStorage.setItem(
                      "blog-language",
                      selectedLanguage,
                    )

                    window.dispatchEvent(
                      new CustomEvent("blog-language-change", {
                        detail: selectedLanguage,
                      }),
                    )
                  }}
                  aria-label={text.selectLanguage}
                  style={{
                    background: "transparent",
                    color: "var(--foreground)",
                    border: 0,
                    padding: "7px 24px 7px 4px",
                    fontSize: "0.8125rem",
                    fontWeight: 500,
                    outline: "none",
                    cursor: "pointer",
                  }}
                >
                  <option value="original">{text.original}</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              flexWrap: "wrap",
            }}
          >
            <span style={{ fontSize: "0.8125rem", color: "var(--muted-fg)" }}>
              © {new Date().getFullYear()}{" "}
              {about?.name}
            </span>
            <button
              className="site-back-top"
              type="button"
              onClick={() => navigateToSection("inicio")}
            >
              {text.backToTop}
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
