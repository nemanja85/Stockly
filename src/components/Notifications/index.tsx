import { useNotificationsStore } from '../../stores/notifications';

/** Error messages that no screen shows by itself, such as a failed logout. */
export function Notifications() {
  const notifications = useNotificationsStore((state) => state.notifications);
  const dismiss = useNotificationsStore((state) => state.dismiss);

  return (
    <section
      aria-label="Notifications"
      aria-live="assertive"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:left-auto sm:w-96"
    >
      {notifications.map((notification) => (
        <div
          key={notification.id}
          role="alert"
          className="pointer-events-auto flex w-full items-start gap-3 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm text-red-700 shadow-lg dark:border-red-900 dark:bg-slate-900 dark:text-red-300"
        >
          <p className="flex-1 break-words">{notification.message}</p>

          <button
            type="button"
            onClick={() => dismiss(notification.id)}
            className="shrink-0 rounded px-1 font-medium text-slate-500 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:text-white"
          >
            Dismiss
          </button>
        </div>
      ))}
    </section>
  );
}
