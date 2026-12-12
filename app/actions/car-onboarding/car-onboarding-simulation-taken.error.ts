import { AppError } from '@/actions/app.error';

export class CarOnboardingSimulationTakenError extends AppError {
  constructor(message: string = 'This simulation already has a car onboarding') {
    super('conflict', message, 409);
  }
}
