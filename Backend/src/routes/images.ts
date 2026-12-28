import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_BASE64_LENGTH = 6 * 1024 * 1024;

function parseImageData(raw: unknown): { mimeType: string; base64: string } | null {
  if (typeof raw !== "string" || raw.trim() === "") return null;

  if (raw.startsWith("data:")) {
    const match = raw.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return null;
    return { mimeType: match[1].toLowerCase(), base64: match[2] };
  }

  return { mimeType: "image/png", base64: raw };
}

function getPublicApiBaseUrl(): string {
  return (process.env.PUBLIC_API_URL || "").replace(/\/+$/, "");
}

function getImageUrl(id: string): string {
  const publicBase = getPublicApiBaseUrl();
  return publicBase ? `${publicBase}/api/images/${id}` : `/api/images/${id}`;
}

// Upload an image, stored in the database as base64
router.post("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as { data?: unknown; mimeType?: unknown; alt?: unknown };
    const parsed = parseImageData(body.data);
    if (!parsed) {
      return res.status(400).json({ message: "Image data is required" });
    }
    if (body.alt !== undefined && typeof body.alt !== "string") {
      return res.status(400).json({ message: "Alt text must be a string" });
    }
    const alt = typeof body.alt === "string" ? body.alt.trim() : "";
    if (alt.length > 300) {
      return res.status(400).json({ message: "Alt text must be 300 characters or fewer" });
    }

    const mimeType =
      typeof body.mimeType === "string" && ALLOWED_MIME.has(body.mimeType)
        ? body.mimeType
        : parsed.mimeType;

    if (!ALLOWED_MIME.has(mimeType)) {
      return res.status(400).json({ message: "Unsupported image type" });
    }
    if (parsed.base64.length > MAX_BASE64_LENGTH) {
      return res.status(400).json({ message: "Image is too large (max 4.5 MB)" });
    }

    const decoded = Buffer.from(parsed.base64, "base64");
    if (decoded.length === 0) {
      return res.status(400).json({ message: "Image data is empty" });
    }
    if (decoded.length > 4.5 * 1024 * 1024) {
      return res.status(400).json({ message: "Image is too large (max 4.5 MB)" });
    }

    const image = await prisma.image.create({
      data: { mimeType, base64: parsed.base64, alt },
    });

    res.status(201).json({
      id: image.id,
      url: getImageUrl(image.id),
      mimeType: image.mimeType,
      alt: image.alt,
      createdAt: image.createdAt,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// List images for the authenticated admin library.
router.get("/", requireAuth, async (_req, res) => {
  try {
    const images = await prisma.image.findMany({
      select: { id: true, mimeType: true, alt: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(images.map((image) => ({ ...image, url: getImageUrl(image.id) })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/:id", requireAuth, async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as { alt?: unknown };
  if (typeof body.alt !== "string" || body.alt.trim().length > 300) {
    return res.status(400).json({ message: "Alt text must be a string of 300 characters or fewer" });
  }

  try {
    const image = await prisma.image.update({
      where: { id: req.params.id },
      data: { alt: body.alt.trim() },
      select: { id: true, mimeType: true, alt: true, createdAt: true },
    });
    res.json({ ...image, url: getImageUrl(image.id) });
  } catch (error) {
    if (error instanceof Error && "code" in error && (error as { code: string }).code === "P2025") {
      return res.status(404).json({ message: "Image not found" });
    }
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const image = await prisma.image.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });
    if (!image) return res.status(404).json({ message: "Image not found" });

    const imageReference = { contains: image.id };
    const [post, about, author] = await Promise.all([
      prisma.post.findFirst({
        where: { OR: [{ coverImage: imageReference }, { content: imageReference }] },
        select: { id: true },
      }),
      prisma.about.findFirst({ where: { avatarImage: imageReference }, select: { id: true } }),
      prisma.author.findFirst({ where: { avatar: imageReference }, select: { id: true } }),
    ]);
    if (post || about || author) {
      return res.status(409).json({ message: "This image is in use and cannot be deleted" });
    }

    await prisma.image.delete({ where: { id: image.id } });
    res.status(204).end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Serve the stored image bytes (public)
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const image = await prisma.image.findUnique({ where: { id: req.params.id } });
    if (!image) return res.status(404).json({ message: "Image not found" });

    const data = Buffer.from(image.base64, "base64");
    res.setHeader("Content-Type", image.mimeType);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.send(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;