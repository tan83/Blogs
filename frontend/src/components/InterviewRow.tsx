import type { Interview } from "@/lib/interviews"
import { siteText, type SiteLanguage } from "@/lib/siteText"

interface InterviewRowProps {
  interview: Interview
  modality: string
  language: SiteLanguage
  index: number
  onOpen: () => void
}

function getSummary(interview: Interview): string {
  const summary =
    interview.summary ||
    interview.content
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/!\[.*?\]\(.*?\)|\[([^\]]+)\]\(.*?\)/g, "$1")
      .replace(/[#>*_`~-]/g, "")
      .replace(/\s+/g, " ")
      .trim()

  return summary.length > 220 ? `${summary.slice(0, 217).trimEnd()}…` : summary
}

export default function InterviewRow({
  interview,
  modality,
  language,
  index,
  onOpen,
}: InterviewRowProps) {
  const text = siteText[language]
  const wordCount = [
    interview.introduction || interview.content,
    ...interview.questions.flatMap((item) => [item.question, item.answer]),
    interview.reflection,
    interview.guestProfile,
  ]
    .filter(Boolean)
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length
  const minutes = Math.max(1, Math.ceil(wordCount / 200))

  return (
    <li className="editorial-article-row editorial-interview-row">
      <button
        type="button"
        className="editorial-article-link"
        onClick={onOpen}
      >
        <span className="editorial-article-index" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="editorial-article-copy">
          <span className="editorial-article-meta">
            {modality} · {minutes} {text.readTime}
          </span>
          <span className="editorial-article-title">{interview.title}</span>
          <span className="editorial-article-excerpt">
            {getSummary(interview)}
          </span>
          <span className="editorial-interview-row-guest">
            {interview.guestName} · {interview.guestRole}
          </span>
        </span>
        <span className="editorial-article-arrow" aria-hidden="true">
          →
        </span>
      </button>
    </li>
  )
}
