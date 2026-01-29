// lib/types.ts
export type EventStatus = "open" | "finalized" | "draft"

export type PrizePercentage = {
  place: number
  percentage: number
}

export type Tournament = {
  id: string
  name: string
  cost: number
  prizePercentages?: PrizePercentage[]
}

export type Attendee = {
  id: string
  gamertag: string
  isBDPlayer?: boolean
  tournaments: string[] // tournament ids
  paymentMethod?: "cash" | "card" | "other"
  arrivalTime?: string
}

export type Event = {
  id: string
  name: string
  date?: string // stored as "YYYY-MM-DD" when created from date input
  location?: string
  description?: string
  venueCost: number
  tournaments: Tournament[]
  attendees: Attendee[]
  prizePercentages: PrizePercentage[]
  participantLimit?: number
  status?: EventStatus
}