import { nanoid } from "nanoid";

export type DailyEvent = {
  start: Date;
  name: string;
  color?: string;
};

type BaseCalendarEvent = {
  start: Date;
  end: Date;
  name: string;
  link?: string;
  color?: string;
  selected?: boolean;
};

export type CalendarEvent = BaseCalendarEvent & {
  id: string;
};

export function createCalendarEvent<T extends BaseCalendarEvent>(
  event: T,
): T & { id: string } {
  const uniqueId = nanoid();
  return { id: uniqueId, ...event };
}

export function findEarliestEvent(
  events: CalendarEvent[],
): CalendarEvent | undefined {
  return events.reduce<CalendarEvent | undefined>((earliest, event) => {
    if (!earliest) return event;
    return event.start < earliest.start ? event : earliest;
  }, undefined);
}
