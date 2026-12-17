"use client"

import { useState, useEffect } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { ChessErrorBoundary } from "@/components/ChessErrorBoundary"
import type { PositionData } from "@/lib/types"
import { computePreview, fenKey } from "@/lib/chess-utils"

const Chessboard = dynamic(
  () => import("react-chessboard").then((m) => m.Chessboard),
  { ssr: false }
)

export default function CreatePage() {
  const router = useRouter()
  const [fen, setFen] = useState("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")
  const [description, setDescription] = useState("")
  const [label, setLabel] = useState("")
  const [boardOrientation, setBoardOrientation] = useState<"white" | "black">("white")
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  // Map of each saved position's board (after any legacy setup moves) → position
  const [fenMap, setFenMap] = useState<Map<string, PositionData>>(new Map())

  const preview = computePreview(fen, "", "")

  useEffect(() => {
    fetch("/api/positions")
      .then((r) => r.json())
      .then((data: PositionData[]) => {
        const map = new Map<string, PositionData>()
        for (const p of data) {
          const result = computePreview(p.fen, p.move1, p.move2)
          if (result.valid) map.set(fenKey(result.fen), p)
        }
        setFenMap(map)
      })
      .catch(() => {})
  }, [])

  const fenDuplicate = preview.valid ? fenMap.get(fenKey(preview.fen)) ?? null : null

  // Auto-detect orientation from FEN's active-color field whenever FEN changes
  useEffect(() => {
    const activeColor = fen.trim().split(" ")[1]
    if (activeColor === "w") setBoardOrientation("white")
    else if (activeColor === "b") setBoardOrientation("black")
  }, [fen])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitError(null)

    if (!preview.valid) {
      setSubmitError("Invalid FEN — check the position")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/positions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fen: fen.trim(), description, label: label.trim(), boardOrientation }),
      })
      if (!res.ok) {
        const data = await res.json()
        setSubmitError(data.error ?? "Failed to save")
        return
      }
      router.push("/positions")
    } catch {
      setSubmitError("Network error")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col lg:flex-row gap-8 px-4 py-8 max-w-5xl mx-auto w-full">
      <div className="w-full max-w-[400px] mx-auto lg:mx-0 shrink-0">
        {preview.valid ? (
          <ChessErrorBoundary>
            <Chessboard
              options={{
                position: preview.fen,
                boardOrientation: boardOrientation,
                allowDragging: false,
                showAnimations: false,
                boardStyle: { borderRadius: "4px", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" },
              }}
            />
          </ChessErrorBoundary>
        ) : (
          <div className="w-full aspect-square bg-zinc-50 dark:bg-zinc-800 border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-md flex flex-col items-center justify-center gap-2 text-center p-6">
            <p className="text-zinc-500 dark:text-zinc-400 font-medium">Invalid FEN</p>
            <p className="text-zinc-400 dark:text-zinc-500 text-sm">Fix the FEN to see a preview.</p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-5">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Add a Position</h1>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Label (optional)</span>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Sicilian Dragon"
            className="border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
          />
        </label>

        <div className="flex flex-col gap-1">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">FEN</span>
            <input
              type="text"
              value={fen}
              onChange={(e) => setFen(e.target.value)}
              required
              className="border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
            />
          </label>
          {fenDuplicate && (
            <p className="text-amber-600 text-xs flex items-center gap-1">
              ⚠ This position already exists
              {fenDuplicate.label && (
                <span className="text-zinc-500">— <span className="font-medium text-zinc-700 dark:text-zinc-300">{fenDuplicate.label}</span></span>
              )}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Board orientation</span>
          <div className="flex gap-3">
            {(["white", "black"] as const).map((opt) => (
              <label key={opt} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="boardOrientation"
                  value={opt}
                  checked={boardOrientation === opt}
                  onChange={() => setBoardOrientation(opt)}
                  className="accent-zinc-900"
                />
                <span className="text-sm text-zinc-700 dark:text-zinc-300 capitalize">{opt}</span>
              </label>
            ))}
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Auto-detected from FEN — you can override here.
          </p>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Plans, key ideas, typical mistakes…"
            rows={8}
            className="border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600 resize-y"
          />
        </label>

        {submitError && <p className="text-sm text-red-500">{submitError}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 bg-zinc-900 dark:bg-zinc-700 text-white rounded-md text-sm font-medium hover:bg-zinc-700 dark:hover:bg-zinc-600 disabled:opacity-50 transition-colors self-start"
        >
          {submitting ? "Saving…" : "Save position"}
        </button>
      </form>
    </div>
  )
}
