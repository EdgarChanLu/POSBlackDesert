"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Plus, X } from "lucide-react"
import { saveEvent } from "@/lib/storage"
import type { Event } from "@/lib/types"
import { Switch } from "@/components/ui/switch"

interface NewEventModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onEventCreated: (eventId: string) => void
}

export function NewEventModal({ open, onOpenChange, onEventCreated }: NewEventModalProps) {
  const [name, setName] = useState("")
  const [date, setDate] = useState("")
  const [location, setLocation] = useState("")
  const [description, setDescription] = useState("")
  const [venueCost, setVenueCost] = useState("")
  const [tournaments, setTournaments] = useState<Array<{ name: string; cost: string }>>([])
  const [hasLimit, setHasLimit] = useState(false)
  const [participantLimit, setParticipantLimit] = useState("")

  const handleAddTournament = () => {
    setTournaments([...tournaments, { name: "", cost: "" }])
  }

  const handleRemoveTournament = (index: number) => {
    setTournaments(tournaments.filter((_, i) => i !== index))
  }

  const handleTournamentChange = (index: number, field: "name" | "cost", value: string) => {
    const updated = [...tournaments]
    updated[index][field] = value
    setTournaments(updated)
  }

  const handleCreate = () => {
    const event: Event = {
      id: Date.now().toString(),
      name,
      date,
      location,
      description,
      venueCost: Number.parseFloat(venueCost) || 0,
      tournaments: tournaments.map((t, i) => ({
        id: `${Date.now()}-${i}`,
        name: t.name,
        cost: Number.parseFloat(t.cost) || 0,
      })),
      attendees: [],
      prizePercentages: [
        { place: 1, percentage: 50 },
        { place: 2, percentage: 30 },
        { place: 3, percentage: 20 },
      ],
      participantLimit: hasLimit ? Number.parseInt(participantLimit) : undefined,
      // IMPORTANT: new events default to "open" so you can register immediately
      status: "open",
    }

    saveEvent(event)
    onEventCreated(event.id)

    // Reset form
    setName("")
    setDate("")
    setLocation("")
    setDescription("")
    setVenueCost("")
    setTournaments([])
    setHasLimit(false)
    setParticipantLimit("")
  }

  const isValid = name && date && location && venueCost

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-white">Nuevo Evento</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-slate-200">
              Nombre del Evento
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Torneo Black Desert 2025"
              className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date" className="text-slate-200">
                Fecha
              </Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location" className="text-slate-200">
                Ubicación
              </Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Local Gaming Center"
                className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-slate-200">
              Descripción
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descripción del evento..."
              className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 min-h-24"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="venueCost" className="text-slate-200">
              Costo del Venue
            </Label>
            <Input
              id="venueCost"
              type="number"
              step="0.01"
              value={venueCost}
              onChange={(e) => setVenueCost(e.target.value)}
              placeholder="0.00"
              className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-slate-200">Torneos</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddTournament}
                className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
              >
                <Plus className="h-4 w-4 mr-1" />
                Agregar Torneo
              </Button>
            </div>

            {tournaments.map((tournament, index) => (
              <div key={index} className="flex gap-2 items-end">
                <div className="flex-1 space-y-2">
                  <Label className="text-slate-300 text-sm">Nombre</Label>
                  <Input
                    value={tournament.name}
                    onChange={(e) => handleTournamentChange(index, "name", e.target.value)}
                    placeholder="Singles, Doubles, etc."
                    className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                  />
                </div>
                <div className="w-32 space-y-2">
                  <Label className="text-slate-300 text-sm">Costo</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={tournament.cost}
                    onChange={(e) => handleTournamentChange(index, "cost", e.target.value)}
                    placeholder="0.00"
                    className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveTournament(index)}
                  className="text-slate-400 hover:text-red-400 hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="hasLimit" className="text-slate-200">
                Límite de Participantes
              </Label>
              <Switch id="hasLimit" checked={hasLimit} onCheckedChange={setHasLimit} />
            </div>

            {hasLimit && (
              <Input
                type="number"
                value={participantLimit}
                onChange={(e) => setParticipantLimit(e.target.value)}
                placeholder="Número máximo de participantes"
                className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
              />
            )}
          </div>

          <Button
            onClick={handleCreate}
            disabled={!isValid}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold py-6"
          >
            Crear Evento
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}