// lib/report-generator.ts
import type { Event, PrizePercentage } from "./types"

function sumPercentages(arr?: PrizePercentage[]) {
  if (!arr || !arr.length) return 0
  return arr.reduce((s, p) => s + (p.percentage || 0), 0)
}

function normalizeAndSortPercentages(arr?: PrizePercentage[]) {
  if (!arr || !arr.length) return []
  return arr
    .map((p) => ({ place: Number(p.place), percentage: Number(p.percentage) || 0 }))
    .sort((a, b) => a.place - b.place)
}

/**
 * Parse a date string into a Date that represents local midnight when the input
 * is a date-only string like "YYYY-MM-DD". This avoids the common UTC -> local
 * shift that makes the displayed date be the previous day in negative offsets.
 *
 * If the string already contains a time (T) or timezone (Z) we let Date handle it.
 */
function parseDateAsLocal(dateStr?: string | null) {
  if (!dateStr) return new Date(NaN)
  // If ISO includes time or timezone, use Date parse
  if (dateStr.includes("T") || dateStr.includes("Z")) {
    return new Date(dateStr)
  }
  // Expect "YYYY-MM-DD"
  const parts = dateStr.split("-").map((s) => Number(s))
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    // Construct local midnight for given date
    return new Date(parts[0], parts[1] - 1, parts[2])
  }
  // fallback
  return new Date(dateStr)
}

export function generateReport(event: Event) {
  const hasAnyTournament = (a: any) => (a.tournaments?.length ?? 0) > 0

  const players = event.attendees.filter(hasAnyTournament)
  const bdPlayers = players.filter((a) => a.isBDPlayer)
  const regularPlayers = players.filter((a) => !a.isBDPlayer)

  const venueOnlyAttendees = event.attendees.filter((a) => !hasAnyTournament(a))

  const totalVenue = regularPlayers.length * event.venueCost

  const tournamentDetails = event.tournaments.map((tournament) => {
    const participants = event.attendees.filter((a) => a.tournaments.includes(tournament.id))
    const bdCount = participants.filter((p) => p.isBDPlayer).length
    const nonBDCount = participants.length - bdCount

    const collectedFromNonBD = nonBDCount * tournament.cost
    const bdContributionTakenFromVenue = bdCount * tournament.cost * 0.5 // 50% per BD player taken from venue
    const pot = collectedFromNonBD + bdContributionTakenFromVenue

    const hasTournamentPercentages = Array.isArray(tournament.prizePercentages) && tournament.prizePercentages.length > 0
    const rawPercentages = hasTournamentPercentages ? (tournament.prizePercentages as PrizePercentage[]) : (event.prizePercentages || [])
    const percentages = normalizeAndSortPercentages(rawPercentages)

    const sumPct = sumPercentages(percentages)
    const isPctValid = Math.round(sumPct * 100) / 100 === 100

    const prizeDistribution = percentages.map((p) => ({
      place: p.place,
      percentage: p.percentage,
      amount: (pot * p.percentage) / 100,
    }))

    return {
      id: tournament.id,
      name: tournament.name,
      participants: participants.length,
      cost: tournament.cost,
      collectedFromNonBD,
      bdCount,
      bdContributionTakenFromVenue,
      pot,
      prizeDistribution,
      usedTournamentPercentages: hasTournamentPercentages,
      percentageSum: sumPct,
      percentageValid: isPctValid,
    }
  })

  const totalPrizePool = tournamentDetails.reduce((sum, t) => sum + t.pot, 0)
  const totalBdTaken = tournamentDetails.reduce((sum, t) => sum + t.bdContributionTakenFromVenue, 0)

  const paymentSummary = {
    cash: { count: 0, amount: 0 },
    card: { count: 0, amount: 0 },
    other: { count: 0, amount: 0 },
  }

  event.attendees.forEach((a) => {
    const tournamentsSum = a.tournaments.reduce((acc, tId) => {
      const t = event.tournaments.find((x) => x.id === tId)
      return acc + (t ? t.cost : 0)
    }, 0)

    const amountPaid = a.isBDPlayer ? 0 : (event.venueCost + tournamentsSum)

    const method = a.paymentMethod ? a.paymentMethod : "other"
    if (method === "cash") {
      paymentSummary.cash.count += 1
      paymentSummary.cash.amount += amountPaid
    } else if (method === "card") {
      paymentSummary.card.count += 1
      paymentSummary.card.amount += amountPaid
    } else {
      paymentSummary.other.count += 1
      paymentSummary.other.amount += amountPaid
    }
  })

  // Use local date when formatting the event date for the report to avoid timezone shifts.
  const eventLocalDate = parseDateAsLocal(event.date)
  const formattedEventDate = isNaN(eventLocalDate.getTime())
    ? event.date || ""
    : eventLocalDate.toLocaleDateString("es-ES", { year: "numeric", month: "long", day: "numeric" })

  // Use local date parts to build a filename-safe date (YYYY-MM-DD) without converting through UTC.
  let fileDate = "unknown-date"
  if (!isNaN(eventLocalDate.getTime())) {
    const y = eventLocalDate.getFullYear()
    const m = String(eventLocalDate.getMonth() + 1).padStart(2, "0")
    const d = String(eventLocalDate.getDate()).padStart(2, "0")
    fileDate = `${y}-${m}-${d}`
  }

  let reportContent = `REPORTE DEL EVENTO: ${event.name}\n`
  reportContent += `Fecha: ${formattedEventDate}\n`
  reportContent += `Ubicación: ${event.location}\n`
  reportContent += `\n${"=".repeat(60)}\n\n`

  reportContent += `RESUMEN GENERAL\n`
  reportContent += `Total de Asistentes: ${event.attendees.length}\n`
  reportContent += `Jugadores Regulares: ${regularPlayers.length}\n`
  reportContent += `Jugadores BD: ${bdPlayers.length}\n`
  reportContent += `Solo venue (no juegan): ${venueOnlyAttendees.length}\n`
  reportContent += `\nTotal Recaudado (Venue): $${totalVenue.toFixed(2)}\n`
  reportContent += `Total tomado del Venue para BD (50% inscripciones BD): $${totalBdTaken.toFixed(2)}\n`
  reportContent += `\n${"=".repeat(60)}\n\n`

  reportContent += `TORNEOS\n`
  tournamentDetails.forEach((t) => {
    reportContent += `\n${t.name}\n`
    reportContent += `  Participantes: ${t.participants}\n`
    reportContent += `  Inscripción por participante: $${t.cost.toFixed(2)}\n`
    reportContent += `  Recaudado por participantes (no-BD): $${t.collectedFromNonBD.toFixed(2)}\n`
    reportContent += `  Contribución tomada del venue por BD (50%): $${t.bdContributionTakenFromVenue.toFixed(2)}\n`
    reportContent += `  Pot del torneo: $${t.pot.toFixed(2)}\n`

    reportContent += `  DISTRIBUCIÓN DE PREMIOS (por torneo)\n`
    if (t.prizeDistribution.length === 0) {
      reportContent += `    Nota: no hay distribución definida (ni por torneo ni global)\n`
    } else {
      if (!t.usedTournamentPercentages) {
        reportContent += `    (Usando distribución GLOBAL)\n`
      } else {
        reportContent += `    (Usando distribución del torneo)\n`
      }

      if (!t.percentageValid) {
        reportContent += `    ADVERTENCIA: la suma de porcentajes para este torneo es ${t.percentageSum.toFixed(2)}% (debe ser 100%). Los montos se calculan tal cual.\n`
      }

      t.prizeDistribution.forEach((p) => {
        reportContent += `    ${p.place}° Lugar (${p.percentage}%): $${p.amount.toFixed(2)}\n`
      })
    }
    reportContent += `\n`
  })
  reportContent += `\nTotal Prize Pool (suma de todos los torneos): $${totalPrizePool.toFixed(2)}\n`
  reportContent += `\n${"=".repeat(60)}\n\n`

  reportContent += `MÉTODOS DE PAGO\n`
  reportContent += `  Efectivo: ${paymentSummary.cash.count} • Recaudado: $${paymentSummary.cash.amount.toFixed(2)}\n`
  reportContent += `  Tarjeta: ${paymentSummary.card.count} • Recaudado: $${paymentSummary.card.amount.toFixed(2)}\n`
  reportContent += `  Otro / No especificado: ${paymentSummary.other.count} • Recaudado: $${paymentSummary.other.amount.toFixed(2)}\n\n`

  reportContent += `LISTA DE ASISTENTES\n\n`
  event.attendees.forEach((attendee, index) => {
    const tournaments = attendee.tournaments
      .map((tId) => event.tournaments.find((t) => t.id === tId)?.name)
      .filter(Boolean)
      .join(", ")

    reportContent += `${index + 1}. ${attendee.gamertag}${attendee.isBDPlayer ? " [BD PLAYER]" : ""}\n`
    reportContent += `   Torneos: ${tournaments}\n`
    reportContent += `   Hora de llegada: ${attendee.arrivalTime}\n`
    reportContent += `   Método de pago: ${attendee.paymentMethod ?? "Otro/No especificado"}\n\n`
  })

  if (bdPlayers.length > 0) {
    reportContent += `\n${"=".repeat(60)}\n\n`
    reportContent += `JUGADORES BD (No pagaron venue)\n`
    bdPlayers.forEach((player, index) => {
      reportContent += `${index + 1}. ${player.gamertag}\n`
    })
  }

  const blob = new Blob([reportContent], { type: "text/plain" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `reporte-${event.name.replace(/\s+/g, "-")}-${fileDate}.txt`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}