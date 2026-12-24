import type { ApprovalAction, ApprovalStatus } from './adminApi';

const ALLOWED_ACTIONS: Record<ApprovalStatus, readonly ApprovalAction[]> = {
  pending: ['approve', 'reject'],
  rejected: ['approve'],
  approved: ['suspend'],
  suspended: ['reinstate'],
};

// These are presentation rules only; the API still authorizes each transition.
export const getAvailableActions = (status: ApprovalStatus): readonly ApprovalAction[] =>
  ALLOWED_ACTIONS[status] ?? [];

export const isAllowedTransition = (status: ApprovalStatus, action: ApprovalAction): boolean =>
  getAvailableActions(status).includes(action);
