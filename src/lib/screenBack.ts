/** Home on the main dashboard. */
export const mainDashboardPath = "/dashboard";

/**
 * Settings and Manage payments used to point at each other: Settings walked
 * the browser history (which was Manage payments) and Manage payments opened
 * Settings. Both Back controls now open the main dashboard.
 */
export const settingsBackPath = mainDashboardPath;
export const managePaymentsBackPath = mainDashboardPath;
