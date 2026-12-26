import { z } from 'zod';
import { captchaTokenSchema, emailSchema, nameSchema, passwordSchema } from './common';
import { MSG } from './messages';

const matchPasswords = <
  T extends { password?: string; newPassword?: string; confirmPassword: string },
>(
  value: T,
): boolean => (value.newPassword ?? value.password) === value.confirmPassword;

const tokenSchema = z
  .string({ error: MSG.tokenInvalid })
  .trim()
  .min(20, { error: MSG.tokenInvalid })
  .max(256, { error: MSG.tokenInvalid });

export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string({ error: MSG.required }),
    acceptTerms: z.boolean().refine((value) => value, { error: MSG.termsRequired }),
    captchaToken: captchaTokenSchema,
  })
  .refine(matchPasswords, { error: MSG.passwordsMismatch, path: ['confirmPassword'] });
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ error: MSG.required }).min(1, { error: MSG.required }),
  remember: z.boolean().default(false),
  captchaToken: captchaTokenSchema,
});
export type LoginInput = z.input<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: emailSchema,
  captchaToken: captchaTokenSchema,
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    token: tokenSchema,
    password: passwordSchema,
    confirmPassword: z.string({ error: MSG.required }),
  })
  .refine(matchPasswords, { error: MSG.passwordsMismatch, path: ['confirmPassword'] });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const verifyEmailSchema = z.object({ token: tokenSchema });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string({ error: MSG.required }).min(1, { error: MSG.required }),
    newPassword: passwordSchema,
    confirmPassword: z.string({ error: MSG.required }),
  })
  .refine(matchPasswords, { error: MSG.passwordsMismatch, path: ['confirmPassword'] })
  .refine((value) => value.newPassword !== value.currentPassword, {
    error: MSG.passwordReused,
    path: ['newPassword'],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** Google-only accounts adding a password. */
export const setPasswordSchema = z
  .object({ newPassword: passwordSchema, confirmPassword: z.string({ error: MSG.required }) })
  .refine(matchPasswords, { error: MSG.passwordsMismatch, path: ['confirmPassword'] });
export type SetPasswordInput = z.infer<typeof setPasswordSchema>;

export const changeEmailSchema = z.object({
  newEmail: emailSchema,
  /** Required for accounts that have a password; Google-only accounts re-authenticate via Google. */
  password: z.string().min(1).optional(),
});
export type ChangeEmailInput = z.infer<typeof changeEmailSchema>;

/** 6-digit TOTP or a recovery code (`XXXXX-XXXXX`). */
export const twoFactorCodeSchema = z
  .string({ error: MSG.codeInvalid })
  .trim()
  .regex(/^(\d{6}|[A-Za-z0-9]{5}-?[A-Za-z0-9]{5})$/, { error: MSG.codeInvalid });

export const twoFactorVerifySchema = z.object({
  challenge: z.string().min(20).max(1024),
  code: twoFactorCodeSchema,
});

export const twoFactorEnableSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, { error: MSG.codeInvalid }),
});

/** Turning 2FA off re-checks the password (when the account has one) **and** a current code. */
export const twoFactorDisableSchema = z.object({
  password: z.string().min(1).optional(),
  code: twoFactorCodeSchema,
});

/** What the enrolment step shows: the secret for manual entry and the `otpauth://` URI for the QR code. */
export const twoFactorSetupSchema = z.object({ secret: z.string(), otpauthUrl: z.string() });
export const twoFactorRecoveryCodesSchema = z.object({ recoveryCodes: z.array(z.string()) });
export const twoFactorStatusSchema = z.object({
  enabled: z.boolean(),
  /** The role requires 2FA (it cannot be switched off). */
  required: z.boolean(),
  recoveryCodesRemaining: z.number().int(),
});

/** Account deletion: re-authenticate with the password **or** the e-mailed OTP, then type DELETE. */
export const deleteAccountSchema = z
  .object({
    password: z.string().min(1).optional(),
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, { error: MSG.otpInvalid })
      .optional(),
    confirm: z.literal('DELETE', { error: MSG.confirmDelete }),
  })
  .refine((value) => value.password !== undefined || value.otp !== undefined, {
    error: MSG.credentialRequired,
    path: ['password'],
  });
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

/** Query of `GET /auth/google/start`. */
export const oauthStartQuerySchema = z.object({ next: z.string().max(2048).optional() });
