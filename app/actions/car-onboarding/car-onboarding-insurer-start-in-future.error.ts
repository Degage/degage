import { AppError } from '@/actions/app.error';

export class CarOnboardingInsurerStartInFutureError extends AppError {
  constructor(message: string = 'Insurance contract start date cannot be in the future') {
    super('insurer_contract_start_in_future', message, 400);
  }
}
