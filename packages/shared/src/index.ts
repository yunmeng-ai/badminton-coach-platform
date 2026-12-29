export const APP_NAME = "梦笔生花";
export const FIRST_CITY = "深圳";
export const SPORT_TYPE = "badminton";
export const SPORT_TYPE_LABEL = "羽毛球";

export * from "./auth-client";

export function formatAppTitle(section?: string) {
  return section ? `${APP_NAME} · ${section}` : APP_NAME;
}
