// Final-two modules for the dashboard: what each finalist has left, and the
// games where they could land on opposite sides. Rendered only while exactly
// two players are alive. Data comes from lib/finalTwo.ts, which only ever sees
// locked picks.

import type { FinalTwoModule } from '@/lib/finalTwo'
import TeamChip from './TeamChip'
import HeadToHeadWeeks from './HeadToHeadWeeks'

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name

function TeamBox({ title, teams }: { title: string; teams: string[] }) {
  return (
    <div className="card p-4 sm:p-5">
      <p className="font-display text-3xl leading-none" style={{ color: 'var(--dark)' }}>{title.toUpperCase()}</p>
      <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
        {teams.length} {teams.length === 1 ? 'team' : 'teams'}
      </p>
      <div
        className="mt-4 pt-3.5 border-t grid gap-x-2 gap-y-2.5"
        style={{ borderColor: 'var(--border)', gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))' }}
      >
        {teams.map((t) => (
          <TeamChip key={t} team={t} size={18} />
        ))}
      </div>
    </div>
  )
}

export function WhatsLeft({ data }: { data: FinalTwoModule }) {
  const [a, b] = data.players
  return (
    <section className="pt-12">
      <hr className="story-rule" />
      <h2 className="font-display text-4xl sm:text-5xl leading-none mt-6 mb-4" style={{ color: 'var(--dark)' }}>
        WHAT&apos;S LEFT
      </h2>
      <div className="grid gap-3 grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1fr)]">
        <TeamBox title={`Only ${firstName(a.full_name)}`} teams={data.onlyA} />
        <TeamBox title="Both" teams={data.shared} />
        <TeamBox title={`Only ${firstName(b.full_name)}`} teams={data.onlyB} />
      </div>
    </section>
  )
}

export function HeadToHead({ data }: { data: FinalTwoModule }) {
  if (data.weeks.length === 0) return null
  const [a, b] = data.players
  return (
    <section className="pt-10">
      <h2 className="font-display text-4xl sm:text-5xl leading-none mb-4" style={{ color: 'var(--dark)' }}>
        HEAD-TO-HEAD GAMES LEFT
      </h2>
      <HeadToHeadWeeks
        weeks={data.weeks}
        locked={data.locked}
        nameA={firstName(a.full_name)}
        nameB={firstName(b.full_name)}
      />
      <p className="method">Counts only teams each player can still pick. Games drop off once they lock.</p>
    </section>
  )
}
