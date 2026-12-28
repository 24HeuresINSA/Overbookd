import { GeoLocation, LocationFactory } from "@overbookd/geo-location";
import {
  Edition,
  IProvidePeriod,
  formatDateWithHoursAndMinutesOnly,
} from "@overbookd/time";
import { DateArray, EventAttributes, GeoCoordinates, createEvents } from "ics";
import { Assignment, Contact, Task } from "../domain/task.model";
import { RenderStrategy } from "./render-strategy";

export class IcalRenderStrategy implements RenderStrategy {
  private readonly EMPTY_CALENDAR = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nCALSCALE:GREGORIAN\r\nPRODID:adamgibbons/ics\r\nMETHOD:PUBLISH\r\nX-WR-CALNAME:24 Heures de l'INSA - ${Edition.current}e\r\nX-PUBLISHED-TTL:PT1H\r\nREFRESH-INTERVAL;VALUE=DURATION:PT1H\r\nEND:VCALENDAR`;

  render(tasks: Task[]) {
    if (tasks.length === 0) {
      return Promise.resolve(this.EMPTY_CALENDAR);
    }
    return new Promise((res, rej) => {
      const events = tasks.map((task) => this.buildIcalEvent(task));
      createEvents(events, (error, value) => {
        if (error) return rej(error);
        res(value);
      });
    });
  }

  protected buildIcalEvent(task: Task): EventAttributes {
    const start = toDateArray(task.period.start);
    const end = toDateArray(task.period.end);
    const assignments = this.buildAssignmentsDescription(task.assignments);
    const contacts = this.buildContacts(task.contacts);
    const description = `${task.instructions}${contacts}${assignments}`;
    const { geoLocation } = task.location;
    const geo = geoLocation ? this.retrieveGeo(geoLocation) : undefined;

    return {
      start,
      end,
      title: task.name,
      location: task.location.name,
      calName: `24 Heures de l'INSA - ${Edition.current}e`,
      description,
      geo,
      htmlContent: description,
    };
  }

  private retrieveGeo(geoLocation: GeoLocation): GeoCoordinates {
    const location = LocationFactory.create(geoLocation);
    const { lat, lng } = location.barycentre.coordinates;
    return { lat, lon: lng };
  }

  private buildAssignmentsDescription(assignments: Assignment[]) {
    if (assignments.length === 0) return "";

    const header = "<h2>Affectés avec toi</h2>";
    const listing = assignments.reduce((description, assignment) => {
      const volunteers = this.generateVolunteerList(assignment);
      const period = this.generatePeriodHeader(assignment.period);
      return `${description}<li>${period}<ul>${volunteers}</ul></li>`;
    }, "");

    return `${header}<ul>${listing}</ul>`;
  }

  private buildContacts(contacts: Contact[]) {
    if (contacts.length === 0) return "";

    const header = "<h2>Personne(s) à contacter en cas de problème</h2>";
    const listing = contacts.reduce(
      (description, contact) =>
        `${description}<li>${contact.name} (${contact.phoneNumber})</li>`,
      "",
    );

    return `${header}<ul>${listing}</ul>`;
  }

  private generatePeriodHeader(period: IProvidePeriod) {
    const start = formatDateWithHoursAndMinutesOnly(period.start);
    const end = formatDateWithHoursAndMinutesOnly(period.end);

    return `<h3>${start} - ${end}</h3>`;
  }

  private generateVolunteerList(assignment: Assignment) {
    return assignment.volunteers.map(({ name }) => `<li>${name}</li>`).join("");
  }
}

export class IcalPlainTextRenderStrategy extends IcalRenderStrategy {
  protected override buildIcalEvent(task: Task): EventAttributes {
    const event = super.buildIcalEvent(task);
    return {
      ...event,
      description: htmlToPlainText(event.description!),
      htmlContent: undefined,
    };
  }
}

function toDateArray(date: string | Date): DateArray {
  const d = new Date(date);
  return [
    d.getFullYear(),
    d.getMonth() + 1,
    d.getDate(),
    d.getHours(),
    d.getMinutes(),
  ];
}

function htmlToPlainText(html: string): string {
  let text = html;
  text = text.replace(/<hr\s*\/?>/gi, "\n---\n");
  text = text.replace(/<\/?(h[1-6])[^>]*>/gi, "\n");
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<\/p>/gi, "\n");
  text = text.replace(/<p[^>]*>/gi, "");
  text = text.replace(/<li[^>]*>/gi, "- ");
  text = text.replace(/<\/li>/gi, "\n");
  text = text.replace(/<\/?(ul|ol)[^>]*>/gi, "\n");
  text = text.replace(/<strong[^>]*>(.*?)<\/strong>/gi, "$1");
  text = text.replace(/<b[^>]*>(.*?)<\/b>/gi, "$1");
  text = text.replace(/<em[^>]*>(.*?)<\/em>/gi, "$1");
  text = text.replace(/<[^>]+>/g, "");
  text = text.replace(/&nbsp;/gi, " ");
  text = text.replace(/&amp;/gi, "&");
  text = text.replace(/&lt;/gi, "<");
  text = text.replace(/&gt;/gi, ">");
  text = text.replace(/&quot;/gi, '"');
  text = text.replace(/&#39;/gi, "'");
  text = text.replace(/\n{3,}/g, "\n\n");
  text = text.trim();
  return text;
}
