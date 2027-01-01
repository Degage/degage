import type { CallToolResult, McpServer, StandardSchemaWithJSON } from '@modelcontextprotocol/server';
import { tz } from '@date-fns/tz';
import { format } from 'date-fns';
import { nanoid } from 'nanoid';
import { z } from 'zod';

import { readOwnedCars } from '@/actions/car/owned-cars';
import {
  cancelReservation,
  decideReservation,
  incomingReservations,
  requestReservation,
  upcomingReservations,
} from '@/actions/car/reservations';
import { searchAvailableCars } from '@/actions/car/search';
import { DEGAPP_CONNECT_PATH } from '@/app/degapp-connect/paths';
import { AnalyticsEvent } from '@/domain/analytics-event.model';
import { carSearchPeriodSchema } from '@/domain/car-search.model';
import { PlayConnectorActionError } from '@/domain/play-connector.errors';
import { PLAY_TIME_ZONE } from '@/domain/play-connector.model';
import {
  type UpcomingRide,
  reservationCancellationSchema,
  reservationDecisionSchema,
  reservationDeclineReasons,
  reservationRequestSchema,
} from '@/domain/ride.model';
import { captureEvent } from '@/integrations/posthog';
import { logger } from '@/lib/logger';
import { type McpAuthContext, mcpToolGateErrorMessage } from '@/mcp/auth-context';
import { type McpToolDenial, registerMcpTool } from '@/mcp/tools/register-tool';
import { betterAuthBaseUrl } from '@/mcp/config';
import { carSharingCardsUri, registerCarSharingCards } from '@/mcp/ui/car-sharing-cards';
import { parsePlayLocalDateTime } from '@/play-connector/play-local-time';

const toolNames = {
  search: 'search_available_cars',
  list: 'list_car_sharing',
  request: 'request_car_reservation',
  cancel: 'cancel_car_reservation',
  review: 'review_reservation_request',
};
const carSharingToolNames = new Set<string>(Object.values(toolNames));
export const isCarSharingTool = (name: unknown): boolean => typeof name === 'string' && carSharingToolNames.has(name);

const zone = tz(PLAY_TIME_ZONE);
const localTime = (date: Date) => format(date, "yyyy-MM-dd'T'HH:mm", { in: zone });
const carSharingListSchema = z.strictObject({
  view: z.enum(['upcoming', 'owned', 'incoming']),
  page: z.number().int().positive().default(1),
});
const ownerDecisionInputSchema = z.strictObject({
  reservationPcId: reservationCancellationSchema.shape.reservationPcId,
  decision: z.enum(['accepted', 'declined']),
  reason: z.enum(reservationDeclineReasons).optional(),
  remarks: z.string().trim().default(''),
});

const result = (data: Record<string, unknown>, isError = false): CallToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(data) }],
  structuredContent: data,
  ...(isError && { isError }),
});

const toolError = (code: string, message: string, extra?: Record<string, unknown>) => result({ code, message, ...extra }, true);

const denied = (reason: McpToolDenial): CallToolResult =>
  reason === 'unauthorized' ? toolError(reason, 'Sign in to Dégage to continue.') : toolError(reason, mcpToolGateErrorMessage(reason));

function mutationResult(
  status: Awaited<ReturnType<typeof requestReservation | typeof cancelReservation | typeof decideReservation>>,
): CallToolResult {
  if (typeof status === 'object') {
    if ('alreadyApplied' in status) return result({ ...status, messageSent: false });
    return result({ status: status.existingStatus, alreadyExists: true });
  }
  switch (status) {
    case 'unverified':
      return toolError('unverified', 'Degapp may have applied the change. Check the reservation in Dégage before trying again.');
    case 'unavailable':
      return toolError('unavailable', 'The car or reservation is no longer available for this action.');
    case 'rejected':
      return toolError('rejected', 'Degapp rejected the change. Check the reservation before trying again.');
    default:
      return result({ status });
  }
}

function rideSummary(ride: Pick<UpcomingRide, 'reservationPcId' | 'carName' | 'carPcId' | 'startsAt' | 'endsAt'> & { status: string }) {
  const { reservationPcId, carName, carPcId, startsAt, endsAt, status } = ride;
  return { reservationPcId, carName, carPcId, from: localTime(startsAt), until: localTime(endsAt), status };
}

export function registerCarSharingTools(server: McpServer, getContext: () => McpAuthContext | null, scopes: { read?: string; write?: string }) {
  const canWrite = Boolean(scopes.write);
  if (scopes.read) registerCarSharingCards(server);

  function register<Input>(
    name: string,
    title: string,
    description: string,
    inputSchema: StandardSchemaWithJSON<unknown, Input>,
    options: { readOnly: boolean; destructive?: boolean },
    run: (userId: string, input: Input, signal: AbortSignal) => Promise<CallToolResult>,
  ) {
    const requiredScope = options.readOnly ? scopes.read : scopes.write;
    if (!requiredScope) return;

    registerMcpTool(
      server,
      name,
      {
        title,
        description: options.readOnly
          ? description +
            ' Show the returned cards in the conversation. If inline cards are unavailable, format each result as a separate concise block.'
          : description,
        inputSchema,
        annotations: {
          readOnlyHint: options.readOnly,
          destructiveHint: options.destructive ?? false,
          openWorldHint: true,
        },
        _meta: {
          securitySchemes: [{ type: 'oauth2', scopes: [requiredScope] }],
          ...(options.readOnly && { ui: { resourceUri: carSharingCardsUri } }),
        },
      },
      { getContext, scope: requiredScope, denied },
      async (input, ctx, extra) => {
        try {
          return await run(ctx.userId, input, extra.mcpReq.signal);
        } catch (error) {
          if (error instanceof PlayConnectorActionError) {
            return toolError(error.code, 'Open Dégage to connect or repair your Degapp account, then retry.', {
              connectUrl: `${betterAuthBaseUrl()}${DEGAPP_CONNECT_PATH}`,
            });
          }
          logger.exception(error, { operation: 'mcp.carSharing', tool: name });
          return toolError('degapp_unavailable', 'Degapp is temporarily unavailable. For changes, refresh the reservation before retrying.');
        }
      },
    );
  }

  register(
    toolNames.search,
    'Search available cars',
    'Find available cars near the location configured in the linked Degapp account. Use YYYY-MM-DDTHH:mm in Europe/Brussels. ' +
      'Ask for missing dates or times. Distances are approximate. Return the car ID and search ID for a later reservation.',
    carSearchPeriodSchema,
    { readOnly: true },
    async (userId, period, signal) => {
      const from = parsePlayLocalDateTime(period.from);
      const until = parsePlayLocalDateTime(period.until);
      if (!from || !until || localTime(from) !== period.from || localTime(until) !== period.until || from >= until) {
        return toolError('validation_error', 'Enter a valid start and end time in Europe/Brussels.');
      }
      const searchId = nanoid();
      const properties = {
        source: 'mcp',
        search_id: searchId,
        from_local: period.from,
        until_local: period.until,
        time_zone: PLAY_TIME_ZONE,
        result_limit: period.limit,
      };
      try {
        const cars = (await searchAvailableCars(userId, period, signal)).filter(({ isAvailable }) => isAvailable).slice(0, period.limit);
        captureEvent(
          AnalyticsEvent.CAR_SHARING_SEARCH,
          {
            ...properties,
            outcome: 'succeeded',
            available_result_count: cars.length,
            nearest_available_km_floor: cars.length ? Math.floor(Math.min(...cars.map(({ distanceKm }) => distanceKm))) : null,
          },
          userId,
        );
        return result({ view: 'available', canWrite, searchId, from: period.from, until: period.until, timeZone: PLAY_TIME_ZONE, cars });
      } catch (error) {
        captureEvent(AnalyticsEvent.CAR_SHARING_SEARCH, { ...properties, outcome: 'failed' }, userId);
        throw error;
      }
    },
  );

  register(
    toolNames.list,
    'List cars or reservations',
    'Use view upcoming for your current and upcoming reservations as a borrower, owned for your cars, ' +
      'or incoming for pending requests on your cars. ' +
      'Pass a page number for reservations if more are available. Use a returned reservation ID to act on a specific ride.',
    carSharingListSchema,
    { readOnly: true },
    async (userId, { view, page }, signal) => {
      if (view === 'owned') {
        return result({ view, cars: (await readOwnedCars(userId, undefined, signal)).map(({ pcId, name }) => ({ pcId, name })) });
      }

      const list =
        view === 'incoming'
          ? await incomingReservations(userId, page, signal)
          : await upcomingReservations(userId, false, page, { includeDetails: false, signal });
      return result({
        view,
        canWrite,
        reservations: list.reservations.map((ride) => ({
          ...rideSummary(ride),
          ...('borrowerName' in ride ? { borrowerName: ride.borrowerName } : { canCancel: ride.canCancel ?? null }),
        })),
        page,
        hasMore: list.hasMore,
        timeZone: PLAY_TIME_ZONE,
      });
    },
  );

  register(
    toolNames.request,
    'Request a car reservation',
    'Submit a real reservation request for a selected car. Use the car ID, dates, and search ID from search_available_cars. ' +
      'Before submitting, show the user the car, period, and message to the owner and get their approval. ' +
      'A requested reservation is pending owner approval.',
    reservationRequestSchema,
    { readOnly: false },
    async (userId, input) => {
      const properties = { source: 'mcp', search_id: input.searchId };
      try {
        const status = await requestReservation(userId, input);
        const outcome = typeof status === 'object' ? 'already_exists' : status;
        captureEvent(AnalyticsEvent.CAR_SHARING_RESERVATION, { ...properties, outcome }, userId);
        return mutationResult(status);
      } catch (error) {
        captureEvent(AnalyticsEvent.CAR_SHARING_RESERVATION, { ...properties, outcome: 'failed' }, userId);
        throw error;
      }
    },
  );

  register(
    toolNames.cancel,
    'Cancel my car reservation',
    'Cancel an upcoming reservation from list_car_sharing with view upcoming. ' +
      'Confirm the car, period, and cancellation reason with the borrower. ' +
      'Use empty remarks if the borrower has nothing to add. OTHER requires their explanation.',
    reservationCancellationSchema,
    { readOnly: false, destructive: true },
    async (userId, input) => {
      const properties = { source: 'mcp', reason: input.reason };
      try {
        const status = await cancelReservation(userId, input);
        captureEvent(AnalyticsEvent.CAR_SHARING_CANCELLATION, { ...properties, outcome: status }, userId);
        return mutationResult(status);
      } catch (error) {
        captureEvent(AnalyticsEvent.CAR_SHARING_CANCELLATION, { ...properties, outcome: 'failed' }, userId);
        throw error;
      }
    },
  );

  register(
    toolNames.review,
    'Approve or decline an incoming reservation request',
    'Set decision to accepted or declined for a pending request from list_car_sharing with view incoming. ' +
      'Confirm the car, period, borrower, decision, and any reason or message with the owner before submitting. ' +
      'Declining requires a reason. OWNER_REFUSED_OTHER requires an explanation in remarks.',
    ownerDecisionInputSchema,
    { readOnly: false, destructive: true },
    async (userId, input) => {
      const decision = reservationDecisionSchema.safeParse(input);
      if (!decision.success) {
        return toolError('validation_error', 'Supply a reason only when declining. OWNER_REFUSED_OTHER also requires an explanation.');
      }
      return mutationResult(await decideReservation(userId, decision.data));
    },
  );
}
