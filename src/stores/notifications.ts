import { create } from 'zustand';

export type Notification = {
  id: number;
  message: string;
};

type NotificationsState = {
  notifications: Notification[];
  notify: (message: string) => void;
  dismiss: (id: number) => void;
};

const AUTO_DISMISS_MS = 5_000;
let nextId = 1;

export const useNotificationsStore = create<NotificationsState>()((set, get) => ({
  notifications: [],

  notify: (message) => {
    if (get().notifications.some((notification) => notification.message === message)) {
      return;
    }

    const id = nextId++;
    set((state) => ({ notifications: [...state.notifications, { id, message }] }));
    setTimeout(() => get().dismiss(id), AUTO_DISMISS_MS);
  },

  dismiss: (id) => {
    set((state) => ({ notifications: state.notifications.filter((notification) => notification.id !== id) }));
  },
}));

export function notify(message: string): void {
  useNotificationsStore.getState().notify(message);
}
