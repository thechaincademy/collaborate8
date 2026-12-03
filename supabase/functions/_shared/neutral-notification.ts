/**
 * Private notifications (NCDV review, 3 December 2026).
 * Push and email alerts that leave the app use neutral text, so a lock screen, a shared
 * phone or a shared inbox does not show message text, expense descriptions, amounts,
 * or anything that could reveal an address, a child's school or a location.
 * The in-app notification list is unchanged and stays behind sign-in.
 */
export const NEUTRAL_NOTIFICATION_TITLE = "Collabor8";
export const NEUTRAL_NOTIFICATION_BODY = "You have a new update in Collabor8";

export function neutralNotificationContent(): { title: string; body: string } {
  return { title: NEUTRAL_NOTIFICATION_TITLE, body: NEUTRAL_NOTIFICATION_BODY };
}
