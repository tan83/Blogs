import { useCallback, useEffect, useRef, useState } from "react"

import type {
  Interview,
  InterviewData,
  InterviewInput,
  InterviewModality,
  InterviewModalityKey,
  InterviewQuestion,
} from "@/lib/interviews"

import { api } from "@/lib/api"

const fieldStyle: React.CSSProperties = {
  width: "100%",

  border: "1px solid var(--border)",

  borderRadius: 6,

  background: "var(--muted)",

  color: "var(--foreground)",

  padding: "9px 12px",

  font: "inherit",

  fontSize: "0.875rem",
}

const labelStyle: React.CSSProperties = {
  display: "grid",

  gap: 6,

  color: "var(--muted-fg)",

  fontSize: "0.75rem",

  fontFamily: "var(--font-mono)",

  letterSpacing: "0.06em",

  textTransform: "uppercase",
}

const buttonStyle: React.CSSProperties = {
  border: "1px solid var(--border)",

  borderRadius: 6,

  background: "var(--muted)",

  color: "var(--foreground)",

  padding: "8px 12px",

  font: "inherit",

  fontSize: "0.8125rem",

  cursor: "pointer",
}

const primaryButtonStyle: React.CSSProperties = {
  ...buttonStyle,

  borderColor: "var(--accent)",

  background: "var(--accent)",

  color: "var(--accent-fg)",

  fontWeight: 600,
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."))
    reader.readAsDataURL(file)
  })
}

type InterviewFields = Omit<InterviewInput, "order" | "content">

const emptyInterview = (
  modalityKey: InterviewModalityKey,
): InterviewFields => ({
  modalityKey,
  title: "",
  summary: "",
  coverImage: "",
  guestName: "",
  guestRole: "",
  guestPhoto: "",
  guestSpecialty: "",
  introduction: "",
  questions: [],
  reflection: "",
  guestProfile: "",
  guestLinkedinUrl: "",
  linkedinAuthorized: false,
  status: "draft",
  isDemo: false,
  isFeatured: false,
})

export default function AdminInterviews() {
  const [data, setData] = useState<InterviewData | null>(null)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState("")

  const [notice, setNotice] = useState("")

  const [savingModalities, setSavingModalities] = useState(false)
  const [savingInterview, setSavingInterview] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [uploadingGuestPhoto, setUploadingGuestPhoto] = useState(false)
  const [uploadingAudio, setUploadingAudio] = useState(false)
  const [audioError, setAudioError] = useState("")
  const [uploadError, setUploadError] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<InterviewFields | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const guestPhotoInputRef = useRef<HTMLInputElement>(null)
  const audioInputRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)

    setError("")

    try {
      const result = await api<InterviewData>("/interviews/admin")

      setData(result)
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar las entrevistas.",
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const uploadInterviewImage = async (
    file: File,
    field: "coverImage" | "guestPhoto",
  ) => {
    const setUploading =
      field === "coverImage" ? setUploadingCover : setUploadingGuestPhoto
    const inputRef =
      field === "coverImage" ? coverInputRef : guestPhotoInputRef
    setUploading(true)
    setUploadError("")
    try {
      if (file.size > 4.5 * 1024 * 1024) {
        throw new Error("La imagen debe pesar 4.5 MB o menos.")
      }
      const data = await readFileAsDataURL(file)
      const result = await api<{ url: string }>("/images", {
        method: "POST",
        body: JSON.stringify({
          data,
          mimeType: file.type,
          alt:
            field === "guestPhoto"
              ? form?.guestName || "Foto del invitado"
              : form?.title || "Portada de entrevista",
        }),
      })
      setForm((current) =>
        current ? { ...current, [field]: result.url } : current,
      )
    } catch (uploadFailure) {
      setUploadError(
        uploadFailure instanceof Error
          ? uploadFailure.message
          : "No se pudo subir la imagen.",
      )
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  const updateModality = (
    key: InterviewModalityKey,

    field: "title" | "description",

    value: string,
  ) => {
    setData((current) =>
      current
        ? {
            ...current,

            modalities: current.modalities.map((modality) =>
              modality.key === key ? { ...modality, [field]: value } : modality,
            ),
          }
        : current,
    )

    setNotice("")
  }

  const updateQuestion = (
    index: number,
    field: keyof InterviewQuestion,
    value: string,
  ) => {
    setForm((current) =>
      current
        ? {
            ...current,
            questions: current.questions.map((item, itemIndex) =>
              itemIndex === index ? { ...item, [field]: value } : item,
            ),
          }
        : current,
    )
  }

  const saveModalities = async () => {
    if (!data) return

    setSavingModalities(true)

    setError("")

    setNotice("")

    try {
      const result = await api<{ modalities: InterviewModality[] }>(
        "/interviews/modalities",

        {
          method: "PUT",

          body: JSON.stringify({ modalities: data.modalities }),
        },
      )

      setData((current) =>
        current ? { ...current, modalities: result.modalities } : current,
      )

      setNotice("Modalidades guardadas.")
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudieron guardar las modalidades.",
      )
    } finally {
      setSavingModalities(false)
    }
  }

  const beginNew = () => {
    const firstModality = data?.modalities[0]?.key

    if (!firstModality) return

    setEditingId(null)

    setForm(emptyInterview(firstModality))

    setError("")

    setNotice("")
    setAudioError("")
  }

  const beginEdit = (interview: Interview) => {
    const {
      title,
      summary,
      coverImage,
      guestName,
      guestRole,
      guestPhoto,
      guestSpecialty,
      introduction,
      questions,
      reflection,
      guestProfile,
      guestLinkedinUrl,
      linkedinAuthorized,
      status,
      isDemo,
      isFeatured,
      modalityKey,
    } = interview
    setEditingId(interview.id)
    setForm({
      title,
      summary,
      coverImage,
      guestName,
      guestRole,
      guestPhoto,
      guestSpecialty,
      introduction,
      questions,
      reflection,
      guestProfile,
      guestLinkedinUrl,
      linkedinAuthorized,
      status,
      isDemo,
      isFeatured,
      modalityKey,
    })

    setError("")

    setNotice("")
    setAudioError("")
  }

  const saveInterview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!form) return

    const isPublishingComplete = form.isDemo || (
      Boolean(
        form.guestPhoto.trim() &&
          form.guestSpecialty.trim() &&
          form.introduction.trim() &&
          form.reflection.trim() &&
          form.guestProfile.trim() &&
          form.questions.length >= 6 &&
          form.questions.length <= 10 &&
          form.questions.every(
            (item) => item.question.trim() && item.answer.trim(),
          ) &&
          (!form.linkedinAuthorized || form.guestLinkedinUrl.trim()),
      )
    )
    if (form.status === "published" && !isPublishingComplete) {
      setError(
        "Para publicar, completa foto, especialidad, introducción, entre 6 y 10 preguntas con respuesta, reflexión y perfil del invitado.",
      )
      return
    }

    setSavingInterview(true)

    setError("")

    setNotice("")

    try {
      const payload: InterviewInput = {
        ...form,

        title: form.title.trim(),

        guestName: form.guestName.trim(),

        guestRole: form.guestRole.trim(),

        guestPhoto: form.guestPhoto.trim(),

        guestSpecialty: form.guestSpecialty.trim(),

        introduction: form.introduction.trim(),

        questions: form.questions.map((item) => ({
          question: item.question.trim(),
          answer: item.answer.trim(),
        })),

        reflection: form.reflection.trim(),

        guestProfile: form.guestProfile.trim(),

        guestLinkedinUrl: form.guestLinkedinUrl.trim(),

      }

      let savedInterview: Interview
      if (editingId) {
        savedInterview = await api<Interview>(`/interviews/${editingId}`, {
          method: "PUT",

          body: JSON.stringify(payload),
        })
      } else {
        savedInterview = await api<Interview>("/interviews", {
          method: "POST",

          body: JSON.stringify(payload),
        })
      }

      if (editingId) {
        setForm(null)
        setEditingId(null)
      } else {
        setEditingId(savedInterview.id)
      }

      setNotice(
        editingId
          ? "Entrevista actualizada."
          : "Entrevista agregada. Ya puedes adjuntar su audio.",
      )

      await load()
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo guardar la entrevista.",
      )
    } finally {
      setSavingInterview(false)
    }
  }

  const uploadInterviewAudio = async (file: File) => {
    if (!editingId) return
    setUploadingAudio(true)
    setAudioError("")
    setNotice("")
    try {
      if (file.size <= 0 || file.size > 100 * 1024 * 1024) {
        throw new Error("El audio debe pesar más de 0 y hasta 100 MB.")
      }
      const contentType = file.type
      if (!contentType) {
        throw new Error("El navegador no reconoce el formato de audio seleccionado.")
      }
      const prepared = await api<{ uploadUrl: string; key: string }>(
        `/interviews/${editingId}/audio/upload-url`,
        {
          method: "POST",
          body: JSON.stringify({
            fileName: file.name,
            contentType,
            size: file.size,
          }),
        },
      )
      let upload: Response
      try {
        upload = await fetch(prepared.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": contentType },
          body: file,
        })
      } catch {
        throw new Error(
          "No se pudo conectar con R2. Verifica que el CORS del bucket permita PUT desde el dominio del sitio.",
        )
      }
      if (!upload.ok) {
        throw new Error(`R2 rechazó la carga de audio (HTTP ${upload.status}).`)
      }

      const result = await api<{ warning?: string }>(
        `/interviews/${editingId}/audio/complete`,
        {
          method: "POST",
          body: JSON.stringify({ key: prepared.key, fileName: file.name }),
        },
      )
      setNotice(result.warning || "Audio cargado correctamente.")
      await load()
    } catch (failure) {
      setAudioError(
        failure instanceof Error
          ? failure.message
          : "No se pudo cargar el audio.",
      )
    } finally {
      setUploadingAudio(false)
      if (audioInputRef.current) audioInputRef.current.value = ""
    }
  }

  const removeInterviewAudio = async () => {
    if (!editingId) return
    setUploadingAudio(true)
    setAudioError("")
    setNotice("")
    try {
      const result = await api<{ warning?: string }>(
        `/interviews/${editingId}/audio`,
        { method: "DELETE" },
      )
      setNotice(result.warning || "Audio eliminado.")
      await load()
    } catch (failure) {
      setAudioError(
        failure instanceof Error
          ? failure.message
          : "No se pudo eliminar el audio.",
      )
    } finally {
      setUploadingAudio(false)
    }
  }

  const deleteInterview = async (interview: Interview) => {
    if (!window.confirm(`¿Eliminar la entrevista “${interview.title}”?`)) {
      return
    }

    setError("")

    setNotice("")

    try {
      const result = await api<{ warning?: string }>(
        `/interviews/${interview.id}`,
        { method: "DELETE" },
      )

      if (editingId === interview.id) {
        setEditingId(null)

        setForm(null)
      }

      setNotice(result.warning || "Entrevista eliminada.")

      await load()
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "No se pudo eliminar la entrevista.",
      )
    }
  }

  const modalityName = (key: InterviewModalityKey) =>
    data?.modalities.find((item) => item.key === key)?.title ?? key
  const editingInterview =
    data?.interviews.find((item) => item.id === editingId) ?? null

  if (loading && !data) {
    return <p role="status">Cargando entrevistas…</p>
  }

  if (!data) {
    return (
      <section style={{ display: "grid", gap: 12 }}>
        <p role="alert">{error || "No se pudieron cargar las entrevistas."}</p>
        <button type="button" onClick={() => void load()} style={buttonStyle}>
          Reintentar
        </button>
      </section>
    )
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {(error || notice) && (
        <p
          role={error ? "alert" : "status"}
          style={{
            margin: 0,

            color: error ? "#EF4444" : "var(--accent)",

            fontSize: "0.875rem",
          }}
        >
          {error || notice}
        </p>
      )}

      <section
        style={{
          display: "grid",

          gap: 16,

          border: "1px solid var(--border)",

          borderRadius: 8,

          background: "var(--card)",

          padding: 24,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "1rem" }}>Modalidades temáticas</h2>
          <p
            style={{
              margin: "6px 0 0",

              color: "var(--muted-fg)",

              fontSize: "0.8125rem",
            }}
          >
            Edita los títulos y descripciones que aparecen en la página pública.
          </p>
        </div>
        {data.modalities.map((modality) => (
          <div
            key={modality.key}
            style={{
              display: "grid",

              gap: 12,

              borderTop: "1px solid var(--border)",

              paddingTop: 16,
            }}
          >
            <label style={labelStyle}>
              Título
              <input
                value={modality.title}
                maxLength={140}
                onChange={(event) =>
                  updateModality(modality.key, "title", event.target.value)
                }
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              Descripción
              <textarea
                value={modality.description}
                maxLength={800}
                rows={3}
                onChange={(event) =>
                  updateModality(
                    modality.key,

                    "description",

                    event.target.value,
                  )
                }
                style={{ ...fieldStyle, resize: "vertical" }}
              />
            </label>
          </div>
        ))}
        <button
          type="button"
          onClick={() => void saveModalities()}
          disabled={savingModalities}
          style={{ ...primaryButtonStyle, justifySelf: "start" }}
        >
          {savingModalities ? "Guardando…" : "Guardar modalidades"}
        </button>
      </section>

      <section
        style={{
          border: "1px solid var(--border)",

          borderRadius: 8,

          background: "var(--card)",

          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",

            alignItems: "center",

            justifyContent: "space-between",

            gap: 12,

            padding: 20,

            borderBottom: "1px solid var(--border)",
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: "1rem" }}>Entrevistas</h2>
            <p
              style={{
                margin: "6px 0 0",

                color: "var(--muted-fg)",

                fontSize: "0.8125rem",
              }}
            >
              Los borradores solo son visibles en el panel administrativo.
            </p>
          </div>
          {!form && (
            <button type="button" onClick={beginNew} style={primaryButtonStyle}>
              Nueva entrevista
            </button>
          )}
        </div>

        {form && (
          <form
            onSubmit={(event) => void saveInterview(event)}
            style={{
              display: "grid",

              gap: 14,

              padding: 20,

              borderBottom: "1px solid var(--border)",

              background: "var(--muted)",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "0.95rem" }}>
              {editingId ? "Editar entrevista" : "Nueva entrevista"}
            </h3>
            <label style={labelStyle}>
              Modalidad
              <select
                value={form.modalityKey}
                onChange={(event) =>
                  setForm({
                    ...form,

                    modalityKey: event.target.value as InterviewModalityKey,
                  })
                }
                style={fieldStyle}
              >
                {data.modalities.map((modality) => (
                  <option key={modality.key} value={modality.key}>
                    {modality.title}
                  </option>
                ))}
              </select>
            </label>
            <label style={labelStyle}>
              Título de la entrevista
              <input
                required
                maxLength={180}
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                style={fieldStyle}
              />
            </label>
            <div className="admin-interview-form-grid">
              <label style={labelStyle}>
                Invitado/a
                <input
                  required
                  maxLength={140}
                  value={form.guestName}
                  onChange={(event) =>
                    setForm({ ...form, guestName: event.target.value })
                  }
                  style={fieldStyle}
                />
              </label>
              <label style={labelStyle}>
                Cargo o especialidad
                <input
                  required
                  maxLength={180}
                  value={form.guestRole}
                  onChange={(event) =>
                    setForm({ ...form, guestRole: event.target.value })
                  }
                  style={fieldStyle}
                />
              </label>
            </div>
            <label style={labelStyle}>
              Especialidad
              <input
                required={form.status === "published" && !form.isDemo}
                maxLength={180}
                value={form.guestSpecialty}
                onChange={(event) =>
                  setForm({ ...form, guestSpecialty: event.target.value })
                }
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              Fotografía del invitado/a
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  ref={guestPhotoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  style={{ display: "none" }}
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) void uploadInterviewImage(file, "guestPhoto")
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingGuestPhoto}
                  onClick={() => guestPhotoInputRef.current?.click()}
                  style={buttonStyle}
                >
                  {uploadingGuestPhoto ? "Subiendo…" : "Subir foto"}
                </button>
                <input
                  aria-label="URL de la fotografía del invitado"
                  value={form.guestPhoto}
                  onChange={(event) =>
                    setForm({ ...form, guestPhoto: event.target.value })
                  }
                  placeholder="O pega la URL de una foto"
                  style={fieldStyle}
                />
              </div>
              <span
                style={{
                  color: "var(--muted-fg)",
                  fontSize: "0.6875rem",
                  letterSpacing: 0,
                  textTransform: "none",
                }}
              >
                Obligatoria para publicar. Confirma que tienes permiso para usar la fotografía.
              </span>
              {form.guestPhoto && (
                <img
                  src={form.guestPhoto}
                  alt={`Vista previa de ${form.guestName || "la persona invitada"}`}
                  style={{
                    width: 120,
                    height: 120,
                    borderRadius: "50%",
                    objectFit: "cover",
                  }}
                />
              )}
            </label>
            <label style={labelStyle}>
              Resumen para la tarjeta
              <textarea
                rows={3}
                maxLength={420}
                value={form.summary}
                onChange={(event) =>
                  setForm({ ...form, summary: event.target.value })
                }
                style={{ ...fieldStyle, resize: "vertical", lineHeight: 1.55 }}
              />
            </label>
            <label style={labelStyle}>
              Imagen de portada
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  style={{ display: "none" }}
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) void uploadInterviewImage(file, "coverImage")
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingCover}
                  onClick={() => coverInputRef.current?.click()}
                  style={buttonStyle}
                >
                  {uploadingCover ? "Subiendo…" : "Subir imagen"}
                </button>
                <input
                  aria-label="URL de la imagen de portada"
                  value={form.coverImage}
                  onChange={(event) =>
                    setForm({ ...form, coverImage: event.target.value })
                  }
                  placeholder="O pega la URL de una imagen"
                  style={fieldStyle}
                />
              </div>
              <span
                style={{
                  color: "var(--muted-fg)",
                  fontSize: "0.6875rem",
                  letterSpacing: 0,
                  textTransform: "none",
                }}
              >
                Opcional. Las imágenes subidas deben pesar 4.5 MB o menos.
              </span>
              {uploadError && (
                <span role="alert" style={{ color: "#EF4444" }}>
                  {uploadError}
                </span>
              )}
              {form.coverImage && (
                <img
                  src={form.coverImage}
                  alt="Vista previa de portada"
                  style={{
                    width: "100%",
                    height: 120,
                    borderRadius: 6,
                    objectFit: "cover",
                  }}
                />
              )}
            </label>
            <section
              aria-labelledby="interview-audio-heading"
              style={{ display: "grid", gap: 10 }}
            >
              <h4
                id="interview-audio-heading"
                style={{ margin: 0, color: "var(--foreground)" }}
              >
                Audio de la entrevista
              </h4>
              <p
                style={{
                  margin: 0,
                  color: "var(--muted-fg)",
                  fontSize: "0.75rem",
                }}
              >
                Una grabación por entrevista; formatos MP3, M4A, AAC, WAV, OGG o WebM, hasta 100 MB.
              </p>
              {!editingId && (
                <p
                  role="status"
                  style={{
                    margin: 0,
                    color: "var(--muted-fg)",
                    fontSize: "0.75rem",
                  }}
                >
                  Guarda la entrevista primero para habilitar la carga de audio.
                </p>
              )}
              {editingInterview?.hasAudio && (
                <p style={{ margin: 0, color: "var(--muted-fg)", fontSize: "0.8125rem" }}>
                  Audio actual:{" "}
                  {editingInterview.audioFileName}
                  {" · "}
                  {(
                    (editingInterview.audioSize ?? 0) /
                    (1024 * 1024)
                  ).toFixed(1)}{" "}
                  MB
                </p>
              )}
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/mpeg,audio/mp4,audio/aac,audio/wav,audio/x-wav,audio/ogg,audio/webm,audio/x-m4a,.mp3,.m4a,.aac,.wav,.ogg,.webm"
                style={{ display: "none" }}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void uploadInterviewAudio(file)
                }}
              />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <button
                  type="button"
                  disabled={!editingId || uploadingAudio || savingInterview}
                  onClick={() => audioInputRef.current?.click()}
                  style={buttonStyle}
                >
                  {uploadingAudio ? "Subiendo…" : "Subir o reemplazar audio"}
                </button>
                {editingInterview?.hasAudio && (
                  <button
                    type="button"
                    disabled={uploadingAudio || savingInterview}
                    onClick={() => void removeInterviewAudio()}
                    style={{ ...buttonStyle, color: "#EF4444" }}
                  >
                    Quitar audio
                  </button>
                )}
              </div>
              {audioError && (
                <span role="alert" style={{ color: "#EF4444" }}>
                  {audioError}
                </span>
              )}
            </section>
            <label style={labelStyle}>
              Introducción escrita por Jonathan (Markdown)
              <textarea
                required={form.status === "published" && !form.isDemo}
                rows={5}
                maxLength={12000}
                value={form.introduction}
                onChange={(event) =>
                  setForm({ ...form, introduction: event.target.value })
                }
                style={{ ...fieldStyle, resize: "vertical", lineHeight: 1.65 }}
              />
            </label>
            <section
              aria-labelledby="interview-questions-heading"
              style={{ display: "grid", gap: 12 }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div>
                  <h4
                    id="interview-questions-heading"
                    style={{ margin: 0, color: "var(--foreground)" }}
                  >
                    Preguntas y respuestas ({form.questions.length}/10)
                  </h4>
                  <span
                    style={{
                      color: "var(--muted-fg)",
                      fontSize: "0.6875rem",
                      letterSpacing: 0,
                      textTransform: "none",
                    }}
                  >
                    Se requieren de 6 a 10 para publicar.
                  </span>
                </div>
                <button
                  type="button"
                  disabled={form.questions.length >= 10}
                  onClick={() =>
                    setForm({
                      ...form,
                      questions: [
                        ...form.questions,
                        { question: "", answer: "" },
                      ],
                    })
                  }
                  style={buttonStyle}
                >
                  Agregar pregunta
                </button>
              </div>
              {form.questions.map((item, index) => (
                <fieldset
                  key={index}
                  style={{
                    display: "grid",
                    gap: 10,
                    border: "1px solid var(--border)",
                    borderRadius: 6,
                    padding: 14,
                  }}
                >
                  <legend style={{ color: "var(--muted-fg)", fontSize: "0.8rem" }}>
                    Pregunta {index + 1}
                  </legend>
                  <label style={labelStyle}>
                    Pregunta
                    <textarea
                      required={
                        form.status === "published" &&
                        !form.isDemo &&
                        form.questions.length >= 6
                      }
                      rows={2}
                      maxLength={1000}
                      value={item.question}
                      onChange={(event) =>
                        updateQuestion(index, "question", event.target.value)
                      }
                      style={{ ...fieldStyle, resize: "vertical" }}
                    />
                  </label>
                  <label style={labelStyle}>
                    Respuesta completa (Markdown)
                    <textarea
                      required={
                        form.status === "published" &&
                        !form.isDemo &&
                        form.questions.length >= 6
                      }
                      rows={4}
                      maxLength={12000}
                      value={item.answer}
                      onChange={(event) =>
                        updateQuestion(index, "answer", event.target.value)
                      }
                      style={{ ...fieldStyle, resize: "vertical", lineHeight: 1.6 }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        questions: form.questions.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      })
                    }
                    style={{ ...buttonStyle, justifySelf: "start" }}
                  >
                    Quitar pregunta
                  </button>
                </fieldset>
              ))}
            </section>
            <label style={labelStyle}>
              Reflexión final de Jonathan (Markdown)
              <textarea
                required={form.status === "published" && !form.isDemo}
                rows={5}
                maxLength={12000}
                value={form.reflection}
                onChange={(event) =>
                  setForm({ ...form, reflection: event.target.value })
                }
                style={{ ...fieldStyle, resize: "vertical", lineHeight: 1.65 }}
              />
            </label>
            <label style={labelStyle}>
              Perfil del invitado/a
              <textarea
                required={form.status === "published" && !form.isDemo}
                rows={4}
                maxLength={4000}
                value={form.guestProfile}
                onChange={(event) =>
                  setForm({ ...form, guestProfile: event.target.value })
                }
                style={{ ...fieldStyle, resize: "vertical", lineHeight: 1.6 }}
              />
            </label>
            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                color: "var(--foreground)",
                fontSize: "0.875rem",
                letterSpacing: 0,
                textTransform: "none",
              }}
            >
              <input
                type="checkbox"
                checked={form.linkedinAuthorized}
                onChange={(event) =>
                  setForm({
                    ...form,
                    linkedinAuthorized: event.target.checked,
                  })
                }
              />
              <span>
                Tengo autorización para mostrar el perfil de LinkedIn
                <input
                  type="url"
                  aria-label="URL del perfil de LinkedIn del invitado"
                  required={form.linkedinAuthorized}
                  value={form.guestLinkedinUrl}
                  onChange={(event) =>
                    setForm({ ...form, guestLinkedinUrl: event.target.value })
                  }
                  placeholder="https://www.linkedin.com/in/..."
                  style={{ ...fieldStyle, marginTop: 8 }}
                />
              </span>
            </label>
            <label style={labelStyle}>
              Publicación
              <select
                value={form.status}
                onChange={(event) =>
                  setForm({
                    ...form,

                    status: event.target.value as InterviewFields["status"],
                  })
                }
                style={fieldStyle}
              >
                <option value="draft">Borrador</option>
                <option value="published">Publicado</option>
              </select>
            </label>
            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                color: "var(--foreground)",
                fontSize: "0.875rem",
                letterSpacing: 0,
                textTransform: "none",
              }}
            >
              <input
                type="checkbox"
                checked={form.isDemo}
                onChange={(event) =>
                  setForm({ ...form, isDemo: event.target.checked })
                }
              />
              <span>
                Entrevista de demostración
                <span
                  style={{
                    display: "block",
                    marginTop: 4,
                    color: "var(--muted-fg)",
                    fontSize: "0.75rem",
                  }}
                >
                  Muestra un aviso de que la entrevista y sus respuestas son ficticias.
                </span>
              </span>
            </label>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                color: "var(--foreground)",
                fontSize: "0.875rem",
                letterSpacing: 0,
                textTransform: "none",
              }}
            >
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(event) =>
                  setForm({ ...form, isFeatured: event.target.checked })
                }
              />
              Destacar en la sección principal
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="submit"
                disabled={
                  savingInterview ||
                  uploadingCover ||
                  uploadingGuestPhoto ||
                  uploadingAudio ||
                  !form.title.trim() ||
                  !form.guestName.trim() ||
                  !form.guestRole.trim()
                }
                style={primaryButtonStyle}
              >
                {savingInterview ? "Guardando…" : "Guardar entrevista"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setForm(null)

                  setEditingId(null)
                  setAudioError("")
                }}
                disabled={uploadingAudio}
                style={buttonStyle}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {data.interviews.length === 0 ? (
          <p style={{ padding: "18px 20px", color: "var(--muted-fg)" }}>
            Aún no hay entrevistas. Puedes agregar la primera.
          </p>
        ) : (
          data.interviews.map((interview) => (
            <article
              key={interview.id}
              style={{
                display: "flex",

                justifyContent: "space-between",

                gap: 16,

                padding: "16px 20px",

                borderBottom: "1px solid var(--border)",
              }}
            >
              <div style={{ minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,

                    color: "var(--accent)",

                    fontSize: "0.75rem",
                  }}
                >
                  {modalityName(interview.modalityKey)} ·{" "}
                  {interview.status === "published" ? "Publicado" : "Borrador"}
                  {interview.isFeatured ? " · Destacada" : ""}
                  {interview.isDemo ? " · Demostración" : ""}
                </p>
                <h3 style={{ margin: "6px 0 0", fontSize: "0.95rem" }}>
                  {interview.title}
                </h3>
                <p
                  style={{
                    margin: "4px 0 0",

                    color: "var(--muted-fg)",

                    fontSize: "0.8125rem",
                  }}
                >
                  {interview.guestName} · {interview.guestRole}
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => beginEdit(interview)}
                  style={buttonStyle}
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => void deleteInterview(interview)}
                  style={{ ...buttonStyle, color: "#EF4444" }}
                >
                  Eliminar
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  )
}
