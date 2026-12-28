import { useState } from "react"

import { Link } from "react-router"

import type { Post } from "@/data/posts"

import { usePosts } from "@/context/PostsContext"

import { LikeButton } from "./LikeButton"
import { categoryLabel, siteText, type SiteLanguage } from "@/lib/siteText"

interface PostCardProps {
  post: Post

  style?: React.CSSProperties
  onOpen?: (event: React.MouseEvent<HTMLAnchorElement>) => void
  language?: SiteLanguage
}

const CATEGORY_COLORS: Record<string, string> = {
  Engineering: "#3B82F6",
  Design: "#A855F7",
  Personal: "#F59E0B",
  Career: "#10B981",
}

const COVER_PALETTES = [
  ["#f3cbbb", "#9a4d3d"],
  ["#ddd3fa", "#6446a5"],
  ["#d4e5db", "#376653"],
  ["#e1d9f8", "#5e4a95"],
  ["#f5d9b5", "#885625"],
]

function CoverIllustration({ category }: { category: string }) {
  const paletteIndex = Object.keys(CATEGORY_COLORS).indexOf(category)
  const [background, ink] =
    COVER_PALETTES[
      (paletteIndex + COVER_PALETTES.length) % COVER_PALETTES.length
    ]

  return (
    <svg
      viewBox="0 0 360 166"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        background,
        color: ink,
      }}
    >
      <g fill="none" stroke="currentColor" opacity=".17">
        {Array.from({ length: 18 }, (_, index) => (
          <path key={`v${index}`} d={`M${index * 22 - 6} 0v166`} />
        ))}
        {Array.from({ length: 9 }, (_, index) => (
          <path key={`h${index}`} d={`M0 ${index * 22 - 5}h360`} />
        ))}
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        {[25, 44, 63].map((radius) => (
          <circle key={radius} cx="180" cy="83" r={radius} />
        ))}
        <ellipse
          cx="180"
          cy="83"
          rx="92"
          ry="28"
          transform="rotate(-27 180 83)"
        />
        <ellipse
          cx="180"
          cy="83"
          rx="92"
          ry="28"
          transform="rotate(27 180 83)"
        />
        <circle cx="119" cy="45" r="5" fill={ink} />
        <circle cx="240" cy="48" r="5" fill={background} />
        <circle cx="207" cy="83" r="4" fill={ink} />
      </g>
    </svg>
  )
}

export function PostCoverImage({
  post,
  hovered = false,
}: {
  post: Post
  hovered?: boolean
}) {
  const [failed, setFailed] = useState(!post.coverImage)

  if (failed) return <CoverIllustration category={post.category} />

  return (
    <img
      src={post.coverImage}
      alt={post.title}
      loading="lazy"
      onError={() => setFailed(true)}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        transition: "transform 0.4s ease",
        transform: hovered ? "scale(1.04)" : "scale(1)",
        display: "block",
      }}
    />
  )
}

export default function PostCard({
  post,
  style,
  onOpen,
  language = "original",
}: PostCardProps) {
  const [hovered, setHovered] = useState(false)

  const { postLikes, toggleLike } = usePosts()

  const likes = postLikes[post.id] || { totalLikes: 0, hasUserLiked: false }
  const text = siteText[language]

  return (
    <article
      className="post-card"
      style={{
        backgroundColor: "var(--card)",
        border: `1px solid ${hovered ? "var(--accent)" : "var(--border)"}`,
        borderRadius: 8,
        overflow: "hidden",
        transition:
          "border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease",
        transform: hovered ? "translateY(-3px)" : "translateY(0)",
        boxShadow: hovered ? "0 12px 40px rgba(0,0,0,0.25)" : "none",
        height: "100%",
        minHeight: 360,
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      <Link
        to={`/post/${post.slug}`}
        style={{
          textDecoration: "none",
          color: "inherit",
          display: "flex",
          flex: 1,
          minHeight: 0,
          flexDirection: "column",
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={(event) => {
          if (
            !onOpen ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return
          }
          event.preventDefault()
          onOpen(event)
        }}
      >
        {/* Cover image */}
        <div className="post-card-cover">
          <PostCoverImage key={post.coverImage} post={post} hovered={hovered} />
        </div>

        {/* Content */}
        <div
          style={{
            padding: "20px",
            display: "flex",
            flexDirection: "column",
            gap: 10,
            flex: 1,
          }}
        >
          {/* Category + read time */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span className="editorial-card-category">
              {categoryLabel(post.category, language)}
            </span>
            <span
              style={{
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "var(--muted-fg)",
              }}
            >
              {post.readTime} {text.readTime}
            </span>
          </div>

          {/* Title */}
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.375rem",
              fontWeight: 700,
              lineHeight: 1.2,
              letterSpacing: "-0.035em",
              color: "var(--card-fg)",
              margin: 0,
              minHeight: "2.4em",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {post.title}
          </h2>

          {/* Excerpt */}
          <p
            style={{
              fontSize: "1.0625rem",

              color: "var(--muted-fg)",

              lineHeight: 1.6,

              margin: 0,

              flex: 1,

              display: "-webkit-box",

              WebkitLineClamp: 3,

              WebkitBoxOrient: "vertical",

              overflow: "hidden",
            }}
          >
            {post.excerpt}
          </p>

        </div>
      </Link>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          margin: "0 20px",
          padding: "14px 0",
          borderTop: "1px solid var(--border)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <img
            src={post.author.avatar}
            alt=""
            style={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              objectFit: "cover",
            }}
          />
          <span style={{ fontSize: "0.8rem", color: "var(--muted-fg)" }}>
            {post.author.name}
          </span>
          <time style={{ fontSize: "0.75rem", color: "var(--subtext)" }}>
            {new Date(`${post.publishedAt}T12:00:00`).toLocaleDateString(
              language === "en" ? "en-US" : "es-MX",
              {
                month: "short",
                day: "numeric",
                year: "numeric",
              },
            )}
          </time>
        </div>
        <LikeButton
          postId={post.id}
          totalLikes={likes.totalLikes}
          hasLiked={likes.hasUserLiked}
          language={language}
          onToggleLike={() => toggleLike(post.id)}
        />
      </div>
    </article>
  )
}
