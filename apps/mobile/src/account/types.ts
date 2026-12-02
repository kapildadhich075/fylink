import type { AccountModel } from '@fylink/domain'

export interface AccountPhaseProps {
  model: AccountModel
  errorText: string | null
  onDismiss: () => void
}
