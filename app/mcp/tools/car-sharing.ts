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
import { isFeatureFlagEnabled } from '@/actions/feature-flag/read';
import { DEGAPP_CONNECT_PATH } from '@/app/degapp-connect/paths';
import { AnalyticsEvent } from '@/domain/analytics-event.model';
import { carSearchPeriodSchema } from '@/domain/car-search.model';
import { CAR_SHARING_FEATURE_FLAG } from '@/domain/feature-flag.model';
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
import { canUseMcpTools, mcpToolGateErrorMessage } from '@/mcp/auth-context';
import { betterAuthBaseUrl, carSharingReadScope, carSharingWriteScope } from '@/mcp/config';
import { getMcpAuthContext } from '@/mcp/request-context';
import { carSharingCardsUri, registerCarSharingCards } from '@/mcp/ui/car-sharing-cards';
import { parsePlayLocalDateTime } from '@/play-connector/play-local-time';

const zone = tz(PLAY_TIME_ZONE);
const localTime = (date: Date) => format(date, "yyyy-MM-dd'T'HH:mm", { in: zone });
const pageSchema = z.strictObject({ page: z.number().int().positive().default(1) });
const ownerDecisionFields = {
  reservationPcId: reservationCancellationSchema.shape.reservationPcId,
  remarks: z.string().trim().default(''),
};

const result = (data: Record<string, unknown>, isError = false): CallToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(data) }],
  structuredContent: data,
  ...(isError && { isError }),
});

const toolError = (code: string, message: string, extra?: Record<string, unknown>) => result({ code, message, ...extra }, true);

function mutationResult(
  status: Awaited<ReturnType<typeof requestReservation | typeof cancelReservation | typeof decideReservation>>,
): CallToolResult {
  if (typeof status === 'object') return result({ status: status.existingStatus, alreadyExists: true });
  switch (status) {
    case 'unverified':
      return toolError('unverified', 'Degapp may have applied the change. Check the reservation in Degage before trying again.');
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

export async function registerCarSharingTools(server: McpServer) {
  const context = getMcpAuthContext();
  if (!context) return;
  const canRead = canUseMcpTools(context, carSharingReadScope).ok;
  const canWrite = canUseMcpTools(context, carSharingWriteScope).ok;
  if (!canRead && !canWrite) return;

  const enabled = await isFeatureFlagEnabled(CAR_SHARING_FEATURE_FLAG).catch(() => {
    logger.error('[mcp] car-sharing feature flag lookup failed');
    return false;
  });
  if (!enabled) return;
  if (canRead) registerCarSharingCards(server);

  function register<Input>(
    name: string,
    title: string,
    description: string,
    inputSchema: StandardSchemaWithJSON<unknown, Input>,
    options: { readOnly: boolean; destructive?: boolean },
    run: (userId: string, input: Input, signal: AbortSignal) => Promise<CallToolResult>,
  ) {
    const requiredScope = options.readOnly ? carSharingReadScope : carSharingWriteScope;
    if (!(options.readOnly ? canRead : canWrite)) return;

    server.registerTool(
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
          ...(options.readOnly && { ui: { resourceUri: carSharingCardsUri }, 'openai/outputTemplate': carSharingCardsUri }),
        },
      },
      async (input, extra) => {
        const ctx = getMcpAuthContext();
        if (!ctx) return toolError('unauthorized', 'Sign in to Degage to continue.');
        const gate = canUseMcpTools(ctx, requiredScope);
        if (!gate.ok) return toolError(gate.reason, mcpToolGateErrorMessage(gate.reason));
        try {
          return await run(ctx.userId, input, extra.mcpReq.signal);
        } catch (error) {
          if (error instanceof PlayConnectorActionError) {
            return toolError(error.code, 'Open Degage to connect or repair your Degapp account, then retry.', {
              connectUrl: `${betterAuthBaseUrl()}${DEGAPP_CONNECT_PATH}`,
            });
          }
          logger.error('[mcp] car-sharing tool failed', { tool: name });
          return toolError('degapp_unavailable', 'Degapp is temporarily unavailable. For changes, refresh the reservation before retrying.');
        }
      },
    );
  }

  register(
    'search_available_cars',
    'Search available cars',
    'Find available cars near the location configured in the linked Degapp account. Use YYYY-MM-DDTHH:mm in Europe/Brussels. ' +
      'Ask for missing dates or times. Distances are approximate. Return the car ID and search ID for a later reservation.',
    carSearchPeriodSchema,
    { readOnly: true },
    async (userId, period) => {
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
        const cars = (await searchAvailableCars(userId, period)).filter(({ isAvailable }) => isAvailable);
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
    'list_my_reservations',
    'List my reservations',
    'List your current and upcoming reservations as a borrower. ' +
      'Use the returned reservation ID to identify a specific ride before cancellation.',
    pageSchema,
    { readOnly: true },
    async (userId, { page }) => {
      const { reservations, hasMore } = await upcomingReservations(userId, false, page);
      return result({
        view: 'upcoming',
        canWrite,
        reservations: reservations.map((ride) => ({ ...rideSummary(ride), canCancel: ride.canCancel ?? null })),
        page,
        hasMore,
        timeZone: PLAY_TIME_ZONE,
      });
    },
  );

  register(
    'list_my_cars',
    'List my cars',
    'List cars owned by the linked Degapp account.',
    z.strictObject({}),
    { readOnly: true },
    async (userId) => result({ view: 'owned', cars: (await readOwnedCars(userId)).map(({ pcId, name }) => ({ pcId, name })) }),
  );

  register(
    'list_incoming_reservation_requests',
    'List incoming reservation requests',
    'List pending reservation requests for your own cars. Use the returned reservation ID to approve or decline a specific request.',
    pageSchema,
    { readOnly: true },
    async (userId, { page }, signal) => {
      const { reservations, hasMore } = await incomingReservations(userId, page, signal);
      return result({
        view: 'incoming',
        canWrite,
        reservations: reservations.map((ride) => ({ ...rideSummary(ride), borrowerName: ride.borrowerName })),
        page,
        hasMore,
        timeZone: PLAY_TIME_ZONE,
      });
    },
  );

  register(
    'request_car_reservation',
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
    'cancel_car_reservation',
    'Cancel my car reservation',
    'Cancel an upcoming reservation from list_my_reservations. Confirm the car, period, and cancellation reason with the borrower. ' +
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
    'approve_reservation_request',
    'Approve an incoming reservation request',
    'Approve a pending request from list_incoming_reservation_requests. ' +
      'Confirm the car, period, borrower, and any message with the owner before submitting.',
    z.strictObject(ownerDecisionFields),
    { readOnly: false },
    async (userId, input) => mutationResult(await decideReservation(userId, { ...input, decision: 'accepted' })),
  );

  register(
    'decline_reservation_request',
    'Decline an incoming reservation request',
    'Decline a pending request from list_incoming_reservation_requests. Confirm the car, period, borrower, and reason with the owner. ' +
      'OWNER_REFUSED_OTHER requires their explanation in remarks.',
    z.strictObject({ ...ownerDecisionFields, reason: z.enum(reservationDeclineReasons) }),
    { readOnly: false, destructive: true },
    async (userId, input) => {
      const decision = reservationDecisionSchema.safeParse({ ...input, decision: 'declined' });
      if (!decision.success) return toolError('validation_error', 'Enter an explanation when declining for OWNER_REFUSED_OTHER.');
      return mutationResult(await decideReservation(userId, decision.data));
    },
  );
}
