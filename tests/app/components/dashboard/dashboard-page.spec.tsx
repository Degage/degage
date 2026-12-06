import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DashboardPage } from '@/app/components/dashboard/dashboard-page';
import { type CarSharingAvailability } from '@/app/lib/use-car-sharing-enabled';

const availability = vi.hoisted(() => ({ current: 'disabled' as CarSharingAvailability }));

vi.mock('@/app/lib/use-car-sharing-enabled', () => ({
  useCarSharingEnabled: () => availability.current,
}));

vi.mock('@/app/lib/role', () => ({
  useAccess: () => ({
    permissions: [],
    isPending: false,
    hasPermission: () => false,
    hasAnyPermission: false,
  }),
}));

const messages = {
  dashboard: {
    title: 'Welcome back, {name}',
    intro: 'Here is what you can do.',
    cards: {
      simulation: { title: 'New simulation', description: 'Check a car.', cta: 'Start simulation' },
      faq: { title: 'Help & FAQ', description: 'Browse articles.', cta: 'Open help' },
      admin: { title: 'Admin', description: 'Manage users.', cta: 'Go to admin' },
      carSharing: {
        title: 'Car sharing',
        description: 'Find a shared car.',
        cta: 'Open car sharing',
        connect: 'Connect Degapp',
        loadError: 'The Degapp connection could not be loaded.',
      },
    },
    playNudge: {
      title: 'Link your Degapp account',
      description: 'Connect Degapp.',
      cta: 'Link Degapp',
    },
    degappLegacy: {
      title: 'Deel je auto does a few things for now',
      description: 'Here you can:',
      canDo: { simulation: 'simulate', onboarding: 'enroll', help: 'help' },
      elsewhere: 'Everything else happens on Degapp.',
      cta: 'Go to Degapp',
    },
  },
};

const renderDashboard = () => {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <DashboardPage name="Ada" />
    </NextIntlClientProvider>,
  );
};

const jsonResponse = (status: string) => ({
  ok: true,
  json: async () => ({ status }),
});

describe('DashboardPage car sharing card', () => {
  afterEach(() => {
    cleanup();
    availability.current = 'disabled';
    vi.unstubAllGlobals();
  });

  it('hides the car-sharing card while the flag is off or still loading', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse('success')));
    availability.current = 'disabled';
    renderDashboard();
    expect(screen.queryByRole('heading', { name: 'Car sharing' })).toBeNull();

    cleanup();
    availability.current = 'loading';
    renderDashboard();
    expect(screen.queryByRole('heading', { name: 'Car sharing' })).toBeNull();
  });

  it('opens car sharing when Degapp is connected', async () => {
    availability.current = 'enabled';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse('success')));
    renderDashboard();

    expect((await screen.findByRole('link', { name: 'Open car sharing' })).getAttribute('href')).toBe('/app/car-sharing');
  });

  it('hides the car-sharing card when no Degapp account is linked', async () => {
    availability.current = 'enabled';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse('missing')));
    renderDashboard();

    await screen.findByRole('heading', { name: 'Link your Degapp account' });
    expect(screen.queryByRole('heading', { name: 'Car sharing' })).toBeNull();
  });

  it('sends a failing Degapp connection to the connect page', async () => {
    availability.current = 'enabled';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse('failing')));
    renderDashboard();

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Connect Degapp' }).getAttribute('href')).toBe(
        '/app/degapp-connect?redirectTo=%2Fapp%2Fcar-sharing',
      );
    });
  });

  it('shows a load error and no link when Degapp status cannot be read', async () => {
    availability.current = 'enabled';
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    renderDashboard();

    expect(await screen.findByText('The Degapp connection could not be loaded.')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Open car sharing' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Connect Degapp' })).toBeNull();
  });
});

describe('DashboardPage Degapp nudge', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('shows the nudge when no Degapp account is linked', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse('missing')));
    renderDashboard();

    expect(await screen.findByRole('heading', { name: 'Link your Degapp account' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Link Degapp' }).getAttribute('href')).toBe('/app/degapp-connect?redirectTo=%2Fapp%2Fdashboard');
  });

  it.each(['success', 'failing'])('hides the nudge when the status is %s', async (status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(status)));
    renderDashboard();

    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.queryByRole('heading', { name: 'Link your Degapp account' })).toBeNull();
  });

  it('hides the nudge when the status cannot be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    renderDashboard();

    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.queryByRole('heading', { name: 'Link your Degapp account' })).toBeNull();
  });
});

describe('DashboardPage Degapp legacy block', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each(['success', 'failing'])('links out to Degapp when the status is %s', async (status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(status)));
    renderDashboard();

    expect(await screen.findByRole('heading', { name: 'Deel je auto does a few things for now' })).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Go to Degapp' });
    expect(link.getAttribute('href')).toBe('https://degapp.be/');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(screen.queryByRole('heading', { name: 'Link your Degapp account' })).toBeNull();
  });

  it('is hidden when no Degapp account is linked', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse('missing')));
    renderDashboard();

    await screen.findByRole('heading', { name: 'Link your Degapp account' });
    expect(screen.queryByRole('heading', { name: 'Deel je auto does a few things for now' })).toBeNull();
  });
});
