import { Block } from "payload";

import { validateSourceUrl } from "@/lib/sources";

export const SourcesBlock: Block = {
  slug: "Sources",
  labels: { singular: "Sources", plural: "Sources" },
  fields: [
    {
      name: "heading",
      type: "text",
      required: true,
      localized: true,
      defaultValue: "Sources",
    },
    {
      name: "sources",
      type: "array",
      required: true,
      minRows: 1,
      labels: { singular: "Source", plural: "Sources" },
      admin: { initCollapsed: false },
      fields: [
        { name: "title", type: "text", required: true, localized: true },
        {
          name: "url",
          type: "text",
          required: true,
          validate: validateSourceUrl,
        },
        {
          type: "row",
          fields: [
            {
              name: "publisher",
              type: "text",
              admin: {
                description: 'Who published it, e.g. "Oxc blog".',
                width: "50%",
              },
            },
            {
              name: "date",
              type: "date",
              admin: {
                date: { pickerAppearance: "dayOnly" },
                description: "When it was published.",
                width: "50%",
              },
            },
          ],
        },
      ],
    },
  ],
};
