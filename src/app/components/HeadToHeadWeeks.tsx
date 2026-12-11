'use client'

import { useState } from 'react'
import type { FinalTwoModule } from '@/lib/finalTwo'
import TeamChip from './TeamChip'

function formatKickoff(iso: string | null): string {
  if (!iso) return 'Time TBD'
  return new Date(iso).toLocaleString('en-US', {
    timeZone: 'America/Chicago',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function HeadToHeadWeeks({
  weeks,
  locked,
  nameA,
  nameB,
}: {
  weeks: FinalTwoModule['weeks']
  locked: FinalTwoModule['locked']
  nameA: string
  nameB: string
}) {
  const [selected, setSelected] = useState(weeks[0]?.week)
  const week = weeks.find((w) => w.week === selected) ?? weeks[0]

  const move = (delta: number) => {
    const i = weeks.findIndex((w) => w.week === week.week) + delta
    if (i >= 0 && i < weeks.length) setSelected(weeks[i].week)
  }

  return (
    <>
      <div
        className="flex gap-1.5 overflow-x-auto pb-0.5"
        role="group"
        aria-label="Choose a week"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1)
          if (e.key === 'ArrowLeft') move(-1)
        }}
      >
        {weeks.map((w) => {
          const active = w.week === week.week
          const n = w.games.length
          return (
            <button
              key={w.week}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(w.week)}
              className="text-left rounded-[10px] border px-3 py-2.5 min-h-16"
              style={{
                flex: '1 0 118px',
                background: active ? 'var(--dark)' : 'var(--surface)',
                borderColor: active ? 'var(--dark)' : 'var(--border)',
                color: active ? '#fff' : 'var(--ink)',
              }}
            >
              <span className="block text-[12.5px] font-bold opacity-70">{w.isCurrent ? 'This week' : `Week ${w.week}`}</span>
              <span className="block font-display text-3xl leading-tight tnum">{n}</span>
              <span className="block text-[11px] opacity-75">
                {n === 1 ? 'chance' : 'chances'} for a head-to-head matchup
              </span>
            </button>
          )
        })}
      </div>

      <div className="card mt-2.5 overflow-hidden">
        {week.isCurrent && locked && (
          <div className="px-4 py-3 border-b text-sm" style={{ borderColor: 'var(--border)', background: locked.sameGame ? 'var(--red-tint)' : undefined }}>
            <span className="font-bold">{nameA}</span> locked <TeamChip team={locked.a} size={16} />
            <span className="mx-2" style={{ color: 'var(--muted)' }}>/</span>
            <span className="font-bold" style={{ color: 'var(--red)' }}>{nameB}</span> locked <TeamChip team={locked.b} size={16} />
            <p className="mt-1.5 text-xs font-bold" style={{ color: locked.sameGame ? 'var(--red)' : 'var(--muted)' }}>
              {locked.sameGame ? 'Opposite sides of the same game. One of them goes out.' : 'Different games this week.'}
            </p>
          </div>
        )}

        {week.games.length === 0 ? (
          <p className="px-4 py-4 text-sm" style={{ color: 'var(--muted)' }}>No head-to-head games left this week.</p>
        ) : (
          week.games.map((g) => (
            <div
              key={`${g.away}@${g.home}`}
              className="grid gap-3 items-center px-4 py-3 border-t first:border-t-0"
              style={{ borderColor: 'var(--border)', gridTemplateColumns: 'minmax(0,1fr) auto' }}
            >
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <TeamChip team={g.away} size={18} />
                  <span className="text-xs font-bold" style={{ color: 'var(--muted)' }}>@</span>
                  <TeamChip team={g.home} size={18} />
                </div>
                <p className="mt-1 text-[12.5px]" style={{ color: 'var(--ink-2)' }}>
                  {g.splits.length > 1 ? (
                    'Both could take either side'
                  ) : (
                    <>
                      <b style={{ color: 'var(--dark)' }}>{nameA}</b> on {g.splits[0].a},{' '}
                      <b style={{ color: 'var(--red)' }}>{nameB}</b> on {g.splits[0].b}
                    </>
                  )}
                </p>
              </div>
              <span className="text-[11px] text-right" style={{ color: 'var(--muted)' }}>{formatKickoff(g.kickoff)}</span>
            </div>
          ))
        )}
      </div>
    </>
  )
}
