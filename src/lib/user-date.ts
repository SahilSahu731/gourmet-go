import "server-only";
import { cookies } from "next/headers";
import { todayISO } from "./dates";

export const TZ_COOKIE = "tz";

/** Today's date for the current visitor, using the time zone their browser reported. */
export async function userToday(): Promise<string> {
  const tz = (await cookies()).get(TZ_COOKIE)?.value;
  return todayISO(tz ? decodeURIComponent(tz) : undefined);
}
