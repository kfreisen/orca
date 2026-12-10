import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useDeferredPending } from '../../mcp/use-deferred-pending'

const focusRing = 'focus-visible:ring-2 focus-visible:ring-ring'

export type PlanDecisionStage = 'switching' | 'sending'

export function NativeChatPlanReviewControls({
  disabled,
  stage,
  decide
}: {
  disabled: boolean
  stage: PlanDecisionStage | null
  decide: (decision: 'approve' | 'reject') => void
}) {
  const t = useTranslate()
  const delayed = useDeferredPending(stage !== null)
  const showStatus = delayed && stage !== null
  return (
    <div className="grid px-4">
      <div
        data-pending={showStatus}
        className="col-start-1 row-start-1 flex flex-wrap gap-2 data-[pending=true]:invisible"
      >
        <Button
          type="button"
          size="sm"
          className={focusRing}
          disabled={disabled}
          onClick={() => decide('approve')}
        >
          {t('components.native-chat.notices.approvePlan', 'Approve and implement')}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className={focusRing}
          disabled={disabled}
          onClick={() => decide('reject')}
        >
          {t('components.native-chat.notices.rejectPlan', 'Reject plan')}
        </Button>
      </div>
      <div
        role="status"
        className="pointer-events-none col-start-1 row-start-1 flex items-center gap-2 text-xs text-muted-foreground"
      >
        {showStatus && (
          <>
            <Loader2
              aria-hidden
              className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
            />
            {stage === 'switching'
              ? t('components.native-chat.notices.switchingPlanMode', 'Switching modes…')
              : t('components.native-chat.notices.sendingPlanDecision', 'Sending decision…')}
          </>
        )}
      </div>
    </div>
  )
}
