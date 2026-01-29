"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Event, PrizePercentage } from "@/lib/types"
import { saveEvent } from "@/lib/storage"
import { Plus, X } from "lucide-react"

interface SettingsModalProps {
  event: Event
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (event: Event) => void
}

export function SettingsModal({ event, open, onOpenChange, onSave }: SettingsModalProps) {
  const [prizePercentages, setPrizePercentages] = useState<PrizePercentage[]>([])
  const [tournaments, setTournaments] = useState<Event["tournaments"]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (event) {
      // clone global prizePercentages
      setPrizePercentages([...event.prizePercentages])
      // clone tournaments and preserve per-tournament prizePercentages (if any)
      setTournaments(
        event.tournaments.map((t) => ({
          ...t,
          prizePercentages: t.prizePercentages ? [...t.prizePercentages] : undefined,
        })),
      )
      setError(null)
    }
  }, [event])

  const sumPercentages = (arr?: PrizePercentage[]) => (arr ? arr.reduce((s, p) => s + (p.percentage || 0), 0) : 0)

  // Global distribution handlers
  const handleGlobalPercentageChange = (index: number, value: string) => {
    const updated = [...prizePercentages]
    updated[index].percentage = Number.parseFloat(value) || 0
    setPrizePercentages(updated)
  }

  const handleAddGlobalPercentage = () => {
    const newPlace = prizePercentages.length + 1
    setPrizePercentages([...prizePercentages, { place: newPlace, percentage: 0 }])
  }

  const handleRemoveGlobalPercentage = (index: number) => {
    if (prizePercentages.length > 1) {
      const updated = prizePercentages.filter((_, i) => i !== index).map((p, i) => ({ ...p, place: i + 1 }))
      setPrizePercentages(updated)
    }
  }

  // Tournament distribution handlers
  const handleInitTournamentDistributionFromGlobal = (tId: string) => {
    setTournaments((prev) =>
      prev.map((t) => (t.id === tId ? { ...t, prizePercentages: prizePercentages.map((p, i) => ({ place: i + 1, percentage: p.percentage })) } : t)),
    )
  }

  const handleClearTournamentDistribution = (tId: string) => {
    setTournaments((prev) => prev.map((t) => (t.id === tId ? { ...t, prizePercentages: undefined } : t)))
  }

  const handleTournamentPercentageChange = (tId: string, index: number, value: string) => {
    setTournaments((prev) =>
      prev.map((t) => {
        if (t.id !== tId || !t.prizePercentages) return t
        const updated = [...t.prizePercentages]
        updated[index].percentage = Number.parseFloat(value) || 0
        return { ...t, prizePercentages: updated }
      }),
    )
  }

  const handleAddTournamentPercentage = (tId: string) => {
    setTournaments((prev) =>
      prev.map((t) => {
        if (t.id !== tId) return t
        const current = t.prizePercentages ?? []
        const newPlace = current.length + 1
        return { ...t, prizePercentages: [...current, { place: newPlace, percentage: 0 }] }
      }),
    )
  }

  const handleRemoveTournamentPercentage = (tId: string, index: number) => {
    setTournaments((prev) =>
      prev.map((t) => {
        if (t.id !== tId || !t.prizePercentages) return t
        const updated = t.prizePercentages.filter((_, i) => i !== index).map((p, i) => ({ ...p, place: i + 1 }))
        return { ...t, prizePercentages: updated }
      }),
    )
  }

  const handleApplyGlobalToAll = () => {
    setTournaments((prev) => prev.map((t) => ({ ...t, prizePercentages: prizePercentages.map((p, i) => ({ place: i + 1, percentage: p.percentage })) })))
  }

  // Pure validation function (no side effects) - safe to call from render
  const isValidDistribution = () => {
    const globalSum = sumPercentages(prizePercentages)
    if (Math.round(globalSum * 100) / 100 !== 100) return false
    for (const t of tournaments) {
      if (t.prizePercentages) {
        const s = sumPercentages(t.prizePercentages)
        if (Math.round(s * 100) / 100 !== 100) return false
      }
    }
    return true
  }

  // Validation that sets error state (used on Save)
  const validateAndSetErrors = () => {
    const globalSum = sumPercentages(prizePercentages)
    if (Math.round(globalSum * 100) / 100 !== 100) {
      setError("La distribución global debe sumar 100%")
      return false
    }
    for (const t of tournaments) {
      if (t.prizePercentages) {
        const s = sumPercentages(t.prizePercentages)
        if (Math.round(s * 100) / 100 !== 100) {
          setError(`La distribución de "${t.name}" debe sumar 100%`)
          return false
        }
      }
    }
    setError(null)
    return true
  }

  const handleSave = () => {
    if (!validateAndSetErrors()) return

    // Persist prizePercentages per tournament and global (do not modify finalized here)
    const updatedEvent: Event = {
      ...event!,
      prizePercentages: prizePercentages.map((p, i) => ({ place: i + 1, percentage: p.percentage })),
      tournaments: tournaments.map((t) => {
        return {
          ...t,
          prizePercentages: t.prizePercentages ? t.prizePercentages.map((p, i) => ({ place: i + 1, percentage: p.percentage })) : undefined,
        }
      }),
    }
    saveEvent(updatedEvent)
    onSave(updatedEvent)
    onOpenChange(false)
  }

  const totalGlobalPercentage = sumPercentages(prizePercentages)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-white">Configuración de Premios</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="mb-4">
                <Label className="text-slate-200">Distribución de Premios Predeterminada</Label>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={handleApplyGlobalToAll} className="text-slate-300">
                Aplicar predeterminada a todos
              </Button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <div />
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={handleAddGlobalPercentage} className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700">
                  <Plus className="h-4 w-4 mr-1" />
                  Agregar Lugar
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              {prizePercentages.map((prize, index) => (
                <div key={index} className="flex gap-3 items-center">
                  <div className="flex-1 bg-slate-800 rounded-lg p-4 border border-slate-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="text-cyan-400 font-semibold text-lg">{prize.place}° Lugar</div>
                        <div className="flex items-center gap-2 flex-1">
                          <Input
                            type="number"
                            step="0.01"
                            value={prize.percentage}
                            onChange={(e) => handleGlobalPercentageChange(index, e.target.value)}
                            className="bg-slate-900 border-slate-700 text-white w-24"
                          />
                          <span className="text-slate-400">%</span>
                        </div>
                      </div>
                      {(prizePercentages.length ?? 0) > 1 && (
                        <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveGlobalPercentage(index)} className="text-slate-400 hover:text-red-400 hover:bg-slate-800">
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 p-4 bg-slate-800 rounded-lg border border-slate-700">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Total:</span>
                <span className={`text-xl font-bold ${Math.round(totalGlobalPercentage * 100) / 100 === 100 ? "text-green-400" : "text-red-400"}`}>
                  {totalGlobalPercentage.toFixed(2)}%
                </span>
              </div>
              {Math.round(totalGlobalPercentage * 100) / 100 !== 100 && <div className="text-sm text-red-400 mt-2">El total debe ser 100%</div>}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-slate-200">Torneos del Evento</Label>
            </div>

            <div className="space-y-3">
              {tournaments.map((tournament) => {
                const tSum = sumPercentages(tournament.prizePercentages)
                return (
                  <div key={tournament.id} className="bg-slate-800 rounded-lg p-4 border border-slate-700">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <div className="text-slate-200 font-medium">{tournament.name}</div>
                            <div className="text-sm text-slate-400">Inscripción: ${tournament.cost.toFixed(2)}</div>
                          </div>

                          <div className="flex items-center gap-2">
                            {!tournament.prizePercentages && (
                              <Button size="sm" variant="ghost" onClick={() => handleInitTournamentDistributionFromGlobal(tournament.id)} className="text-slate-300">
                                Modificar
                              </Button>
                            )}
                            {tournament.prizePercentages && (
                              <Button size="sm" variant="ghost" onClick={() => handleClearTournamentDistribution(tournament.id)} className="text-slate-300">
                                Usar predeterminada
                              </Button>
                            )}
                          </div>
                        </div>

                        {tournament.prizePercentages ? (
                          <div className="space-y-2">
                            {tournament.prizePercentages.map((p, i) => (
                              <div key={i} className="flex items-center gap-3">
                                <div className="flex-1 bg-slate-900 rounded p-2 flex items-center justify-between">
                                  <div className="text-cyan-300 font-medium">{p.place}° Lugar</div>
                                  <div className="flex items-center gap-2">
                                    <Input
                                      type="number"
                                      step="0.01"
                                      value={p.percentage}
                                      onChange={(e) => handleTournamentPercentageChange(tournament.id, i, e.target.value)}
                                      className="bg-slate-900 border-slate-700 text-white w-24"
                                    />
                                    <span className="text-slate-400">%</span>
                                  </div>
                                </div>
                                {(tournament.prizePercentages?.length ?? 0) > 1 && (
                                  <Button size="icon" variant="ghost" onClick={() => handleRemoveTournamentPercentage(tournament.id, i)} className="text-slate-400 hover:text-red-400">
                                    <X className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            ))}
                            <div className="mt-2">
                              <Button size="sm" variant="outline" onClick={() => handleAddTournamentPercentage(tournament.id)} className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700">
                                Agregar Lugar
                              </Button>
                            </div>
                            <div className="mt-2 text-sm">
                              <span className={`font-medium ${Math.round(tSum * 100) / 100 === 100 ? "text-green-400" : "text-red-400"}`}>{tSum.toFixed(2)}%</span>
                              <span className="text-slate-400 ml-2">suma actual</span>
                              {Math.round(tSum * 100) / 100 !== 100 && <div className="text-sm text-red-400 mt-1">La distribución del torneo debe sumar 100%</div>}
                            </div>
                          </div>
                        ) : (
                          <div className="text-sm text-slate-400">Usando distribución predeterminada</div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {error && <div className="text-sm text-red-400">{error}</div>}

          <Button onClick={handleSave} disabled={!isValidDistribution()} className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold py-6">
            Guardar Configuración
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}