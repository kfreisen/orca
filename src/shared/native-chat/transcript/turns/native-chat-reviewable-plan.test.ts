import { describe, expect, it } from 'vitest'
import type { AgentJournalRenderItem } from '../../../agent-session/journal/agent-session-journal-types'
import { nativeChatReviewablePlan } from './native-chat-reviewable-plan'

const turn: AgentJournalRenderItem = {
  itemId: 'turn',
  sequence: 1,
  revision: 1,
  observedAt: 1,
  body: { kind: 'turn', turnId: 'turn', state: 'completed', outcome: 'success' }
}
const proposal: AgentJournalRenderItem = {
  ...turn,
  itemId: 'proposal',
  sequence: 2,
  turnScope: { kind: 'turn', turnItemId: 'turn' },
  body: { kind: 'status', presentation: 'plan-document', text: 'Change the README.' }
}

describe('reviewable Codex plan', () => {
  it('selects only the newest root proposal, even when a worker publishes a plan later', () => {
    const newer = { ...proposal, itemId: 'revised', sequence: 3 }
    const worker = { ...proposal, itemId: 'worker-plan', sequence: 4, agentId: 'worker' }
    expect(nativeChatReviewablePlan([turn, proposal, newer, worker], [])).toBe('revised')
  })

  it('retires the proposal as soon as a later user request or off-page turn supersedes it', () => {
    const input: AgentJournalRenderItem = {
      ...turn,
      itemId: 'next',
      sequence: 3,
      body: { kind: 'message', role: 'user', blocks: [{ type: 'text', text: 'Try again.' }] }
    }
    expect(nativeChatReviewablePlan([turn, proposal, input], [])).toBeNull()
    expect(
      nativeChatReviewablePlan([turn, proposal], [], {
        itemId: 'later',
        observedAt: 5,
        turn: { turnId: 'later', state: 'running' }
      })
    ).toBeNull()
  })

  it('does not offer a partial plan when its turn failed or was stopped', () => {
    for (const outcome of ['failure', 'cancellation'] as const) {
      const failed: AgentJournalRenderItem = {
        ...turn,
        body: { kind: 'turn', turnId: 'turn', state: 'completed', outcome }
      }
      expect(nativeChatReviewablePlan([failed, proposal], [])).toBeNull()
    }
  })
})
