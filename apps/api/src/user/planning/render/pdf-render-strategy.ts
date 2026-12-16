import pdfmake from "pdfmake";
import sanitizeHtml from "sanitize-html";
import htmlToPdfMake from "html-to-pdfmake";
import { join, resolve, sep } from "path";
import { Content, StyleDictionary } from "pdfmake/interfaces";
import { JSDOM } from "jsdom";
import {
  IProvidePeriod,
  formatDateToHumanReadable,
  formatDateWithHoursAndMinutesOnly,
} from "@overbookd/time";
import {
  AppointmentLocation,
  Assignment,
  Contact,
  Task,
  Volunteer,
} from "../domain/task.model";
import { PurpleCocktail } from "./pdf/purple-cocktail";
import { SecurityPlan } from "./pdf/security-plan";
import { Introduction } from "./pdf/introduction";
import { RenderStrategy } from "./render-strategy";
import { updateItemToList } from "@overbookd/list";
import {
  Coordinate,
  GeoLocation,
  LocationFactory,
} from "@overbookd/geo-location";
import { TalkieFrequencies } from "./pdf/talkie-frequencies";
import { fixEmojis } from "./pdf/fix-emojis";
import { FiveDMethod } from "./pdf/five-d-method";
import { PlanningVolunteers } from "../planning.service";
import { buildUserNameWithNickname } from "@overbookd/user";
import { EditionContext } from "../../../edition/edition.context";

class PdfException extends Error {}

const { window } = new JSDOM();
const NB_ASSIGNEES_PER_LINE = 4;
const NB_CONTACTS_PER_LINE = 3;
const MAX_LINES = 5;
const SECURITY_PLAN_PAGE = 2;

export class PdfRenderStrategy implements RenderStrategy {
  private htmlToPdfDefaultStyle: StyleDictionary = {
    b: { bold: true },
    strong: { bold: true },
    u: { decoration: "underline" },
    s: { decoration: "lineThrough" },
    em: { italics: true },
    i: { italics: true },
    h1: { fontSize: 15, bold: true, marginBottom: 5 },
    h2: { fontSize: 14, bold: true, marginBottom: 5 },
    h3: { fontSize: 13, bold: true, marginBottom: 3 },
    h4: { fontSize: 12, bold: true, marginBottom: 3 },
    h5: { fontSize: 11, bold: true, marginBottom: 3 },
    h6: { fontSize: 10, bold: true, marginBottom: 3 },
    a: { color: "blue", decoration: "underline" },
    strike: { decoration: "lineThrough" },
    p: { margin: [0, 3, 0, 3] },
    ul: { marginBottom: 3 },
    li: { marginLeft: 3 },
    table: { marginBottom: 3 },
    th: { bold: true, fillColor: "#EEEEEE" },
  };

  private pdfStyles: StyleDictionary = {
    bold: { bold: true },
    task: { fontSize: 20, bold: true, marginBottom: 5 },
    details: { fontSize: 14, marginBottom: 3 },
    link: { color: "blue" },
    period: { fontSize: 12, bold: true, marginBottom: 3, marginTop: 3 },
    contact: { fontSize: 14, bold: true, marginBottom: 2 },
    assign: { fontSize: 14, bold: true, marginTop: 10 },
    header: {
      fontSize: 18,
      marginTop: 20,
      marginBottom: 20,
      marginLeft: 100,
      marginRight: 100,
      alignment: "center",
    },
    paragraph: {
      fontSize: 11,
      marginLeft: 50,
      marginRight: 50,
    },
    liteSpaceBetween: { marginBottom: 3 },
    largeSpaceBetween: { marginBottom: 20 },
    edition: { fontSize: 12, marginBottom: 10, marginTop: 10 },
    volunteer: { fontSize: 22 },
    frequency: { fontSize: 16, marginBottom: 10 },
    otherFrequency: { fontSize: 12, marginBottom: 10 },
  };

  private FONTS_DIR = join(__dirname, "../../../..", "/fonts");
  private ASSETS_DIR = join(__dirname, "../../../..", "/assets");

  private fonts = {
    Roboto: {
      normal: join(this.FONTS_DIR, "/Roboto-Regular.ttf"),
      bold: join(this.FONTS_DIR, "/Roboto-Medium.ttf"),
      italics: join(this.FONTS_DIR, "/Roboto-Italic.ttf"),
      bolditalics: join(this.FONTS_DIR, "/Roboto-MediumItalic.ttf"),
    },
    NotoEmoji: {
      normal: join(this.FONTS_DIR, "/NotoEmoji-Regular.ttf"),
      bold: join(this.FONTS_DIR, "/NotoEmoji-Regular.ttf"),
      italics: join(this.FONTS_DIR, "/NotoEmoji-Regular.ttf"),
      bolditalics: join(this.FONTS_DIR, "/NotoEmoji-Regular.ttf"),
    },
  };

  constructor(private readonly volunteers: PlanningVolunteers) {
    pdfmake.setFonts(this.fonts);
    pdfmake.setUrlAccessPolicy(() => false);
    pdfmake.setLocalAccessPolicy((filePath) => {
      const resolved = resolve(filePath);
      const isFont = resolved.startsWith(`${this.FONTS_DIR}${sep}`);
      const isAsset = resolved.startsWith(`${this.ASSETS_DIR}${sep}`);
      return isFont || isAsset;
    });
  }

  async render(tasks: Task[], volunteerId: Volunteer["id"]): Promise<unknown> {
    const { teams, ...volunteer } = await this.volunteers.findOne(volunteerId);
    const volunteerWithName = {
      id: volunteer.id,
      name: buildUserNameWithNickname(volunteer),
    };
    const pdfContent = this.generateContent(tasks, teams);
    const pdfContentWithEmojis = fixEmojis(pdfContent);
    const header = this.generateHeader(volunteerWithName);
    const footer = this.generateFooter();
    const info = this.generateMetadata(volunteerWithName);

    try {
      const pdf = pdfmake.createPdf({
        info,
        header,
        footer,
        content: pdfContentWithEmojis,
        defaultStyle: { fontSize: 10 },
        styles: this.pdfStyles,
        pageMargins: [40, 80, 40, 80],
      });

      return await pdf.getBase64();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new PdfException(message, { cause: error });
    }
  }

  private generateMetadata(volunteer: Volunteer) {
    return {
      title: `Livret ${volunteer.name}`,
      author: "overbookd",
      suject: "livret bénévole 24 heures de l'INSA",
      creator: "overbookd",
      producer: "overbookd",
    };
  }

  private generateFooter() {
    return (currentPage: number): Content => {
      return {
        columns: [
          {
            stack: [
              { text: "Responsables Bénévoles", style: ["bold"] },
              "Jade : 06 13 66 06 74",
              "Guillaume : 07 49 13 00 75",
              "Margot : 06 51 06 78 75",
            ],
            width: 150,
          },
          {
            stack: [
              { text: "PC Sécurité", style: ["bold"] },
              "Principal : 04 28 29 22 11",
              "Secondaire : 04 72 43 70 70",
            ],
            width: 150,
          },

          {
            text: `- ${currentPage.toString()}`,
            style: ["bold"],
            alignment: "right",
            marginTop: 40,
          },
        ],
        margin: [20, 20, 20, 0],
      };
    };
  }

  private generateHeader(volunteer: Volunteer) {
    const ASSETS_DIR = this.ASSETS_DIR;

    return (currentPage: number): Content => {
      const headerTitle =
        currentPage === SECURITY_PLAN_PAGE
          ? "Plan du Festival"
          : volunteer.name;
      return {
        columns: [
          {
            image: join(ASSETS_DIR, "/logo_24h.png"),
            fit: [50, 50],
            width: 50,
            margin: [20, 15],
          },
          {
            stack: [
              {
                text: `24 heures de l'INSA - ${EditionContext.id}ème édition`,
                alignment: "center",
                style: ["edition"],
              },
              {
                text: headerTitle,
                alignment: "center",
                style: ["volunteer", "bold"],
              },
            ],
          },
          { text: "", width: 50 },
        ],
      };
    };
  }

  private generateContent(tasks: Task[], teams: string[]): Content[] {
    const introductionPage = Introduction.generatePage();
    const securityPlan = SecurityPlan.generatePage();
    const talkieFrequencies = this.generateTalkieFrequencies(teams);
    const assignments = this.generateAssignments(tasks);
    const cocktailPurple = PurpleCocktail.generatePage();
    const fiveDMethod = this.generateFiveDMethod();

    return [
      introductionPage,
      securityPlan,
      talkieFrequencies,
      ...assignments,
      cocktailPurple,
      ...fiveDMethod,
    ];
  }

  private generateFiveDMethod(): Content[] {
    return [...FiveDMethod.generateWorkflow()];
  }

  private generateTalkieFrequencies(teams: string[]): Content[] {
    return [...TalkieFrequencies.generateWorkflow(teams)];
  }

  private generateAssignments(tasks: Task[]): Content[] {
    const assignments = tasks.flatMap((task, index) =>
      this.generateTaskContent(task, index < tasks.length - 1),
    );
    return assignments;
  }

  private generateTaskContent(
    { name, period, location, instructions, assignments, contacts }: Task,
    shouldIncludeSeparator: boolean,
  ): Content[] {
    const displayPeriod = this.extractPeriod(period);
    const displayLocation = this.extractLocation(location);
    const displayName = { text: name, style: ["task"] };
    const displayInstructions = this.extractInstructions(instructions);
    const displayContacts = this.extractContacts(contacts);
    const displayAssignment = this.extractAssignments(assignments);
    const taskSeparator: Content = {
      canvas: [
        {
          type: "line",
          x1: 0,
          y1: 0,
          x2: 515,
          y2: 0,
          lineWidth: 3,
          lineColor: "#000",
        },
      ],
      margin: [0, 15, 0, 15],
    };

    return [
      displayName,
      displayPeriod,
      displayLocation,
      displayInstructions,
      displayContacts,
      displayAssignment,
      ...(shouldIncludeSeparator ? [taskSeparator] : []),
    ];
  }

  private extractAssignments(assignments: Assignment[]): Content {
    if (assignments.length === 0) return "";

    const header = { text: "Affectés avec toi", style: ["assign"] };
    const listing = assignments.map(({ period, volunteers }) => {
      const displayHours = this.extractHours(period);
      const displayVolunteers = this.extractVolunteers(volunteers);
      return [displayHours, displayVolunteers];
    });
    return [header, listing];
  }

  private extractVolunteers(volunteers: Volunteer[]) {
    const nbLines = Math.min(
      Math.ceil(volunteers.length / NB_ASSIGNEES_PER_LINE),
      MAX_LINES,
    );
    return Array(nbLines)
      .fill(null)
      .map((_, index) => this.generateDisplayedAssignees(volunteers, index));
  }

  private generateDisplayedAssignees(volunteers: Volunteer[], index: number) {
    const currentVolunteers = this.extractVolunteerSubset(volunteers, index);
    const columns = this.generateAssigneesColumns(currentVolunteers);
    return { columns };
  }

  private extractVolunteerSubset(volunteers: Volunteer[], index: number) {
    return volunteers
      .slice(NB_ASSIGNEES_PER_LINE * index, NB_ASSIGNEES_PER_LINE * (index + 1))
      .map(({ name }, columnIndex) => {
        const shouldDisplayEllipsis = this.shouldDisplayEllipsis(
          index,
          volunteers.length,
          columnIndex,
        );
        const text = shouldDisplayEllipsis ? "..." : name;
        return { text };
      });
  }

  private extractContacts(contacts: Contact[]): Content {
    if (contacts.length === 0) return "";

    const header = {
      text: "Personne(s) à contacter en cas de problème",
      style: ["contact"],
    };
    const listing = contacts
      .reduce((rows, { name, phoneNumber }) => {
        const previousRow = rows.at(-1);
        const contact = { text: `${name} (${phoneNumber})` };
        if (!previousRow) return [[contact]];
        if (previousRow.length === NB_CONTACTS_PER_LINE)
          return [...rows, [contact]];
        return updateItemToList(rows, -1, [...previousRow, contact]);
      }, [])
      .map((row) => ({ columns: row }));

    return [header, listing];
  }

  shouldDisplayEllipsis(
    lineIndex: number,
    nbVolunteers: number,
    columnIndex: number,
  ): boolean {
    const isLastLine = lineIndex === MAX_LINES - 1;
    const maxVolunteers = MAX_LINES * NB_ASSIGNEES_PER_LINE;
    const hasAtLeastMaxVolunteers = nbVolunteers > maxVolunteers;
    const isLastColumn = columnIndex === NB_ASSIGNEES_PER_LINE - 1;

    return hasAtLeastMaxVolunteers && isLastLine && isLastColumn;
  }

  private generateAssigneesColumns(currentLine: { text: string }[]) {
    const columnsDelta = NB_ASSIGNEES_PER_LINE - currentLine.length;
    const isColumnFull = columnsDelta === 0;

    if (isColumnFull) return currentLine;

    const lineFill = Array(columnsDelta).fill("");
    return [...currentLine, ...lineFill];
  }

  private extractHours(period: IProvidePeriod) {
    const start = formatDateWithHoursAndMinutesOnly(period.start);
    const end = formatDateWithHoursAndMinutesOnly(period.end);
    return { text: `${start} - ${end}`, style: ["period"] };
  }

  private extractLocation(location: AppointmentLocation): Content {
    const { lat, lng } = this.retrieveGeo(location.geoLocation);
    return {
      text: [
        { text: "Lieu de rendez-vous : ", style: ["details", "bold"] },
        {
          text: location.name,
          style: ["details", "link"],
          link: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
        },
      ],
      margin: [0, 0, 0, 5],
    };
  }

  private retrieveGeo(geoLocation: GeoLocation): Coordinate {
    const location = LocationFactory.create(geoLocation);
    return location.barycentre.coordinates;
  }

  private extractPeriod(period: IProvidePeriod): Content {
    const start = formatDateToHumanReadable(period.start);
    const end = formatDateToHumanReadable(period.end);
    const displayPeriod = {
      text: [
        { text: "Creneau: ", style: ["bold", "details"] },
        { text: `${start} - ${end}`, style: ["details"] },
      ],
    };
    return displayPeriod;
  }

  private extractInstructions(instructions: string): Content {
    const sanitizedInstructions = sanitizeHtml(`${instructions}<hr>`);
    return htmlToPdfMake(sanitizedInstructions, {
      window,
      defaultStyles: this.htmlToPdfDefaultStyle,
    }) as Content;
  }
}
