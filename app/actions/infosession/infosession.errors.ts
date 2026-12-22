import { AppError } from '@/actions/app.error';

export class InfosessionForbiddenError extends AppError {
  constructor(message = 'You cannot manage this infosession') {
    super('infosession_forbidden', message, 403);
  }
}

export class InfosessionsDisabledError extends AppError {
  constructor() {
    super('infosessions_disabled', 'Infosessions are not available yet', 404);
  }
}

export class InfosessionNotEnrollableError extends AppError {
  constructor(message = 'This infosession is not open for enrollment') {
    super('infosession_not_enrollable', message, 409);
  }
}

export class InfosessionFullError extends AppError {
  constructor() {
    super('infosession_full', 'This infosession is full', 409);
  }
}

export class InfosessionAlreadyEnrolledError extends AppError {
  constructor() {
    super('infosession_already_enrolled', 'This person is already enrolled', 409);
  }
}

export class InfosessionNotEnrolledError extends AppError {
  constructor() {
    super('infosession_not_enrolled', 'You are not enrolled in this infosession', 409);
  }
}

export class InfosessionInvalidStateError extends AppError {
  constructor(message = 'The infosession does not allow this action now') {
    super('infosession_invalid_state', message, 409);
  }
}

export class InfosessionOnlineOverlapError extends AppError {
  constructor() {
    super('infosession_online_overlap', 'Another online infosession already runs at this time', 409);
  }
}

export class InfosessionHasEnrollmentsError extends AppError {
  constructor() {
    super('infosession_has_enrollments', 'Cancel this infosession instead: it has enrollments', 409);
  }
}

export class InfosessionCapacityError extends AppError {
  constructor() {
    super('infosession_capacity_below_enrolled', 'The maximum cannot be lower than the number of enrolled people', 409);
  }
}

export class InfosessionTypeNotAllowedError extends AppError {
  constructor() {
    super('infosession_type_not_allowed', 'You cannot create infosessions of this type', 403);
  }
}

export class InfosessionAttendanceIncompleteError extends AppError {
  constructor() {
    super('infosession_attendance_incomplete', 'Mark everyone present or absent before closing the session', 409);
  }
}

export class InfosessionTypeLockedError extends AppError {
  constructor() {
    super('infosession_type_locked', 'The type cannot change once people have booked this infosession', 409);
  }
}
