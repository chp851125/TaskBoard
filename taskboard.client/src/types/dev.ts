export interface SeedCheck {
  name: string;
  passed: boolean;
  detail: string;
}

export interface SeedVerifyReport {
  passed: boolean;
  checks: SeedCheck[];
}
