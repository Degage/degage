import * as z from 'zod';

export const AnalyticsEvent = {
  USER_SIGNED_UP: 'user signed up',
  USER_LOGGED_IN: 'user logged in',
  SIMULATION: 'simulation',
  SUPPORT_CHAT_MESSAGE_SENT: 'support_chat_message_sent',
  CAR_SHARING_SEARCH: 'car_sharing_search',
  CAR_SHARING_BOOKING_OPENED: 'car_sharing_booking_opened',
  CAR_SHARING_RESERVATION: 'car_sharing_reservation',
  CAR_SHARING_CANCELLATION: 'car_sharing_cancellation',
  CAR_SHARING_RIDE_EDIT_CLICKED: 'car_sharing_ride_edit_clicked',
  CAR_SHARING_KILOMETERS_SAVED: 'car_sharing_kilometers_saved',
} as const;

export type AnalyticsEvent = (typeof AnalyticsEvent)[keyof typeof AnalyticsEvent];

export const analyticsEventValues = [
  AnalyticsEvent.USER_SIGNED_UP,
  AnalyticsEvent.USER_LOGGED_IN,
  AnalyticsEvent.SIMULATION,
  AnalyticsEvent.SUPPORT_CHAT_MESSAGE_SENT,
  AnalyticsEvent.CAR_SHARING_SEARCH,
  AnalyticsEvent.CAR_SHARING_BOOKING_OPENED,
  AnalyticsEvent.CAR_SHARING_RESERVATION,
  AnalyticsEvent.CAR_SHARING_CANCELLATION,
  AnalyticsEvent.CAR_SHARING_RIDE_EDIT_CLICKED,
  AnalyticsEvent.CAR_SHARING_KILOMETERS_SAVED,
] as const;

export const analyticsEventSchema = z.enum(analyticsEventValues);

export type AnalyticsSimulationStepEvent = `step_${number}`;

export type AnalyticsEventName = AnalyticsEvent | AnalyticsSimulationStepEvent;

export const analyticsSimulationStepEvent = (step: number): AnalyticsSimulationStepEvent => `step_${step}`;
