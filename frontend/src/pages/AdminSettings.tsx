import { useEffect, useMemo, useRef, useState } from "react"

import { markdownHtml, presentationHtml } from "@/lib/presentationHtml"

import {
  parseSkillGroups,
  serializeSkillGroups,
  type SkillGroup,
} from "@/lib/skillGroups"

import { useAbout, type Experience } from "@/context/AboutContext"

import { api } from "@/lib/api"

import AdminInterviews from "@/pages/AdminInterviews"

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(String(reader.result))

    reader.onerror = () => reject(new Error("Could not read file"))

    reader.readAsDataURL(file)
  })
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

  outline: "none",

  transition: "border-color 0.15s",
}

const labelStyle: React.CSSProperties = {
  display: "block",

  fontSize: "0.75rem",

  fontFamily: "var(--font-mono)",

  letterSpacing: "0.06em",

  textTransform: "uppercase",

  color: "var(--muted-fg)",

  marginBottom: 6,
}

function focusAccent(
  e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
) {
  e.currentTarget.style.borderColor = "var(--accent)"
}

function blurBorder(
  e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
) {
  e.currentTarget.style.borderColor = "var(--border)"
}

function Field({
  label,

  hint,

  children,
}: {
  label: string

  hint?: string

  children: React.ReactNode
}) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      {children}
      {hint && (
        <div
          style={{
            fontSize: "0.6875rem",

            color: "var(--muted-fg)",

            marginTop: 4,
          }}
        >
          {hint}
        </div>
      )}
    </div>
  )
}

function saveButtonStyle(disabled: boolean): React.CSSProperties {
  return {
    padding: "9px 20px",

    backgroundColor: "var(--accent)",

    color: "var(--accent-fg)",

    border: "none",

    borderRadius: 6,

    fontSize: "0.875rem",

    fontWeight: 600,

    cursor: disabled ? "not-allowed" : "pointer",

    fontFamily: "var(--font-sans)",

    opacity: disabled ? 0.5 : 1,

    transition: "opacity 0.15s",
  }
}

function MarkdownEditor({
  value,

  onChange,

  label,

  placeholder,
}: {
  value: string

  onChange: (value: string) => void

  label: string

  placeholder: string
}) {
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write")

  const previewHtml = useMemo(() => presentationHtml(value), [value])

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: "7px 12px",

    border: 0,

    borderBottom: `2px solid ${active ? "var(--accent)" : "transparent"}`,

    background: "transparent",

    color: active ? "var(--foreground)" : "var(--muted-fg)",

    cursor: "pointer",

    font: "inherit",

    fontSize: "0.8125rem",
  })

  return (
    <div
      style={{
        border: "1px solid var(--border)",

        borderRadius: 5,

        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",

          gap: 4,

          padding: "0 8px",

          borderBottom: "1px solid var(--border)",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("write")}
          style={tabStyle(activeTab === "write")}
        >
          Escribir
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("preview")}
          style={tabStyle(activeTab === "preview")}
        >
          Vista previa
        </button>
      </div>
      {activeTab === "write" ? (
        <textarea
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={5}
          style={{
            ...inputStyle,

            display: "block",

            border: 0,

            borderRadius: 0,

            resize: "vertical",

            lineHeight: 1.65,
          }}
          onFocus={focusAccent}
          onBlur={blurBorder}
        />
      ) : (
        <div
          className="prose-blog"
          style={{ minHeight: 96, padding: 12 }}
          dangerouslySetInnerHTML={{
            __html:
              previewHtml ||
              "<p style='color:var(--muted-fg)'>Aún no hay texto.</p>",
          }}
        />
      )}
      <div
        style={{
          padding: "7px 12px",

          borderTop: "1px solid var(--border)",

          color: "var(--muted-fg)",

          fontSize: "0.6875rem",
        }}
      >
        Puedes usar formato Markdown, igual que en los artículos: **negritas**,
        listas y enlaces.
      </div>
    </div>
  )
}

function HtmlEditor({
  value,

  onChange,

  label,

  placeholder,
}: {
  value: string

  onChange: (value: string) => void

  label: string

  placeholder: string
}) {
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write")

  const previewHtml = useMemo(() => presentationHtml(value), [value])

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: "7px 12px",

    border: 0,

    borderBottom: `2px solid ${active ? "var(--accent)" : "transparent"}`,

    background: "transparent",

    color: active ? "var(--foreground)" : "var(--muted-fg)",

    cursor: "pointer",

    font: "inherit",

    fontSize: "0.8125rem",
  })

  return (
    <div
      style={{
        border: "1px solid var(--border)",

        borderRadius: 5,

        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",

          gap: 4,

          padding: "0 8px",

          borderBottom: "1px solid var(--border)",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("write")}
          style={tabStyle(activeTab === "write")}
        >
          Escribir HTML
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("preview")}
          style={tabStyle(activeTab === "preview")}
        >
          Vista previa
        </button>
      </div>
      {activeTab === "write" ? (
        <textarea
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={7}
          spellCheck={false}
          style={{
            ...inputStyle,

            display: "block",

            border: 0,

            borderRadius: 0,

            resize: "vertical",

            lineHeight: 1.65,

            fontFamily: "var(--font-mono)",
          }}
          onFocus={focusAccent}
          onBlur={blurBorder}
        />
      ) : (
        <div
          className="prose-blog"
          style={{ minHeight: 96, padding: 12 }}
          dangerouslySetInnerHTML={{
            __html:
              previewHtml ||
              "<p style='color:var(--muted-fg)'>Aún no hay texto.</p>",
          }}
        />
      )}
      <div
        style={{
          padding: "7px 12px",

          borderTop: "1px solid var(--border)",

          color: "var(--muted-fg)",

          fontSize: "0.6875rem",
        }}
      >
        Puedes usar HTML como &lt;p&gt;, &lt;strong&gt;, &lt;em&gt;, &lt;br&gt;,
        &lt;ul&gt;, &lt;a&gt; y &lt;span&gt;. También conserva Markdown.
      </div>
    </div>
  )
}

type ExperienceFormValues = {
  role: string

  company: string

  period: string

  description: string
}

function ExperienceRow({
  item,

  onSave,

  onDelete,
}: {
  item: Experience

  onSave: (id: string, data: ExperienceFormValues) => Promise<void>

  onDelete: (id: string) => Promise<void>
}) {
  const [editing, setEditing] = useState(false)

  const [role, setRole] = useState(item.role)

  const [company, setCompany] = useState(item.company)

  const [period, setPeriod] = useState(item.period)

  const [description, setDescription] = useState(item.description)

  const [saving, setSaving] = useState(false)

  const [error, setError] = useState("")

  const [confirmDelete, setConfirmDelete] = useState(false)

  const cancelEdit = () => {
    setRole(item.role)

    setCompany(item.company)

    setPeriod(item.period)

    setDescription(item.description)

    setError("")

    setEditing(false)
  }

  const handleSave = async () => {
    if (!role.trim() || !company.trim() || !period.trim()) return

    setSaving(true)

    setError("")

    try {
      await onSave(item.id, {
        role: role.trim(),

        company: company.trim(),

        period: period.trim(),

        description: description.trim(),
      })

      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true)

      setTimeout(() => setConfirmDelete(false), 3000)

      return
    }

    try {
      await onDelete(item.id)
    } catch (err) {
      console.error("Failed to delete experience", err)
    }
  }

  if (editing) {
    return (
      <div
        style={{
          padding: "16px 20px",

          borderBottom: "1px solid var(--border)",

          display: "flex",

          flexDirection: "column",

          gap: 10,
        }}
      >
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}
        >
          <input
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Rol"
            style={inputStyle}
            onFocus={focusAccent}
            onBlur={blurBorder}
          />
          <input
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Empresa"
            style={inputStyle}
            onFocus={focusAccent}
            onBlur={blurBorder}
          />
        </div>
        <input
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          placeholder="Periodo (ej. 2023 — Presente)"
          style={inputStyle}
          onFocus={focusAccent}
          onBlur={blurBorder}
        />
        <MarkdownEditor
          value={description}
          onChange={setDescription}
          label="Descripción de experiencia"
          placeholder="Describe tus responsabilidades y logros..."
        />
        {error && (
          <div style={{ fontSize: "0.75rem", color: "#EF4444" }}>{error}</div>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={handleSave}
            disabled={saving || !role.trim() || !company.trim()}
            style={saveButtonStyle(saving || !role.trim() || !company.trim())}
          >
            {saving ? "Guardando…" : "Guardar"}
          </button>
          <button
            onClick={cancelEdit}
            style={{
              padding: "9px 16px",

              background: "var(--muted)",

              border: "1px solid var(--border)",

              borderRadius: 6,

              color: "var(--foreground)",

              fontSize: "0.875rem",

              cursor: "pointer",

              fontFamily: "var(--font-sans)",
            }}
          >
            Cancelar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        display: "flex",

        alignItems: "flex-start",

        justifyContent: "space-between",

        gap: 16,

        padding: "16px 20px",

        borderBottom: "1px solid var(--border)",

        transition: "background 0.1s",
      }}
      onMouseOver={(e) =>
        (e.currentTarget.style.backgroundColor = "var(--muted)")
      }
      onMouseOut={(e) =>
        (e.currentTarget.style.backgroundColor = "transparent")
      }
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: "0.75rem",

            color: "var(--muted-fg)",

            fontFamily: "var(--font-mono)",

            marginTop: 4,
          }}
        >
          {item.period} · {item.company}
        </div>
        <div style={{ fontWeight: 600, fontSize: "0.9rem", marginTop: 4 }}>
          {item.role}
        </div>
        <div
          className="prose-blog"
          style={{
            marginTop: 6,

            fontSize: "0.8125rem",
          }}
          dangerouslySetInnerHTML={{
            __html: markdownHtml(item.description),
          }}
        ></div>
      </div>
      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
        <button
          onClick={() => setEditing(true)}
          style={{
            padding: "5px 12px",

            background: "var(--muted)",

            border: "1px solid var(--border)",

            borderRadius: 5,

            color: "var(--foreground)",

            fontSize: "0.75rem",

            cursor: "pointer",

            fontFamily: "var(--font-sans)",
          }}
        >
          Edit
        </button>
        <button
          onClick={handleDelete}
          style={{
            padding: "5px 12px",

            background: confirmDelete ? "rgba(239,68,68,0.15)" : "transparent",

            border: `1px solid ${
              confirmDelete ? "rgba(239,68,68,0.5)" : "var(--border)"
            }`,

            borderRadius: 5,

            color: confirmDelete ? "#EF4444" : "var(--muted-fg)",

            fontSize: "0.75rem",

            cursor: "pointer",

            fontFamily: "var(--font-sans)",
          }}
        >
          {confirmDelete ? "Confirm" : "Delete"}
        </button>
      </div>
    </div>
  )
}

function AddExperienceForm({
  onAdd,

  onCancel,
}: {
  onAdd: (data: ExperienceFormValues) => Promise<void>

  onCancel: () => void
}) {
  const [role, setRole] = useState("")

  const [company, setCompany] = useState("")

  const [period, setPeriod] = useState("")

  const [description, setDescription] = useState("")

  const [saving, setSaving] = useState(false)

  const [error, setError] = useState("")

  const handleAdd = async () => {
    if (!role.trim() || !company.trim() || !period.trim()) return

    setSaving(true)

    setError("")

    try {
      await onAdd({
        role: role.trim(),

        company: company.trim(),

        period: period.trim(),

        description: description.trim(),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo agregar")

      setSaving(false)
    }
  }

  return (
    <div
      style={{
        padding: "16px 20px",

        borderBottom: "1px solid var(--border)",

        display: "flex",

        flexDirection: "column",

        gap: 10,

        backgroundColor: "var(--muted)",
      }}
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <input
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="Rol"
          style={inputStyle}
          onFocus={focusAccent}
          onBlur={blurBorder}
        />
        <input
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Empresa"
          style={inputStyle}
          onFocus={focusAccent}
          onBlur={blurBorder}
        />
      </div>
      <input
        value={period}
        onChange={(e) => setPeriod(e.target.value)}
        placeholder="Periodo (ej. 2023 — Presente)"
        style={inputStyle}
        onFocus={focusAccent}
        onBlur={blurBorder}
      />
      <MarkdownEditor
        value={description}
        onChange={setDescription}
        label="Descripción de experiencia"
        placeholder="Describe tus responsabilidades y logros..."
      />
      {error && (
        <div style={{ fontSize: "0.75rem", color: "#EF4444" }}>{error}</div>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={handleAdd}
          disabled={saving || !role.trim() || !company.trim()}
          style={saveButtonStyle(saving || !role.trim() || !company.trim())}
        >
          {saving ? "Guardando…" : "Agregar"}
        </button>
        <button
          onClick={onCancel}
          style={{
            padding: "9px 16px",

            background: "var(--card)",

            border: "1px solid var(--border)",

            borderRadius: 6,

            color: "var(--foreground)",

            fontSize: "0.875rem",

            cursor: "pointer",

            fontFamily: "var(--font-sans)",
          }}
        >
          Cancelar
        </button>
      </div>
    </div>
  )
}

export default function AdminSettings() {
  const {
    about,

    loading,

    error: loadError,

    refresh,

    updateProfile,
  } = useAbout()

  const initialized = useRef(false)

  const [name, setName] = useState("")

  const [handle, setHandle] = useState("")

  const [welcome, setWelcome] = useState("")

  const [aboutTitle, setAboutTitle] = useState("")

  const [aboutIntro, setAboutIntro] = useState("")

  const [email, setEmail] = useState("")

  const [linkedinUrl, setLinkedinUrl] = useState("")

  const [githubUrl, setGithubUrl] = useState("")

  const [skillGroups, setSkillGroups] = useState<SkillGroup[]>([])

  const [avatarImage, setAvatarImage] = useState("")

  const [ctaTitle, setCtaTitle] = useState("")

  const [ctaText, setCtaText] = useState("")

  const [ctaButtonLabel, setCtaButtonLabel] = useState("")

  const [saving, setSaving] = useState(false)

  const [saved, setSaved] = useState(false)

  const [saveError, setSaveError] = useState("")

  const [uploading, setUploading] = useState(false)

  const [uploadError, setUploadError] = useState("")

  const fileInputRef = useRef<HTMLInputElement>(null)

  const [activeTab, setActiveTab] =
    useState<"principal" | "perfil" | "redes" | "cta" | "entrevistas">(
      "principal",
    )

  useEffect(() => {
    if (!about || initialized.current) return

    setName(about.name)

    setHandle(about.handle)

    setWelcome(about.welcome)

    setAboutTitle(about.aboutTitle)

    setAboutIntro(about.aboutIntro)

    setEmail(about.email)

    setLinkedinUrl(about.linkedinUrl)

    setGithubUrl(about.githubUrl)

    setSkillGroups(parseSkillGroups(about.skills))

    setAvatarImage(about.avatarImage)

    setCtaTitle(about.ctaTitle)

    setCtaText(about.ctaText)

    setCtaButtonLabel(about.ctaButtonLabel)

    initialized.current = true
  }, [about])

  const handleUpload = async (file: File) => {
    setUploading(true)

    setUploadError("")

    try {
      const dataUrl = await readFileAsDataURL(file)

      const res = await api<{ url: string }>("/images", {
        method: "POST",

        body: JSON.stringify({ data: dataUrl, mimeType: file.type }),
      })

      setAvatarImage(res.url)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setUploading(false)

      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleSaveProfile = async () => {
    if (!name.trim()) return

    setSaving(true)

    setSaveError("")

    try {
      await updateProfile({
        name: name.trim(),

        handle: handle.trim(),

        welcome: welcome.trim(),

        aboutTitle: aboutTitle.trim(),

        aboutIntro,

        email: email.trim(),

        linkedinUrl: linkedinUrl.trim(),

        githubUrl: githubUrl.trim(),

        skills: serializeSkillGroups(skillGroups),

        avatarImage,

        ctaTitle: ctaTitle.trim(),

        ctaText: ctaText.trim(),

        ctaButtonLabel: ctaButtonLabel.trim(),
      })

      setSaved(true)

      setTimeout(() => setSaved(false), 2000)
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "No se pudo guardar el perfil",
      )
    } finally {
      setSaving(false)
    }
  }

  const filterPillStyle = (active: boolean): React.CSSProperties => ({
    padding: "6px 14px",

    borderRadius: 100,

    fontSize: "0.8125rem",

    border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,

    backgroundColor: active ? "var(--accent)" : "transparent",

    color: active ? "var(--accent-fg)" : "var(--muted-fg)",

    cursor: "pointer",

    transition: "all 0.15s",

    fontWeight: active ? 500 : 400,

    fontFamily: "var(--font-sans)",
  })

  if (loading) {
    return (
      <div style={{ padding: "32px 36px", flex: 1, color: "var(--muted-fg)" }}>
        <p role="status">Cargando configuración…</p>
      </div>
    )
  }

  if (!about) {
    return (
      <div role="alert" style={{ padding: "32px 36px", flex: 1 }}>
        <p>
          No se pudo cargar la configuración:{" "}
          {loadError || "Error desconocido."}
        </p>
        <button type="button" onClick={() => void refresh()}>
          Reintentar
        </button>
      </div>
    )
  }

  const normalizedSkills = serializeSkillGroups(skillGroups)

  const hasUnsavedChanges =
    initialized.current &&
    (name.trim() !== about.name ||
      handle.trim() !== about.handle ||
      welcome.trim() !== about.welcome ||
      aboutTitle.trim() !== about.aboutTitle ||
      aboutIntro !== about.aboutIntro ||
      email.trim() !== about.email ||
      linkedinUrl.trim() !== about.linkedinUrl ||
      githubUrl.trim() !== about.githubUrl ||
      normalizedSkills.join("\n") !== about.skills.join("\n") ||
      avatarImage !== about.avatarImage ||
      ctaTitle.trim() !== about.ctaTitle ||
      ctaText.trim() !== about.ctaText ||
      ctaButtonLabel.trim() !== about.ctaButtonLabel)

  const tabs: Array<{ key: typeof activeTab; label: string }> = [
    { key: "principal", label: "Página principal" },

    { key: "perfil", label: "Perfil" },

    { key: "redes", label: "Redes y habilidades" },

    { key: "cta", label: "Llamado a la acción" },

    { key: "entrevistas", label: "Entrevistas" },
  ]

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: "8px 12px",

    border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,

    borderRadius: 6,

    background: active ? "var(--accent)" : "var(--card)",

    color: active ? "var(--accent-fg)" : "var(--muted-fg)",

    cursor: "pointer",

    fontSize: "0.8125rem",

    fontWeight: active ? 600 : 400,
  })

  const cardStyle: React.CSSProperties = {
    backgroundColor: "var(--card)",

    border: "1px solid var(--border)",

    borderRadius: 8,

    padding: 24,
  }

  return (
    <div
      className="admin-settings"
      style={{ padding: "32px 36px", flex: 1, overflow: "auto" }}
    >
      <div style={{ marginBottom: 24 }}>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "1.625rem",
            fontWeight: 600,
            margin: 0,
          }}
        >
          Configuración
        </h1>
        <p
          style={{
            color: "var(--muted-fg)",
            margin: "4px 0 0",
            fontSize: "0.875rem",
          }}
        >
          Edita el contenido público desde secciones independientes.
        </p>
      </div>

      <div
        style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            aria-pressed={activeTab === tab.key}
            style={tabStyle(activeTab === tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ maxWidth: 720 }}>
        {activeTab === "principal" && (
          <section style={cardStyle}>
            <h2 style={{ fontSize: "1rem", margin: "0 0 16px" }}>
              Página principal
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Field
                label="Texto principal de la portada"
                hint="Aparece debajo de tu nombre en la página principal."
              >
                <textarea
                  value={welcome}
                  onChange={(event) => setWelcome(event.target.value)}
                  rows={4}
                  maxLength={650}
                  style={{
                    ...inputStyle,
                    resize: "vertical",
                    lineHeight: 1.55,
                  }}
                />
              </Field>
              <Field
                label="Título del bloque «Sobre mí»"
                hint="Aparece en la sección «Sobre mí» de la página principal."
              >
                <input
                  value={aboutTitle}
                  onChange={(event) => setAboutTitle(event.target.value)}
                  maxLength={110}
                  style={inputStyle}
                />
              </Field>
              <Field
                label="Introducción breve de «Sobre mí»"
                hint="Aparece en el bloque «Sobre mí» de la página principal."
              >
                <HtmlEditor
                  value={aboutIntro}
                  onChange={setAboutIntro}
                  label="Introducción breve de «Sobre mí»"
                  placeholder="<p>Escribe una introducción en HTML...</p>"
                />
              </Field>
            </div>
          </section>
        )}

        {activeTab === "perfil" && (
          <section style={cardStyle}>
            <h2 style={{ fontSize: "1rem", margin: "0 0 16px" }}>Perfil</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "64px minmax(0, 1fr)",
                  alignItems: "center",
                  gap: 14,
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  padding: "14px 18px",
                }}
              >
                {avatarImage ? (
                  <img
                    src={avatarImage}
                    alt="Vista previa del perfil"
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: "50%",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: "50%",
                      background: "var(--muted)",
                    }}
                  />
                )}
                <div>
                  <strong>{name || "Nombre completo"}</strong>
                  <div
                    style={{
                      color: "var(--muted-fg)",
                      fontSize: "0.8125rem",
                      marginTop: 4,
                    }}
                  >
                    {handle || "@usuario"}
                  </div>
                </div>
              </div>
              <Field label="Nombre completo">
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  style={inputStyle}
                />
              </Field>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 16,
                }}
              >
                <Field label="Usuario / handle">
                  <input
                    value={handle}
                    onChange={(event) => setHandle(event.target.value)}
                    placeholder="@usuario"
                    style={inputStyle}
                  />
                </Field>
                <Field label="Email de contacto">
                  <input
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    type="email"
                    style={inputStyle}
                  />
                </Field>
              </div>
              <Field label="Foto de perfil">
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    style={{ display: "none" }}
                    onChange={(event) =>
                      event.target.files?.[0] &&
                      handleUpload(event.target.files[0])
                    }
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    style={{ ...saveButtonStyle(uploading), flexShrink: 0 }}
                  >
                    {uploading ? "Subiendo…" : "Subir imagen"}
                  </button>
                  <input
                    value={avatarImage}
                    onChange={(event) => setAvatarImage(event.target.value)}
                    placeholder="URL de la imagen"
                    style={{ ...inputStyle, flex: 1 }}
                  />
                </div>
                {uploadError && (
                  <div
                    role="alert"
                    style={{
                      color: "#EF4444",
                      fontSize: "0.75rem",
                      marginTop: 6,
                    }}
                  >
                    {uploadError}
                  </div>
                )}
              </Field>
            </div>
          </section>
        )}

        {activeTab === "redes" && (
          <section style={cardStyle}>
            <h2 style={{ fontSize: "1rem", margin: "0 0 16px" }}>
              Redes y habilidades
            </h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 16,
              }}
            >
              <Field
                label="LinkedIn"
                hint="URL de tu perfil, por ejemplo linkedin.com/in/usuario"
              >
                <input
                  value={linkedinUrl}
                  onChange={(event) => setLinkedinUrl(event.target.value)}
                  placeholder="https://www.linkedin.com/in/usuario"
                  style={inputStyle}
                />
              </Field>
              <Field
                label="GitHub"
                hint="URL de tu perfil, por ejemplo github.com/usuario"
              >
                <input
                  value={githubUrl}
                  onChange={(event) => setGithubUrl(event.target.value)}
                  placeholder="https://github.com/usuario"
                  style={inputStyle}
                />
              </Field>
            </div>
            <div style={{ marginTop: 16 }}>
              <div
                style={{
                  display: "flex",

                  flexDirection: "column",

                  gap: 14,
                }}
              >
                {skillGroups.map((group, index) => (
                  <div
                    key={`${group.title}-${index}`}
                    style={{
                      display: "grid",

                      gridTemplateColumns: "minmax(0, 1fr) auto",

                      gap: 10,

                      padding: 14,

                      border: "1px solid var(--border)",

                      borderRadius: 6,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                      }}
                    >
                      <Field label={`Grupo ${index + 1}`}>
                        <input
                          aria-label={`Título del grupo ${index + 1}`}
                          value={group.title}
                          onChange={(event) =>
                            setSkillGroups((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index
                                  ? { ...item, title: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          placeholder="Nombre de la categoría"
                          style={inputStyle}
                        />
                      </Field>
                      <Field label="Habilidades" hint="Separadas por comas">
                        <textarea
                          aria-label={`Habilidades del grupo ${index + 1}`}
                          value={group.skills.join(", ")}
                          onChange={(event) =>
                            setSkillGroups((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index
                                  ? {
                                      ...item,

                                      skills: event.target.value

                                        .split(",")

                                        .map((skill) => skill.trim())

                                        .filter(Boolean),
                                    }
                                  : item,
                              ),
                            )
                          }
                          rows={3}
                          style={{ ...inputStyle, resize: "vertical" }}
                        />
                      </Field>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSkillGroups((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                      aria-label={`Eliminar grupo ${index + 1}`}
                      title="Eliminar grupo"
                      style={{
                        alignSelf: "start",

                        padding: "6px 10px",

                        border: "1px solid var(--border)",

                        borderRadius: 5,

                        background: "var(--muted)",

                        color: "var(--muted-fg)",

                        cursor: "pointer",
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setSkillGroups((current) => [
                      ...current,

                      { title: "", skills: [] },
                    ])
                  }
                  style={{
                    alignSelf: "start",

                    padding: "8px 12px",

                    border: "1px solid var(--border)",

                    borderRadius: 5,

                    background: "var(--card)",

                    color: "var(--foreground)",

                    cursor: "pointer",
                  }}
                >
                  Agregar grupo
                </button>
              </div>
            </div>
          </section>
        )}

        {activeTab === "cta" && (
          <section style={cardStyle}>
            <h2 style={{ fontSize: "1rem", margin: "0 0 16px" }}>
              Llamado a la acción
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Field label="Título">
                <input
                  value={ctaTitle}
                  onChange={(event) => setCtaTitle(event.target.value)}
                  style={inputStyle}
                />
              </Field>
              <Field label="Texto">
                <textarea
                  value={ctaText}
                  onChange={(event) => setCtaText(event.target.value)}
                  rows={3}
                  style={{ ...inputStyle, resize: "vertical" }}
                />
              </Field>
              <Field
                label="Texto del botón"
                hint="El botón usará el email de contacto de la pestaña Perfil."
              >
                <input
                  value={ctaButtonLabel}
                  onChange={(event) => setCtaButtonLabel(event.target.value)}
                  style={inputStyle}
                />
              </Field>
            </div>
          </section>
        )}

        {activeTab === "entrevistas" && <AdminInterviews />}

        {activeTab !== "entrevistas" && (
          <div
            style={{
              display: "flex",
              gap: 12,
              alignItems: "center",
              marginTop: 20,
            }}
          >
            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={saving || !name.trim() || !hasUnsavedChanges}
              style={saveButtonStyle(
                saving || !name.trim() || !hasUnsavedChanges,
              )}
            >
              {saving
                ? "Guardando…"
                : hasUnsavedChanges
                  ? "Guardar configuración"
                  : "Sin cambios"}
            </button>
            {!hasUnsavedChanges && saved && (
              <span
                role="status"
                style={{ color: "var(--accent)", fontSize: "0.8125rem" }}
              >
                Guardado
              </span>
            )}
            {hasUnsavedChanges && (
              <span
                role="status"
                style={{ color: "var(--muted-fg)", fontSize: "0.8125rem" }}
              >
                Hay cambios sin guardar
              </span>
            )}
            {saveError && (
              <span
                role="alert"
                style={{ color: "#EF4444", fontSize: "0.8125rem" }}
              >
                {saveError}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
