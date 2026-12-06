import { minsOf, toMin } from './time';

export const DEFAULT_RULES = { odBefore: '08:30', presentUntil: '09:30', nightAfter: '18:00', presentMinHours: 8, halfMinHours: 4 };

/**
 * The attendance rules, in one place.
 *
 *  worked less than the half-day hours (4)            -> Absent
 *  night shift (check-in after 6 PM, confirmed)       -> Present if worked the full hours, else Half Day
 *  check-in after 9:30 AM                             -> Half Day
 *  check-in up to 9:30 AM and worked the full hours   -> OD if before 8:30 AM, else Present
 *  check-in up to 9:30 AM but worked less             -> Half Day
 *  not checked out yet                                -> Working
 */
export function evaluate({ checkIn, checkOut, nightShift }, rules = DEFAULT_RULES) {
  if (!checkIn) return { status: 'Absent', hours: null };
  if (!checkOut) return { status: 'Working', hours: null };
  const hours = Math.round(((new Date(checkOut) - new Date(checkIn)) / 36e5) * 100) / 100;
  if (hours < rules.halfMinHours) return { status: 'Absent', hours };
  if (nightShift) return { status: hours >= rules.presentMinHours ? 'Present' : 'Half Day', hours };
  const inMin = minsOf(new Date(checkIn));
  if (inMin > toMin(rules.presentUntil)) return { status: 'Half Day', hours };
  if (hours < rules.presentMinHours) return { status: 'Half Day', hours };
  return { status: inMin < toMin(rules.odBefore) ? 'OD' : 'Present', hours };
}
