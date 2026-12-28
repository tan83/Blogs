import { marked } from "marked"
import DOMPurify from "dompurify"

const sanitizeOptions: DOMPurify.Config = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ["style"],
  FORBID_ATTR: ["style"],
}

export function sanitizeHtml(value: string): string {
  return DOMPurify.sanitize(value, sanitizeOptions)
}

export function markdownHtml(value: string): string {
  return sanitizeHtml(marked.parse(value) as string)
}

export function presentationHtml(value: string): string {
  const decoder = document.createElement("textarea")
  decoder.innerHTML = value
  const decoded = decoder.value
  const containsHtml =
    /<(section|div|p|strong|em|br|ul|ol|li|h[1-6]|a|span|table)\b/i.test(
      decoded,
    )

  const html = containsHtml ? decoded : (marked.parse(decoded) as string)
  return sanitizeHtml(html)
}
