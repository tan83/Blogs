import { useCallback, useEffect, useRef, useState } from "react"

import { api } from "@/lib/api"

interface AdminImage {
  id: string

  mimeType: string

  alt: string

  createdAt: string

  url: string
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(String(reader.result))

    reader.onerror = () => reject(new Error("No se pudo leer el archivo"))

    reader.readAsDataURL(file)
  })
}

const cardStyle: React.CSSProperties = {
  backgroundColor: "var(--card)",

  border: "1px solid var(--border)",

  borderRadius: 8,

  overflow: "hidden",
}

export default function AdminImages() {
  const [images, setImages] = useState<AdminImage[]>([])

  const [loading, setLoading] = useState(true)

  const [uploading, setUploading] = useState(false)

  const [savingId, setSavingId] = useState<string | null>(null)

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const [alt, setAlt] = useState("")

  const [error, setError] = useState("")

  const [uploadError, setUploadError] = useState("")

  const [notice, setNotice] = useState("")

  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadImages = useCallback(async () => {
    setLoading(true)

    setError("")

    try {
      setImages(await api<AdminImage[]>("/images"))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las imágenes",
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadImages()
  }, [loadImages])

  const handleUpload = async (file: File) => {
    setUploading(true)

    setUploadError("")

    setNotice("")

    try {
      const data = await readFileAsDataURL(file)

      const image = await api<AdminImage>("/images", {
        method: "POST",

        body: JSON.stringify({ data, mimeType: file.type, alt: alt.trim() }),
      })

      setImages((current) => [image, ...current])

      setAlt("")
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "No se pudo subir la imagen",
      )
    } finally {
      setUploading(false)

      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const saveAlt = async (image: AdminImage) => {
    setSavingId(image.id)

    setError("")

    setNotice("")

    try {
      const updated = await api<AdminImage>(`/images/${image.id}`, {
        method: "PUT",

        body: JSON.stringify({ alt: image.alt }),
      })

      setImages((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )

      setNotice("Texto alternativo guardado")
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar el texto alternativo",
      )
    } finally {
      setSavingId(null)
    }
  }

  const deleteImage = async (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id)

      return
    }

    setError("")

    setNotice("")

    try {
      await api<void>(`/images/${id}`, { method: "DELETE" })

      setImages((current) => current.filter((image) => image.id !== id))

      setConfirmDeleteId(null)

      setNotice("Imagen eliminada")
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo eliminar la imagen",
      )

      setConfirmDeleteId(null)
    }
  }

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(
        new URL(url, window.location.origin).toString(),
      )

      setNotice("URL copiada")

      setError("")
    } catch {
      setError("No se pudo copiar la URL en este navegador")
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",

    padding: "9px 12px",

    backgroundColor: "var(--muted)",

    border: "1px solid var(--border)",

    borderRadius: 5,

    color: "var(--foreground)",

    fontSize: "0.875rem",

    fontFamily: "var(--font-sans)",
  }

  return (
    <div style={{ padding: "32px 36px", flex: 1, overflow: "auto" }}>
      <div style={{ marginBottom: 28 }}>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "1.625rem",
            fontWeight: 600,
            margin: 0,
          }}
        >
          Biblioteca de imágenes
        </h1>
        <p
          style={{
            color: "var(--muted-fg)",
            margin: "4px 0 0",
            fontSize: "0.875rem",
          }}
        >
          Sube, organiza y reutiliza imágenes de publicaciones y del perfil.
        </p>
      </div>

      <section style={{ ...cardStyle, padding: 20, marginBottom: 24 }}>
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "1rem",
            margin: "0 0 14px",
          }}
        >
          Subir imagen
        </h2>
        <div
          style={{
            display: "flex",
            alignItems: "end",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <label
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              flex: "1 1 280px",
              fontSize: "0.8125rem",
            }}
          >
            Texto alternativo
            <input
              value={alt}
              onChange={(event) => setAlt(event.target.value)}
              maxLength={300}
              placeholder="Describe brevemente la imagen"
              style={inputStyle}
            />
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            disabled={uploading}
            onChange={(event) => {
              const file = event.target.files?.[0]

              if (file) void handleUpload(file)
            }}
            style={{ maxWidth: 300, fontSize: "0.8125rem" }}
          />
        </div>
        <p
          style={{
            color: "var(--muted-fg)",
            fontSize: "0.75rem",
            margin: "10px 0 0",
          }}
        >
          Formatos: JPEG, PNG, WebP y GIF. Máximo 4.5 MB.
        </p>
        {uploading && (
          <p style={{ color: "var(--muted-fg)", fontSize: "0.8125rem" }}>
            Subiendo imagen…
          </p>
        )}
        {uploadError && (
          <p role="alert" style={{ color: "#EF4444", fontSize: "0.8125rem" }}>
            {uploadError}
          </p>
        )}
      </section>

      {error && (
        <div
          role="alert"
          style={{ color: "#EF4444", fontSize: "0.875rem", marginBottom: 16 }}
        >
          {error}
          {images.length === 0 && (
            <button
              type="button"
              onClick={() => void loadImages()}
              style={{ marginLeft: 12, color: "var(--accent)" }}
            >
              Reintentar
            </button>
          )}
        </div>
      )}
      {notice && (
        <p
          role="status"
          style={{ color: "var(--accent)", fontSize: "0.8125rem" }}
        >
          {notice}
        </p>
      )}
      {loading ? (
        <p style={{ color: "var(--muted-fg)" }}>Cargando imágenes…</p>
      ) : images.length === 0 ? (
        <div
          style={{
            ...cardStyle,
            padding: 32,
            color: "var(--muted-fg)",
            textAlign: "center",
          }}
        >
          Aún no hay imágenes en la biblioteca.
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fill, minmax(min(100%, 260px), 1fr))",
            gap: 16,
          }}
        >
          {images.map((image) => (
            <article key={image.id} style={cardStyle}>
              <img
                src={image.url}
                alt={image.alt}
                style={{
                  display: "block",
                  width: "100%",
                  height: 176,
                  objectFit: "cover",
                  background: "var(--muted)",
                }}
              />
              <div style={{ padding: 16 }}>
                <div
                  style={{
                    color: "var(--muted-fg)",
                    fontSize: "0.75rem",
                    marginBottom: 10,
                  }}
                >
                  {image.mimeType} ·{" "}
                  {new Date(image.createdAt).toLocaleDateString("es-MX")}
                </div>
                <label
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    fontSize: "0.8125rem",
                  }}
                >
                  Texto alternativo
                  <input
                    value={image.alt}
                    maxLength={300}
                    onChange={(event) =>
                      setImages((current) =>
                        current.map((item) =>
                          item.id === image.id
                            ? { ...item, alt: event.target.value }
                            : item,
                        ),
                      )
                    }
                    style={inputStyle}
                  />
                </label>
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    marginTop: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => void saveAlt(image)}
                    disabled={savingId === image.id}
                    style={{ ...inputStyle, width: "auto", cursor: "pointer" }}
                  >
                    {savingId === image.id ? "Guardando…" : "Guardar texto"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyUrl(image.url)}
                    style={{ ...inputStyle, width: "auto", cursor: "pointer" }}
                  >
                    Copiar URL
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteImage(image.id)}
                    style={{
                      ...inputStyle,
                      width: "auto",
                      color: "#EF4444",
                      cursor: "pointer",
                    }}
                  >
                    {confirmDeleteId === image.id
                      ? "Confirmar eliminación"
                      : "Eliminar"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
