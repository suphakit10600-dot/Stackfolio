/** Error whose message is safe to show to the admin. */
export class ServiceError extends Error {
  readonly field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = "ServiceError";
    this.field = field;
  }
}

/** Postgres unique_violation. */
export const PG_UNIQUE_VIOLATION = "23505";

/** Postgres foreign_key_violation. */
export const PG_FOREIGN_KEY_VIOLATION = "23503";
