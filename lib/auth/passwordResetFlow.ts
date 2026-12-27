export interface PasswordResetRepository {
  findCustomerId(email: string): Promise<string | null>;
  consumeToken(
    userId: string,
    tokenHash: string,
    now: Date
  ): Promise<boolean>;
  updatePassword(userId: string, passwordHash: string): Promise<boolean>;
  deleteSessions(userId: string): Promise<void>;
}

export async function completeCustomerPasswordReset(
  input: {
    email: string;
    tokenHash: string;
    passwordHash: string;
    now: Date;
  },
  repository: PasswordResetRepository
): Promise<boolean> {
  const userId = await repository.findCustomerId(input.email);
  if (!userId) {
    return false;
  }

  if (!(await repository.consumeToken(userId, input.tokenHash, input.now))) {
    return false;
  }

  await repository.deleteSessions(userId);
  if (!(await repository.updatePassword(userId, input.passwordHash))) {
    return false;
  }

  return true;
}
