import { Permission } from '@core/auth/auth.models';

export interface NavItem {
  label: string;
  icon: string; // tabler icon class
  route: string;
  permission?: Permission; // hidden when the user lacks it
  exact?: boolean;
  badge?: 'reservations' | 'users' | 'messages'; // live counter shown next to the label
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

/** Sidebar menu as data: adding a page = adding a line. */
export const NAV: NavSection[] = [
  {
    title: 'Main',
    items: [{ label: 'Dashboard', icon: 'ti-layout-dashboard', route: '/admin', exact: true }],
  },
  {
    title: 'Véhicules',
    items: [
      { label: 'Voitures', icon: 'ti-car', route: '/admin/cars', permission: 'cars:read-all' },
    ],
  },
  {
    title: 'Bookings',
    items: [
      {
        label: 'Réservations',
        icon: 'ti-files',
        route: '/admin/reservations',
        permission: 'reservations:read-all',
        badge: 'reservations',
      },
    ],
  },
  {
    title: 'Administration',
    items: [
      {
        label: 'Utilisateurs',
        icon: 'ti-users-group',
        route: '/admin/users',
        permission: 'users:manage',
        badge: 'users',
      },
      {
        label: 'Messages',
        icon: 'ti-mail',
        route: '/admin/messages',
        permission: 'messages:manage',
        badge: 'messages',
      },
    ],
  },
];
