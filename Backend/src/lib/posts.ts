import type { Prisma } from "@prisma/client";
import { toDateString } from "./date.js";

export type PostWithAuthor = Prisma.PostGetPayload<{
  include: { author: true; _count: { select: { likes: true } } };
}>;

export type AboutForPosts = Pick<Prisma.AboutGetPayload<{}>, "name" | "avatarImage">;

export function toPostDto(post: PostWithAuthor, about?: AboutForPosts | null) {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    content: post.content,
    category: post.category,
    tags: post.tags,
    coverImage: post.coverImage,
    publishedAt: toDateString(post.publishedAt),
    readTime: post.readTime,
    status: post.status,
    views: post.views,
    likesCount: post._count.likes,
    featured: post.featured,
    author: {
      name: about?.name.trim() || post.author.name,
      avatar: about?.avatarImage || post.author.avatar,
      bio: "",
      twitter: post.author.twitter,
    },
  };
}