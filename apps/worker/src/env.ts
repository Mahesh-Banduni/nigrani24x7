export interface WorkerBindings {
  DATABASE_URL: string;
  ENCRYPTION_KEY: string;
  SESSION_SECRET: string;
  SMTP_HOST: string;
  SMTP_PORT: string;
  SMTP_SECURE?: string;
  SMTP_USER: string;
  SMTP_PASS: string;
  EMAIL_FROM: string;
  APP_BASE_URL: string;
}

export interface WorkerVariables {
  userId?: string;
  organizationId?: string;
  orgRole?: string;
}

export type AppEnv = {
  Bindings: WorkerBindings;
  Variables: WorkerVariables;
};
