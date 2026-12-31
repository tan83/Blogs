import { Router, type Request, type Response } from "express";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Prisma, type PostStatus } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import {
  getPresignedUrlTtl,
  getR2Storage,
  R2ConfigurationError,
} from "../lib/r2.js";

const router = Router();
const modalityKeys = ["leaders", "innovation"] as const;
type ModalityKey = (typeof modalityKeys)[number];
const maxAudioBytes = 100 * 1024 * 1024;
const audioTypes = new Map([
  ["audio/mpeg", ".mp3"],
  ["audio/mp4", ".m4a"],
  ["audio/aac", ".aac"],
  ["audio/wav", ".wav"],
  ["audio/x-wav", ".wav"],
  ["audio/ogg", ".ogg"],
  ["audio/webm", ".webm"],
  ["audio/x-m4a", ".m4a"],
]);

interface InterviewQuestion {
  question: string;
  answer: string;
}

interface InterviewInput {
  title?: string;
  summary?: string;
  coverImage?: string;
  guestName?: string;
  guestRole?: string;
  guestPhoto?: string;
  guestSpecialty?: string;
  introduction?: string;
  questions?: InterviewQuestion[];
  reflection?: string;
  guestProfile?: string;
  guestLinkedinUrl?: string;
  linkedinAuthorized?: boolean;
  content?: string;
  status?: PostStatus;
  isDemo?: boolean;
  isFeatured?: boolean;
  order?: number;
  modalityKey?: ModalityKey;
}

function isModalityKey(value: unknown): value is ModalityKey {
  return typeof value === "string" && modalityKeys.includes(value as ModalityKey);
}

function isPostStatus(value: unknown): value is PostStatus {
  return value === "draft" || value === "published";
}

function normalizeQuestions(value: unknown): InterviewQuestion[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.map((item) => {
    const question =
      item && typeof item === "object" && "question" in item &&
      typeof item.question === "string"
        ? item.question.trim()
        : "";
    const answer =
      item && typeof item === "object" && "answer" in item &&
      typeof item.answer === "string"
        ? item.answer.trim()
        : "";
    return { question, answer };
  });
}

function questionsAsJson(
  questions: InterviewQuestion[] | undefined,
): Prisma.InputJsonArray | undefined {
  return questions?.map(({ question, answer }) => ({ question, answer }));
}

function normalizeInterviewInput(body: unknown): InterviewInput {
  if (!body || typeof body !== "object") return {};
  const value = body as Record<string, unknown>;

  return {
    title: typeof value.title === "string" ? value.title.trim() : undefined,
    summary: typeof value.summary === "string" ? value.summary.trim() : undefined,
    coverImage:
      typeof value.coverImage === "string" ? value.coverImage.trim() : undefined,
    guestName:
      typeof value.guestName === "string" ? value.guestName.trim() : undefined,
    guestRole:
      typeof value.guestRole === "string" ? value.guestRole.trim() : undefined,
    guestPhoto:
      typeof value.guestPhoto === "string" ? value.guestPhoto.trim() : undefined,
    guestSpecialty:
      typeof value.guestSpecialty === "string"
        ? value.guestSpecialty.trim()
        : undefined,
    introduction:
      typeof value.introduction === "string" ? value.introduction.trim() : undefined,
    questions: normalizeQuestions(value.questions),
    reflection:
      typeof value.reflection === "string" ? value.reflection.trim() : undefined,
    guestProfile:
      typeof value.guestProfile === "string" ? value.guestProfile.trim() : undefined,
    guestLinkedinUrl:
      typeof value.guestLinkedinUrl === "string"
        ? value.guestLinkedinUrl.trim()
        : undefined,
    linkedinAuthorized:
      typeof value.linkedinAuthorized === "boolean"
        ? value.linkedinAuthorized
        : undefined,
    content: typeof value.content === "string" ? value.content : undefined,
    status: isPostStatus(value.status) ? value.status : undefined,
    isDemo: typeof value.isDemo === "boolean" ? value.isDemo : undefined,
    isFeatured:
      typeof value.isFeatured === "boolean" ? value.isFeatured : undefined,
    order:
      typeof value.order === "number" &&
      Number.isInteger(value.order) &&
      value.order >= 0
        ? value.order
        : undefined,
    modalityKey: isModalityKey(value.modalityKey)
      ? value.modalityKey
      : undefined,
  };
}

function hasRequiredInterviewFields(input: InterviewInput): boolean {
  return Boolean(
    input.title &&
      input.guestName &&
      input.guestRole &&
      input.modalityKey &&
      input.status,
  );
}

function isLinkedinProfileUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      ["linkedin.com", "www.linkedin.com"].includes(url.hostname.toLowerCase()) &&
      url.pathname.startsWith("/in/") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function hasCompletePublishedStructure(input: InterviewInput): boolean {
  if (input.status !== "published" || input.isDemo) return true;
  const questions = input.questions;
  return Boolean(
    input.guestPhoto &&
      input.guestSpecialty &&
      input.introduction &&
      questions &&
      questions.length >= 6 &&
      questions.length <= 10 &&
      questions.every((item) => item.question && item.answer) &&
      input.reflection &&
      input.guestProfile &&
      (!input.linkedinAuthorized ||
        (input.guestLinkedinUrl && isLinkedinProfileUrl(input.guestLinkedinUrl))),
  );
}

function publicInterview<
  T extends {
    linkedinAuthorized: boolean;
    guestLinkedinUrl: string;
    audioKey: string | null;
  },
>(
  interview: T,
): Omit<T, "guestLinkedinUrl" | "audioKey"> & {
  guestLinkedinUrl: string;
  hasAudio: boolean;
} {
  const { audioKey, guestLinkedinUrl, ...publicData } = interview;
  return {
    ...publicData,
    guestLinkedinUrl: interview.linkedinAuthorized ? guestLinkedinUrl : "",
    hasAudio: Boolean(audioKey),
  };
}

function adminInterview<
  T extends { audioKey: string | null },
>(interview: T): Omit<T, "audioKey"> & { hasAudio: boolean } {
  const { audioKey, ...adminData } = interview;
  return { ...adminData, hasAudio: Boolean(audioKey) };
}

function handleAudioError(res: Response, error: unknown, message: string) {
  if (error instanceof R2ConfigurationError) {
    return res.status(503).json({ message: error.message });
  }
  console.error(error);
  return res.status(502).json({ message });
}

function safeAudioFileName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const fileName = value.trim();
  if (!fileName || fileName.length > 255) return null;
  return fileName.replace(/[\\/\r\n"]/g, "_");
}

function interviewPayload(includeDrafts: boolean) {
  return prisma.interviewModality.findMany({
    orderBy: { order: "asc" },
    include: {
      interviews: {
        where: includeDrafts ? undefined : { status: "published" },
        orderBy: [{ order: "asc" }, { createdAt: "desc" }],
      },
    },
  });
}

function handleNotFound(res: Response, error: unknown) {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  ) {
    return res.status(404).json({ message: "Interview not found" });
  }
  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

router.get("/admin", requireAuth, async (_req, res) => {
  try {
    const modalities = await interviewPayload(true);
    res.json({
      modalities: modalities.map(({ interviews: _interviews, ...modality }) => modality),
      interviews: modalities.flatMap((modality) =>
        modality.interviews.map((interview) => adminInterview({
          ...interview,
          modalityKey: modality.key,
        })),
      ),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load interviews" });
  }
});

router.get("/", async (_req, res) => {
  try {
    const modalities = await interviewPayload(false);
    res.json({
      modalities: modalities.map(({ interviews: _interviews, ...modality }) => modality),
      interviews: modalities.flatMap((modality) =>
        modality.interviews.map((interview) =>
          publicInterview({ ...interview, modalityKey: modality.key }),
        ),
      ),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load interviews" });
  }
});

router.post("/:id/audio/upload-url", requireAuth, async (req, res) => {
  const fileName = safeAudioFileName(req.body?.fileName);
  const contentType = req.body?.contentType;
  const size = req.body?.size;
  if (
    !fileName ||
    typeof contentType !== "string" ||
    !audioTypes.has(contentType) ||
    typeof size !== "number" ||
    !Number.isInteger(size) ||
    size <= 0 ||
    size > maxAudioBytes
  ) {
    return res.status(400).json({
      message: "Choose a supported audio file up to 100 MB.",
    });
  }

  try {
    const interview = await prisma.interview.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });
    if (!interview) return res.status(404).json({ message: "Interview not found" });

    const { client, bucket } = getR2Storage();
    const key = `interviews/${interview.id}/${randomUUID()}${audioTypes.get(contentType)!}`;
    const uploadUrl = await getSignedUrl(
      client,
      new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }),
      { expiresIn: getPresignedUrlTtl("R2_UPLOAD_URL_TTL_SECONDS", 1800, 604800) },
    );
    res.json({ uploadUrl, key });
  } catch (error) {
    handleAudioError(res, error, "Could not prepare the audio upload.");
  }
});

router.post("/:id/audio/complete", requireAuth, async (req, res) => {
  const fileName = safeAudioFileName(req.body?.fileName);
  const key = req.body?.key;
  if (
    !fileName ||
    typeof key !== "string" ||
    !key.startsWith(`interviews/${req.params.id}/`) ||
    key.includes("..")
  ) {
    return res.status(400).json({ message: "Invalid audio upload details." });
  }

  try {
    const interview = await prisma.interview.findUnique({
      where: { id: req.params.id },
    });
    if (!interview) return res.status(404).json({ message: "Interview not found" });

    const { client, bucket } = getR2Storage();
    let audio;
    try {
      audio = await client.send(
        new HeadObjectCommand({ Bucket: bucket, Key: key }),
      );
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "name" in error &&
        (error.name === "NotFound" || error.name === "NoSuchKey")
      ) {
        return res.status(404).json({ message: "Uploaded audio was not found." });
      }
      throw error;
    }

    if (
      !audio.ContentLength ||
      audio.ContentLength > maxAudioBytes ||
      !audio.ContentType ||
      !audioTypes.has(audio.ContentType)
    ) {
      try {
        await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      } catch (cleanupError) {
        console.error("Could not remove invalid interview audio upload", cleanupError);
      }
      return res.status(400).json({
        message: "Uploaded audio must be a supported file up to 100 MB.",
      });
    }

    let updatedInterview: NonNullable<typeof interview>;
    try {
      updatedInterview = await prisma.interview.update({
        where: { id: interview.id },
        data: {
          audioKey: key,
          audioFileName: fileName,
          audioContentType: audio.ContentType,
          audioSize: audio.ContentLength,
        },
      });
    } catch (saveError) {
      try {
        await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      } catch (cleanupError) {
        console.error("Could not remove audio after interview update failed", cleanupError);
      }
      throw saveError;
    }

    let warning: string | undefined;
    if (interview.audioKey && interview.audioKey !== key) {
      try {
        await client.send(
          new DeleteObjectCommand({ Bucket: bucket, Key: interview.audioKey }),
        );
      } catch (cleanupError) {
        console.error("Could not remove replaced interview audio", cleanupError);
        warning = "El audio se actualizó, pero no se pudo eliminar el archivo anterior de R2.";
      }
    }

    res.json({ interview: adminInterview(updatedInterview), warning });
  } catch (error) {
    handleAudioError(res, error, "Could not save interview audio.");
  }
});

router.delete("/:id/audio", requireAuth, async (req, res) => {
  try {
    const interview = await prisma.interview.findUnique({
      where: { id: req.params.id },
    });
    if (!interview) return res.status(404).json({ message: "Interview not found" });
    if (!interview.audioKey) {
      return res.status(404).json({ message: "This interview has no audio." });
    }

    const updatedInterview = await prisma.interview.update({
      where: { id: interview.id },
      data: {
        audioKey: null,
        audioFileName: null,
        audioContentType: null,
        audioSize: null,
      },
    });

    let warning: string | undefined;
    try {
      const { client, bucket } = getR2Storage();
      await client.send(
        new DeleteObjectCommand({ Bucket: bucket, Key: interview.audioKey }),
      );
    } catch (cleanupError) {
      console.error("Could not remove interview audio from R2", cleanupError);
      warning =
        "El audio se quitó de la entrevista, pero el archivo no se pudo eliminar de R2.";
    }

    res.json({ interview: adminInterview(updatedInterview), warning });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not remove interview audio." });
  }
});

router.get("/:id/audio-url", async (req, res) => {
  try {
    const interview = await prisma.interview.findFirst({
      where: { id: req.params.id, status: "published" },
      select: { audioKey: true, audioContentType: true },
    });
    if (!interview) return res.status(404).json({ message: "Interview not found" });
    if (!interview.audioKey || !interview.audioContentType) {
      return res.status(404).json({ message: "This interview has no audio." });
    }

    const { client, bucket } = getR2Storage();
    const url = await getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: bucket,
        Key: interview.audioKey,
        ResponseContentType: interview.audioContentType,
        ResponseContentDisposition: "inline",
      }),
      {
        expiresIn: getPresignedUrlTtl(
          "R2_PLAYBACK_URL_TTL_SECONDS",
          43200,
          604800,
        ),
      },
    );
    res.json({ url });
  } catch (error) {
    handleAudioError(res, error, "Could not prepare interview audio playback.");
  }
});

router.get("/:id", async (req, res) => {
  try {
    const interview = await prisma.interview.findFirst({
      where: { id: req.params.id, status: "published" },
      include: { modality: true },
    });
    if (!interview) return res.status(404).json({ message: "Interview not found" });
    res.json(publicInterview(interview));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load interview" });
  }
});

router.put("/modalities", requireAuth, async (req: Request, res: Response) => {
  const input = req.body?.modalities;
  if (
    !Array.isArray(input) ||
    input.length !== modalityKeys.length ||
    !modalityKeys.every((key) =>
      input.some(
        (item: unknown) =>
          item &&
          typeof item === "object" &&
          "key" in item &&
          item.key === key &&
          "title" in item &&
          typeof item.title === "string" &&
          item.title.trim() &&
          "description" in item &&
          typeof item.description === "string" &&
          item.description.trim(),
      ),
    )
  ) {
    return res.status(400).json({ message: "Both modalities need a title and description" });
  }

  try {
    const modalities = await prisma.$transaction(
      input.map((item: { key: ModalityKey; title: string; description: string }) =>
        prisma.interviewModality.update({
          where: { key: item.key },
          data: { title: item.title.trim(), description: item.description.trim() },
        }),
      ),
    );
    res.json({ modalities });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update interview modalities" });
  }
});

router.post("/", requireAuth, async (req: Request, res: Response) => {
  const input = normalizeInterviewInput(req.body);
  if (!hasRequiredInterviewFields(input)) {
    return res.status(400).json({
      message: "Title, guest, role, status and modality are required",
    });
  }
  if (input.questions && input.questions.length > 10) {
    return res.status(400).json({ message: "An interview can have at most 10 questions" });
  }
  if (input.isFeatured && input.status !== "published") {
    return res.status(400).json({ message: "Only published interviews can be featured" });
  }
  if (!hasCompletePublishedStructure(input)) {
    return res.status(400).json({
      message:
        "Published interviews need a guest photo, specialty, introduction, 6–10 complete questions, reflection and guest profile.",
    });
  }

  try {
    const last = await prisma.interview.findFirst({
      where: { modalityKey: input.modalityKey },
      orderBy: { order: "desc" },
    });
    const interview = await prisma.$transaction(async (transaction) => {
      if (input.isFeatured) {
        await transaction.interview.updateMany({
          where: { isFeatured: true },
          data: { isFeatured: false },
        });
      }

      return transaction.interview.create({
        data: {
          title: input.title!,
          summary: input.summary ?? "",
          coverImage: input.coverImage ?? "",
          guestName: input.guestName!,
          guestRole: input.guestRole!,
          guestPhoto: input.guestPhoto ?? "",
          guestSpecialty: input.guestSpecialty ?? "",
          introduction: input.introduction ?? "",
          questions: questionsAsJson(input.questions) ?? [],
          reflection: input.reflection ?? "",
          guestProfile: input.guestProfile ?? "",
          guestLinkedinUrl: input.guestLinkedinUrl ?? "",
          linkedinAuthorized: input.linkedinAuthorized ?? false,
          content: input.content ?? input.introduction ?? "",
          status: input.status!,
          isDemo: input.isDemo ?? false,
          isFeatured: input.isFeatured ?? false,
          modalityKey: input.modalityKey!,
          order: input.order ?? (last ? last.order + 1 : 0),
        },
      });
    });
    res.status(201).json(adminInterview(interview));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not create interview" });
  }
});

router.put("/:id", requireAuth, async (req: Request, res: Response) => {
  const input = normalizeInterviewInput(req.body);
  if (!hasRequiredInterviewFields(input)) {
    return res.status(400).json({
      message: "Title, guest, role, status and modality are required",
    });
  }
  if (input.questions && input.questions.length > 10) {
    return res.status(400).json({ message: "An interview can have at most 10 questions" });
  }
  if (input.isFeatured && input.status !== "published") {
    return res.status(400).json({ message: "Only published interviews can be featured" });
  }
  if (!hasCompletePublishedStructure(input)) {
    return res.status(400).json({
      message:
        "Published interviews need a guest photo, specialty, introduction, 6–10 complete questions, reflection and guest profile.",
    });
  }

  try {
    const interview = await prisma.$transaction(async (transaction) => {
      if (input.isFeatured) {
        await transaction.interview.updateMany({
          where: { isFeatured: true, id: { not: req.params.id } },
          data: { isFeatured: false },
        });
      }

      return transaction.interview.update({
        where: { id: req.params.id },
        data: {
          title: input.title!,
          summary: input.summary ?? "",
          coverImage: input.coverImage ?? "",
          guestName: input.guestName!,
          guestRole: input.guestRole!,
          guestPhoto: input.guestPhoto,
          guestSpecialty: input.guestSpecialty,
          introduction: input.introduction,
          questions: questionsAsJson(input.questions),
          reflection: input.reflection,
          guestProfile: input.guestProfile,
          guestLinkedinUrl: input.guestLinkedinUrl,
          linkedinAuthorized: input.linkedinAuthorized,
          content: input.content,
          status: input.status!,
          isDemo: input.isDemo,
          isFeatured: input.isFeatured,
          modalityKey: input.modalityKey!,
          order: input.order,
        },
      });
    });
    res.json(adminInterview(interview));
  } catch (error) {
    handleNotFound(res, error);
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const interview = await prisma.interview.findUnique({
      where: { id: req.params.id },
    });
    if (!interview) return res.status(404).json({ message: "Interview not found" });

    await prisma.interview.delete({ where: { id: req.params.id } });
    let warning: string | undefined;
    if (interview.audioKey) {
      try {
        const { client, bucket } = getR2Storage();
        await client.send(
          new DeleteObjectCommand({ Bucket: bucket, Key: interview.audioKey }),
        );
      } catch (cleanupError) {
        console.error("Could not remove audio for deleted interview", cleanupError);
        warning =
          "La entrevista se eliminó, pero el archivo de audio no se pudo borrar de R2.";
      }
    }
    res.json({ warning });
  } catch (error) {
    handleNotFound(res, error);
  }
});

export default router;
