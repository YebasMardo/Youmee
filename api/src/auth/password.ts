import * as argon2 from 'argon2';

export const hashPassword = (password: string): Promise<string> =>
  argon2.hash(password, { type: argon2.argon2id });

export const verifyPassword = (
  hash: string,
  password: string,
): Promise<boolean> => argon2.verify(hash, password);

/** Dummy hash: same compute cost when the account does not exist (anti-enumeration). */
export const DUMMY_HASH = hashPassword('dummy-password-for-timing');
