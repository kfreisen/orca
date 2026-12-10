import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { NativeChatStructuredComposerTransport } from '../../composer/submit/native-chat-structured-composer-transport'
import { completeNativeChatStructuredUserAction } from '../../composer/submit/native-chat-structured-user-action'
import { useNativeChatTranscriptInteractive } from '../../conversation/projection/NativeChatContextClearFade'

type Decision = 'approve' | 'reject'
type PlanReview = { id: string; busy: boolean; decide: (decision: Decision) => void }
export const NativeChatPlanReviewContext = createContext<PlanReview | null>(null)

export function useNativeChatPlanReview(
  id: string | null,
  transport: NativeChatStructuredComposerTransport,
  setMode: (id: string, value: string, requireAccepted: boolean) => Promise<boolean>,
  focusComposer: () => void
): PlanReview | null {
  const t = useTranslate()
  const [busy, setBusy] = useState<string | null>(null)
  const lock = useRef<symbol | null>(null)
  const live = useRef({ id, transport })
  useLayoutEffect(() => {
    live.current = { id, transport }
  })
  useLayoutEffect(() => {
    lock.current = null
    setBusy(null)
  }, [id, transport.sessionId])

  const mode = transport.optionSnapshot.find((entry) => entry.id === 'interactionMode')
  if (!id || !mode || mode.kind.type !== 'select') {
    return null
  }
  const currentMode = mode.kind.currentValue
  const decide = async (decision: Decision) => {
    if (lock.current || live.current.id !== id || !mode.settable) {
      return
    }
    const token = Symbol()
    lock.current = token
    setBusy(id)
    const isCurrent = transport.capturePresentation()
    const current = () => lock.current === token && isCurrent() && live.current.id === id
    const release = () => {
      if (lock.current === token) {
        lock.current = null
        setBusy(null)
      }
    }
    const failed = () => {
      if (current()) {
        transport.onError(
          t(
            'components.native-chat.notices.planDecisionFailed',
            'The plan decision was not sent. Try again.'
          )
        )
      }
      release()
    }
    const next = decision === 'approve' ? 'default' : 'plan'
    try {
      if (currentMode !== next && !(await setMode('interactionMode', next, true))) {
        failed()
        return
      }
      if (!current()) {
        release()
        return
      }
      const sender = live.current.transport
      const reveal = sender.captureAdmittedReveal?.()
      const text =
        decision === 'approve'
          ? t(
              'components.native-chat.notices.planApprovalMessage',
              'Approved. Implement the proposed plan.'
            )
          : t(
              'components.native-chat.notices.planRejectionMessage',
              'I reject this plan. Do not implement it. Wait for my feedback.'
            )
      if (
        !(await sender.send(text, [], {
          callerKeepsText: true,
          planDecisionMode: next,
          onSettled(outcome) {
            if (outcome === 'returned' || outcome === 'dropped') {
              failed()
            }
          }
        }))
      ) {
        failed()
        return
      }
      if (isCurrent()) {
        completeNativeChatStructuredUserAction('codex', sender, reveal)
        focusComposer()
      }
    } catch {
      failed()
    }
  }
  return { id, busy: busy === id || !mode.settable, decide: (decision) => void decide(decision) }
}

export function NativeChatPlanReviewButtons({ messageId }: { messageId?: string }) {
  const review = useContext(NativeChatPlanReviewContext)
  const interactive = useNativeChatTranscriptInteractive()
  const t = useTranslate()
  if (!review || review.id !== messageId || !interactive) {
    return null
  }
  return (
    <div className="flex flex-wrap gap-2 px-4">
      <Button
        type="button"
        size="sm"
        disabled={review.busy}
        onClick={() => review.decide('approve')}
      >
        {t('components.native-chat.notices.approvePlan', 'Approve and implement')}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={review.busy}
        onClick={() => review.decide('reject')}
      >
        {t('components.native-chat.notices.rejectPlan', 'Reject plan')}
      </Button>
    </div>
  )
}
