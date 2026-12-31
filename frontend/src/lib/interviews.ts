export type InterviewModalityKey = "leaders" | "innovation"

export type InterviewStatus = "draft" | "published"

export interface InterviewQuestion {
  question: string
  answer: string
}

export interface InterviewModality {
  key: InterviewModalityKey

  title: string

  description: string

  order: number
}

export interface Interview {
  id: string
  title: string
  summary: string
  coverImage: string
  guestName: string

  guestRole: string

  guestPhoto: string

  guestSpecialty: string

  introduction: string

  questions: InterviewQuestion[]

  reflection: string

  guestProfile: string

  guestLinkedinUrl: string

  linkedinAuthorized: boolean

  content: string

  status: InterviewStatus

  isDemo: boolean

  isFeatured: boolean

  hasAudio: boolean

  audioFileName: string | null

  audioContentType: string | null

  audioSize: number | null

  order: number

  modalityKey: InterviewModalityKey

  createdAt: string

  updatedAt: string
}

export interface InterviewData {
  modalities: InterviewModality[]

  interviews: Interview[]
}

export type InterviewInput = Pick<
  Interview,
  | "title"
  | "summary"
  | "coverImage"
  | "guestName"
  | "guestRole"
  | "guestPhoto"
  | "guestSpecialty"
  | "introduction"
  | "questions"
  | "reflection"
  | "guestProfile"
  | "guestLinkedinUrl"
  | "linkedinAuthorized"
  | "status"
  | "isDemo"
  | "isFeatured"
  | "modalityKey"
> & {
  content?: string
  order?: number
}
