import { degappConnectHref } from '@/app/degapp-connect/paths';

export const CAR_SHARING_PATH = '/app/car-sharing';
export const CAR_SHARING_SEARCH_PATH = `${CAR_SHARING_PATH}/search`;
export const CAR_SHARING_RESERVATIONS_PATH = `${CAR_SHARING_PATH}/reservations`;
export const CAR_SHARING_MY_CARS_PATH = `${CAR_SHARING_PATH}/my-cars`;
export const CAR_SHARING_HOME_PATH = '/app';

export type CarSharingFlag = 'loading' | 'enabled' | 'disabled';

export type CarSharingAccess = 'wait' | 'sign-in' | 'home' | 'page';

export const carSharingAccess = (signedIn: boolean, flag: CarSharingFlag): CarSharingAccess => {
  if (!signedIn) return 'sign-in';
  if (flag === 'loading') return 'wait';
  if (flag === 'disabled') return 'home';
  return 'page';
};

export const carSharingConnectHref = degappConnectHref(CAR_SHARING_PATH);

export const CAR_SHARING_DASHBOARD_PATH = '/app/dashboard';

export type CarSharingConnection = 'missing' | 'failing' | 'success' | 'load-error';

export const carSharingConnectionFromStatus = (status: string | undefined): CarSharingConnection =>
  status === 'missing' || status === 'failing' || status === 'success' ? status : 'load-error';
