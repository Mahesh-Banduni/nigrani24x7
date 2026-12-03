export interface WorkerBindings {
  DATABASE_URL: string;
  ENCRYPTION_KEY: string;
  SESSION_SECRET: string;
  RESEND_API_KEY: string;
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
