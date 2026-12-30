// Every legal or policy number the app uses lives here, with its source.

/**
 * How many calendar days a locate ticket lasts, counted from its excavation start date.
 * Source: K.S.A. 66-1804(c), "valid for 20 calendar days after the excavation start date".
 * https://ksrevisor.gov/statutes/chapters/ch66/066_018_0004.html
 * We count the start date itself as day 1, which is one day stricter than that wording.
 */
export const TICKET_LIFE_DAYS = 20

/**
 * The last ticket day on which an update can be requested.
 * Source: Kansas 811 operator notice, https://ks.qcweb.occinc.com/
 * This is Kansas 811 guidance. It is not in the statute.
 */
export const LAST_UPDATE_DAY = 17

/**
 * Full working days that must pass between the request and digging.
 * Source: K.S.A. 66-1804(a), "at least two full working days".
 */
export const WAITING_WORKING_DAYS = 2

/**
 * The furthest ahead a start date can be, in calendar days after the request.
 * Source: K.S.A. 66-1804(a), "not more than 20 calendar days before".
 */
export const MAX_DAYS_AHEAD = 20

/** Days between telling residents and starting work. Our assumption, not a legal rule. */
export const RESIDENT_NOTICE_DAYS = 3

/** How many days before the renewal deadline the "Renew" banner first appears. Our assumption. */
export const RENEW_WARNING_DAYS = 2
