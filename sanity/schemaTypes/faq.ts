import { defineField, defineType } from "sanity";

// Questions guests ask most. They show as a closed list on the home page, and Google reads the same text.
export const faq = defineType({
  name: "faq",
  title: "FAQ",
  type: "document",
  fields: [
    defineField({ name: "question", title: "Question", type: "localeString", validation: (r) => r.required() }),
    defineField({
      name: "answer",
      title: "Answer",
      type: "localeText",
      description: "Keep it short: 2 or 3 sentences. If the Arabic is empty, the English shows on the Arabic page.",
      validation: (r) => r.required(),
    }),
    defineField({ name: "order", title: "Order on the page", type: "number", description: "Lower numbers show first.", initialValue: 10 }),
  ],
  preview: { select: { title: "question.en", subtitle: "answer.en" } },
});
