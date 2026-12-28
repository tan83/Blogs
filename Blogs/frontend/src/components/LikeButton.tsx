import { useState } from "react";
import { siteText, type SiteLanguage } from "@/lib/siteText";

interface LikeButtonProps {
  postId: string;
  totalLikes: number;
  hasLiked: boolean;
  onToggleLike: () => Promise<void>;
  language?: SiteLanguage;
}

export function LikeButton({
  postId,
  totalLikes,
  hasLiked,
  onToggleLike,
  language = "original",
}: LikeButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const text = siteText[language];

  const handleClick = async () => {
    if (isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      await onToggleLike();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : text.likeError;
      setError(message);
      console.error("Like error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="post-like-wrap">
      <button
        type="button"
        onClick={handleClick}
        disabled={isLoading}
        aria-pressed={hasLiked}
        aria-label={`${hasLiked ? text.unlike : text.like} (${totalLikes})`}
        className={`post-like-button${hasLiked ? " is-liked" : ""}`}
        title={error ? error : undefined}
      >
        <span className="post-like-icon" aria-hidden="true">{hasLiked ? "♥" : "♡"}</span>
        <span>{totalLikes}</span>
      </button>
      {error && <span className="post-like-error" role="alert">{error}</span>}
    </div>
  );
}
