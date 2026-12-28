export interface SkillGroup {
  title: string
  skills: string[]
}

const GROUP_MARKER = "__SKILL_GROUP__:"

export const DEFAULT_SKILL_GROUPS: SkillGroup[] = [
  {
    title: "Liderazgo y Estrategia",
    skills: [
      "Transformación Digital",
      "Liderazgo Estratégico",
      "Dirección de Equipos Tecnológicos",
      "Estrategia Digital",
      "Gestión del Cambio",
      "Innovación Empresarial",
    ],
  },
  {
    title: "Inteligencia Artificial y Automatización",
    skills: [
      "Inteligencia Artificial Generativa",
      "Agentes Inteligentes",
      "Automatización Inteligente",
      "Hiperautomatización",
      "Microsoft Copilot",
      "Copilot Studio",
      "Azure AI",
      "Power Automate",
    ],
  },
  {
    title: "Arquitectura y Desarrollo Tecnológico",
    skills: [
      "Arquitectura de Soluciones",
      "Arquitectura Empresarial",
      "Desarrollo de Software",
      "Power Platform",
      "Python",
      "Go (Golang)",
      "React",
    ],
  },
]

export function parseSkillGroups(skills: string[]): SkillGroup[] {
  if (!skills.some((skill) => skill.startsWith(GROUP_MARKER))) {
    return DEFAULT_SKILL_GROUPS.map((group) => ({
      ...group,
      skills: [...group.skills],
    }))
  }

  const groups: SkillGroup[] = []
  const ungroupedSkills: string[] = []

  for (const skill of skills) {
    if (skill.startsWith(GROUP_MARKER)) {
      groups.push({ title: skill.slice(GROUP_MARKER.length).trim(), skills: [] })
    } else if (groups.length) {
      groups[groups.length - 1].skills.push(skill)
    } else {
      ungroupedSkills.push(skill)
    }
  }

  if (ungroupedSkills.length) {
    groups.unshift({ title: "", skills: ungroupedSkills })
  }

  return groups
}

export function serializeSkillGroups(groups: SkillGroup[]): string[] {
  return groups
    .map((group) => ({
      title: group.title.trim(),
      skills: group.skills.map((skill) => skill.trim()).filter(Boolean),
    }))
    .filter((group) => group.title || group.skills.length)
    .flatMap((group) => [
      `${GROUP_MARKER}${group.title}`,
      ...group.skills,
    ])
}
