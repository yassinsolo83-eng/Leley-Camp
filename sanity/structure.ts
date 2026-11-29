import type { StructureResolver } from "sanity/structure";
import { CabinBlockedCalendar } from "./components/CabinBlockedCalendar";

const singleton = (S: Parameters<StructureResolver>[0], id: string, title: string) =>
  S.listItem().id(id).title(title).child(S.document().schemaType(id).documentId(id).title(title));

const orderedList = (S: Parameters<StructureResolver>[0], type: string, title: string) =>
  S.documentTypeListItem(type).title(title).child(
    S.documentTypeList(type).title(title).defaultOrdering([{ field: "order", direction: "asc" }])
  );

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Leley Camp")
    .items([
      S.listItem().title("Booking requests").id("inquiries").child(
        S.list().title("Booking requests").items([
          S.listItem().title("New").id("new").child(
            S.documentList().title("New requests").schemaType("inquiry").filter('_type == "inquiry" && status == "new"')
              .defaultOrdering([{ field: "submittedAt", direction: "desc" }])),
          S.listItem().title("All requests").id("all").child(
            S.documentList().title("All requests").schemaType("inquiry").filter('_type == "inquiry"')
              .defaultOrdering([{ field: "submittedAt", direction: "desc" }])),
        ])
      ),
      S.listItem().title("Offers").id("offers").child(
        S.documentTypeList("offer").title("Offers")
          .defaultOrdering([{ field: "order", direction: "asc" }])
      ),
      S.listItem().title("Promo codes").id("promoCodes").child(
        S.documentTypeList("promoCode").title("Promo codes")
          .defaultOrdering([{ field: "_createdAt", direction: "desc" }])
      ),
      S.listItem().title("Customers").id("customers").child(
        S.documentTypeList("customer").title("Customers")
          .defaultOrdering([{ field: "lastBookingAt", direction: "desc" }])
      ),
      S.listItem().title("Blocked dates").id("blockedDates").child(
        S.documentTypeList("cabin").title("Blocked dates — pick a cabin")
          .defaultOrdering([{ field: "order", direction: "asc" }])
          .child((cabinId) =>
            S.component(CabinBlockedCalendar).id(`blocked-${cabinId}`).title("Blocked dates").options({ cabinId })
          )
      ),
      S.divider(),
      singleton(S, "menu", "Menu"),
      singleton(S, "homePage", "Home page"),
      singleton(S, "pages", "Other pages"),
      singleton(S, "legalPages", "Privacy & Terms"),
      orderedList(S, "cabin", "Cabins"),
      orderedList(S, "pricePlan", "Prices"),
      orderedList(S, "activity", "Activities"),
      orderedList(S, "review", "Reviews"),
      S.divider(),
      singleton(S, "siteSettings", "Site settings"),
      singleton(S, "interfaceText", "Interface text"),
      singleton(S, "visitorCounter", "Visitor counter"),
      S.divider(),
      S.listItem().title("Finance (P&L)").id("finance").child(
        S.list().title("Finance (P&L)").items([
          singleton(S, "pnlSettings", "P&L settings"),
          S.documentTypeListItem("pnlYear").title("P&L years"),
        ])
      ),
    ]);
