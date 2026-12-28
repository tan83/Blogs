import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { usePosts } from "@/context/PostsContext";
import { api } from "@/lib/api";
import { markdownHtml } from "@/lib/presentationHtml";
import PostCard from "@/components/PostCard";
import { LikeButton } from "@/components/LikeButton";
import { categoryLabel, siteText, type SiteLanguage } from "@/lib/siteText";

const CATEGORY_COLORS: Record<string, string> = {
  Engineering: "#3B82F6",
  Design: "#A855F7",
  Personal: "#F59E0B",
  Career: "#10B981",
};

function ArrowLeft() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>
    </svg>
  );
}

export default function PostDetail() {
  const { slug } = useParams<{ slug: string }>();
  const {
    getPostBySlug,
    posts,
    postLikes,
    toggleLike,
    loading,
    error,
    refresh,
  } = usePosts();
  const [selectedLanguage, setSelectedLanguage] = useState<SiteLanguage>(() => {
    return window.localStorage.getItem("blog-language") === "en" ? "en" : "original";
  });
  const text = siteText[selectedLanguage];
  const [translatedTitle, setTranslatedTitle] = useState<string | null>(null);
  const [translatedExcerpt, setTranslatedExcerpt] = useState<string | null>(null);
  const [translatedContent, setTranslatedContent] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  const post = slug ? getPostBySlug(slug) : undefined;
  const likes = post ? postLikes[post.id] || { totalLikes: 0, hasUserLiked: false } : null;
  const displayedTitle = translatedTitle ?? post?.title ?? "";
  const displayedExcerpt = translatedExcerpt ?? post?.excerpt ?? "";
  const displayedContent = translatedContent ?? post?.content ?? "";

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [slug]);

  useEffect(() => {
    if (!post) return;
    api(`/posts/${post.id}/view`, { method: "POST" }).catch((error) => {
      console.error("Failed to record article view", error);
    });
  }, [post?.id]);

  useEffect(() => {
    setTranslatedTitle(null);
    setTranslatedExcerpt(null);
    setTranslatedContent(null);
    setSelectedLanguage("original");
    setTranslationError(null);
  }, [post?.id]);

  useEffect(() => {
    const handleExternalLanguageChange = (event: Event) => {
      const language = (event as CustomEvent<"original" | "en">).detail;
      if (language === "original") {
        setTranslatedTitle(null);
        setTranslatedExcerpt(null);
        setTranslatedContent(null);
        setSelectedLanguage("original");
        setTranslationError(null);
        return;
      }
      setSelectedLanguage(language);
      void handleTranslate(language);
    };
    window.addEventListener("blog-language-change", handleExternalLanguageChange);
    if (window.localStorage.getItem("blog-language") === "en" && post) {
      setSelectedLanguage("en");
      void handleTranslate("en");
    }
    return () => window.removeEventListener("blog-language-change", handleExternalLanguageChange);
  }, [post?.id]);

  const handleTranslate = async (language: "en") => {
    if (!post) return;

    try {
      setTranslating(true);
      setTranslationError(null);
      setSelectedLanguage(language);
      const result = await api<{ title?: string; excerpt?: string; content?: string }>('/posts/translate', {
        method: 'POST',
        body: JSON.stringify({
          title: post.title,
          excerpt: post.excerpt,
          content: post.content,
          sourceLanguage: 'auto',
          targetLanguage: language,
        }),
      });

      setTranslatedTitle(result.title || post.title);
      setTranslatedExcerpt(result.excerpt || post.excerpt);
      setTranslatedContent(result.content || post.content);
    } catch (error) {
      console.error('Translation failed', error);
      setTranslationError(error instanceof Error ? error.message : text.translationFailedArticle);
    } finally {
      setTranslating(false);
    }
  };

  const htmlContent = useMemo(() => {
    if (!post) return "";
    return markdownHtml(displayedContent);
  }, [displayedContent, post]);

  const related = useMemo(() => {
    if (!post) return [];
    return posts
      .filter((p) => p.id !== post.id && p.status === "published" && (p.category === post.category || p.tags.some((t) => post.tags.includes(t))))
      .slice(0, 3);
  }, [post, posts]);

  if (!post && loading) {
    return (
      <p role="status" style={{ maxWidth: 740, margin: "48px auto", padding: "0 24px", color: "var(--muted-fg)" }}>
        {text.loadingArticle}
      </p>
    );
  }

  if (!post && error) {
    return (
      <div role="alert" style={{ maxWidth: 740, margin: "48px auto", padding: "0 24px" }}>
        <p>{text.cannotLoadArticle} {error}</p>
        <button type="button" onClick={() => void refresh()}>{text.retry}</button>
      </div>
    );
  }

  if (!post) {
    return (
      <div style={{ maxWidth: 740, margin: "48px auto", padding: "0 24px" }}>
        <p>{text.notFound}</p>
        <Link to="/">{text.backToArticles}</Link>
      </div>
    );
  }

  return (
    <div>
      {/* Cover image */}
      <div style={{ width: "100%", height: "min(480px, 60vw)", overflow: "hidden", backgroundColor: "var(--muted)", position: "relative" }}>
        <img
          src={post.coverImage}
          alt={post.title}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, var(--background) 0%, transparent 50%)" }} />
      </div>

      <div style={{ maxWidth: 740, margin: "0 auto", padding: "0 24px 80px" }}>
        {/* Back link */}
        <div style={{ marginTop: 32, marginBottom: 28 }}>
          <Link
            to="/"
            style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--muted-fg)", textDecoration: "none", fontSize: "0.875rem", transition: "color 0.15s" }}
            onMouseOver={e => (e.currentTarget.style.color = "var(--foreground)")}
            onMouseOut={e => (e.currentTarget.style.color = "var(--muted-fg)")}
          >
            <ArrowLeft /> {text.backToArticles}
          </Link>
        </div>

        {/* Category */}
        <span style={{
          fontSize: "0.6875rem",
          fontWeight: 600,
          letterSpacing: "0.07em",
          textTransform: "uppercase",
          color: CATEGORY_COLORS[post.category] || "var(--accent)",
          fontFamily: "var(--font-mono)",
        }}>
          {categoryLabel(post.category, selectedLanguage)}
        </span>

        {/* Title */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", margin: "14px 0 20px" }}>
          <h1 style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(1.875rem, 5vw, 2.75rem)",
            fontWeight: 600,
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            color: "var(--foreground)",
            margin: 0,
          }}>
            {displayedTitle}
          </h1>
        </div>

        {/* Excerpt */}
        <p style={{ fontSize: "1.1rem", color: "var(--muted-fg)", lineHeight: 1.65, margin: "0 0 28px", fontStyle: "italic" }}>
          {displayedExcerpt}
        </p>

        {/* Meta */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          paddingBottom: 28,
          borderBottom: "1px solid var(--border)",
          flexWrap: "wrap",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <img
              src={post.author.avatar}
              alt={post.author.name}
              style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }}
            />
            <div>
              <div style={{ fontSize: "0.875rem", fontWeight: 500 }}>{post.author.name}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--muted-fg)" }}>{post.author.twitter}</div>
            </div>
          </div>
          <div style={{ width: 1, height: 32, backgroundColor: "var(--border)" }} />
          <div style={{ fontSize: "0.8125rem", color: "var(--muted-fg)", display: "flex", gap: 16, alignItems: "center" }}>
            <time>{new Date(post.publishedAt).toLocaleDateString(selectedLanguage === "en" ? "en-US" : "es-MX", { month: "long", day: "numeric", year: "numeric" })}</time>
            <span>·</span>
            <span>{post.readTime} {text.readTime}</span>
          </div>

          <div className="post-actions" aria-label={text.postActions}>
            {translationError && <span className="post-translation-error">{translationError}</span>}

            <LikeButton
              postId={post.id}
              totalLikes={likes?.totalLikes ?? 0}
              hasLiked={likes?.hasUserLiked ?? false}
              language={selectedLanguage}
              onToggleLike={() => toggleLike(post.id)}
            />
          </div>
        </div>

        {/* Tags */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 24, marginBottom: 40 }}>
          {post.tags.map((tag) => (
            <Link
              key={tag}
              to={`/?q=${tag}`}
              style={{
                padding: "4px 10px",
                borderRadius: 100,
                fontSize: "0.75rem",
                border: "1px solid var(--border)",
                color: "var(--muted-fg)",
                textDecoration: "none",
                transition: "all 0.15s",
              }}
              onMouseOver={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"; (e.currentTarget as HTMLElement).style.color = "var(--accent)"; }}
              onMouseOut={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--muted-fg)"; }}
            >
              #{tag}
            </Link>
          ))}
        </div>

        {/* Content */}
        <div
          className="prose-blog"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />

        {/* Author bio */}
        <div style={{
          marginTop: 48,
          padding: 24,
          backgroundColor: "var(--muted)",
          borderRadius: 8,
          border: "1px solid var(--border)",
          display: "flex",
          gap: 16,
          alignItems: "flex-start",
        }}>
          <img
            src={post.author.avatar}
            alt={post.author.name}
            style={{ width: 56, height: 56, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
          />
          <div>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>{post.author.name}</div>
          </div>
        </div>
      </div>

      {/* Related posts */}
      {related.length > 0 && (
        <div style={{ borderTop: "1px solid var(--border)", padding: "48px 24px 80px" }}>
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.375rem", fontWeight: 600, marginBottom: 28 }}>
              {text.continueReading}
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
              {related.map((p) => (
                <PostCard key={p.id} post={p} language={selectedLanguage} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
