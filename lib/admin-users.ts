import type { AdminRole } from "@prisma/client";

export interface UserMutationRuleInput {
  actorId: string;
  targetUser: { id: string; role: AdminRole; isActive: boolean };
  nextIsActive?: boolean;
  nextRole?: AdminRole;
  activeOwnerCount: number;
}

/**
 * Enforces server-side admin user management invariants:
 *  - Nobody can disable themselves.
 *  - The last active OWNER cannot be disabled or demoted to STAFF.
 */
export function validateAdminUserMutation(input: UserMutationRuleInput): string | null {
  const { actorId, targetUser, nextIsActive, nextRole, activeOwnerCount } = input;

  if (actorId === targetUser.id && nextIsActive === false) {
    return "You cannot disable your own account.";
  }

  const isTargetActiveOwner = targetUser.role === "OWNER" && targetUser.isActive;
  const wouldLoseOwner = nextIsActive === false || nextRole === "STAFF";

  if (isTargetActiveOwner && wouldLoseOwner && activeOwnerCount <= 1) {
    return "Cannot disable or demote the last active OWNER.";
  }

  return null;
}
