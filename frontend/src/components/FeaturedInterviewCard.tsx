import { useState } from "react"

interface FeaturedInterviewCardProps {
  id: string
  image: string
  kicker: string
  title: string
  summary: string
  guestName: string
  guestRole: string
  readLabel: string
  onOpen: (event: React.MouseEvent<HTMLButtonElement>) => void
}

export default function FeaturedInterviewCard({
  id,
  image,
  kicker,
  title,
  summary,
  guestName,
  guestRole,
  readLabel,
  onOpen,
}: FeaturedInterviewCardProps) {
  const [imageFailed, setImageFailed] = useState(!image)

  return (
    <article
      id="entrevista-destacada"
      className="editorial-featured-interview-card"
      aria-labelledby={`featured-interview-title-${id}`}
    >
      <div className="editorial-featured-interview-visual">
        {!imageFailed ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <svg viewBox="0 0 520 364" aria-hidden="true">
            <defs>
              <radialGradient id="featured-interview-halo">
                <stop stopColor="var(--accent)" stopOpacity=".55" />
                <stop
                  offset="1"
                  stopColor="var(--sidebar)"
                  stopOpacity="0"
                />
              </radialGradient>
            </defs>
            <path
              d="M0 0h520v364H0z"
              fill="url(#featured-interview-halo)"
            />
            <path
              d="M260 118 278 164 324 182 278 200 260 246 242 200 196 182 242 164Z"
              fill="var(--accent-fg)"
            />
          </svg>
        )}
      </div>
      <div className="editorial-featured-interview-copy">
        <p className="editorial-featured-interview-kicker">{kicker}</p>
        <h3 id={`featured-interview-title-${id}`}>{title}</h3>
        <p className="editorial-featured-interview-summary">{summary}</p>
        <p className="editorial-featured-interview-guest">
          <strong>{guestName}</strong>
          <span>{guestRole}</span>
        </p>
        <button
          type="button"
          className="editorial-interview-link"
          onClick={onOpen}
        >
          {readLabel} <span aria-hidden="true">→</span>
        </button>
      </div>
    </article>
  )
}
