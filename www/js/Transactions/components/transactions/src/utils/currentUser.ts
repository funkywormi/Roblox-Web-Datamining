import { userIdToNumber } from '@rbx/www-common/user';
import { getCurrentUser } from '@rbx/www-common/user/client';

export type AuthenticatedUser = {
  isAuthenticated: boolean;
  id: number | undefined;
  name: string | undefined;
  displayName: string | undefined;
  isUnder13: boolean;
};

export const readAuthenticatedUser = (): AuthenticatedUser => {
  const user = getCurrentUser();
  return {
    isAuthenticated: user !== undefined,
    id: userIdToNumber(user?.id),
    name: user?.userName,
    displayName: user?.displayName,
    isUnder13: user?.isUnder13 ?? false
  };
};

export const authenticatedUser = readAuthenticatedUser();
