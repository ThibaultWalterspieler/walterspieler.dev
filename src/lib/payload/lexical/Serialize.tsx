import { JSX } from "react";

import MediaImage from "@/components/common/media-image";
import { A, H1, H2, H3, H4, LI, P, UL } from "@/components/common/typography";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Media } from "@payload-types";

import {
  IS_BOLD,
  IS_CODE,
  IS_ITALIC,
  IS_STRIKETHROUGH,
  IS_SUBSCRIPT,
  IS_SUPERSCRIPT,
  IS_UNDERLINE,
} from "./nodeFormat";
import {
  HEADER_COLUMN,
  HEADER_ROW,
  SerializedTableCellNode,
  splitTableHead,
} from "./table";

import type {
  LinkFields,
  SerializedHeadingNode,
  SerializedLinkNode,
  SerializedListItemNode,
  SerializedListNode,
  SerializedUploadNode,
} from "@payloadcms/richtext-lexical";
import type {
  SerializedElementNode,
  SerializedLexicalNode,
  SerializedTextNode,
} from "lexical";

type Props = {
  nodes: SerializedLexicalNode[];
};

function escapeHtml(value: string) {
  const string = String(value);
  const matchHtmlRegExp = /["'&<>]/;

  if (!matchHtmlRegExp.test(string)) {
    return string;
  }

  return string.replace(/[&<>"']/g, function (str) {
    switch (str) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return str;
    }
  });
}

const SerializeLexical = async ({ nodes }: Props) => {
  return (
    <>
      {nodes?.map(async (_node, index): Promise<JSX.Element | null> => {
        if (_node.type === "text") {
          const node = _node as SerializedTextNode;
          let text = (
            <span
              dangerouslySetInnerHTML={{ __html: escapeHtml(node.text) }}
              key={index}
            />
          );
          if (node.format & IS_BOLD) {
            text = <strong key={index}>{text}</strong>;
          }
          if (node.format & IS_ITALIC) {
            text = <em key={index}>{text}</em>;
          }
          if (node.format & IS_STRIKETHROUGH) {
            text = (
              <span key={index} style={{ textDecoration: "line-through" }}>
                {text}
              </span>
            );
          }
          if (node.format & IS_UNDERLINE) {
            text = (
              <span key={index} style={{ textDecoration: "underline" }}>
                {text}
              </span>
            );
          }
          if (node.format & IS_CODE) {
            text = (
              <code
                className="bg-surface border-border rounded border px-1 py-0.5 font-mono text-[0.875em]"
                key={index}
              >
                {text}
              </code>
            );
          }
          if (node.format & IS_SUBSCRIPT) {
            text = <sub key={index}>{text}</sub>;
          }
          if (node.format & IS_SUPERSCRIPT) {
            text = <sup key={index}>{text}</sup>;
          }

          return text;
        }

        if (_node == null) {
          return null;
        }

        // NOTE: Hacky fix for
        // https://github.com/facebook/lexical/blob/d10c4e6e55261b2fdd7d1845aed46151d0f06a8c/packages/lexical-list/src/LexicalListItemNode.ts#L133
        // which does not return checked: false (only true - i.e. there is no prop for false)
        const serializedChildrenFn = (node: SerializedElementNode) => {
          if (node.children == null) {
            return null;
          } else {
            if (
              node?.type === "list" &&
              (node as SerializedListNode)?.listType === "check"
            ) {
              for (const item of node.children) {
                if ("checked" in item) {
                  if (!item?.checked) {
                    item.checked = false;
                  }
                }
              }
              return SerializeLexical({ nodes: node.children });
            } else {
              return SerializeLexical({ nodes: node.children });
            }
          }
        };

        const serializedChildren =
          "children" in _node
            ? serializedChildrenFn(_node as SerializedElementNode)
            : "";

        switch (_node.type) {
          case "linebreak": {
            return <br key={index} />;
          }
          case "paragraph": {
            return <P key={index}>{serializedChildren}</P>;
          }
          case "heading": {
            const node = _node as SerializedHeadingNode;

            type Heading = Extract<
              keyof JSX.IntrinsicElements,
              "h1" | "h2" | "h3" | "h4" | "h5"
            >;
            const Tag = node?.tag as Heading;

            // A heading gets more room above it than the 24px between
            // paragraphs, so it reads with the text it introduces.
            switch (Tag) {
              case "h1":
                return <H1 key={index}>{serializedChildren}</H1>;
              case "h2":
                return (
                  <H2 className="not-first:mt-10" key={index}>
                    {serializedChildren}
                  </H2>
                );
              case "h3":
                return (
                  <H3 className="not-first:mt-8" key={index}>
                    {serializedChildren}
                  </H3>
                );
              case "h4":
                return (
                  <H4 className="not-first:mt-6" key={index}>
                    {serializedChildren}
                  </H4>
                );
              default:
                break;
            }
          }
          case "label":
            return <P key={index}>{serializedChildren}</P>;

          case "largeBody": {
            return <P key={index}>{serializedChildren}</P>;
          }
          case "list": {
            const node = _node as SerializedListNode;

            type List = Extract<keyof JSX.IntrinsicElements, "ol" | "ul">;
            const Tag = node?.tag as List;

            switch (Tag) {
              case "ul":
                return <UL key={index}>{serializedChildren}</UL>;
              default:
                break;
            }
          }
          case "listitem": {
            const node = _node as SerializedListItemNode;

            if (node?.checked != null) {
              return (
                <LI
                  aria-checked={node.checked ? "true" : "false"}
                  className={`component--list-item-checkbox ${
                    node.checked
                      ? "component--list-item-checkbox-checked"
                      : "component--list-item-checked-unchecked"
                  }`}
                  key={index}
                  role="checkbox"
                  tabIndex={-1}
                >
                  {serializedChildren}
                </LI>
              );
            } else {
              return <LI key={index}>{serializedChildren}</LI>;
            }
          }
          case "quote": {
            // const node = _node as SerializedQuoteNode;

            return <blockquote key={index}>{serializedChildren}</blockquote>;
          }
          case "table": {
            const { head, body } = splitTableHead(
              (_node as SerializedElementNode).children,
            );

            // The margin sits outside the Table's scroll container, where it
            // can merge with the next heading's, as a paragraph's does.
            return (
              <div className="my-6" key={index}>
                <Table>
                  {head.length > 0 && (
                    <TableHeader>
                      {SerializeLexical({ nodes: head })}
                    </TableHeader>
                  )}
                  <TableBody>{SerializeLexical({ nodes: body })}</TableBody>
                </Table>
              </div>
            );
          }
          case "tablerow": {
            return <TableRow key={index}>{serializedChildren}</TableRow>;
          }
          case "tablecell": {
            const node = _node as SerializedTableCellNode;
            const span = {
              colSpan:
                node.colSpan && node.colSpan > 1 ? node.colSpan : undefined,
              rowSpan:
                node.rowSpan && node.rowSpan > 1 ? node.rowSpan : undefined,
            };
            // Prose wraps: shadcn's nowrap suits data tables, not sentences.
            // py-2 gives header cells the padding TableCell has, so rows align.
            const cellClassName =
              "py-2 align-top whitespace-normal [&>p]:leading-6";

            if (node.headerState & (HEADER_ROW | HEADER_COLUMN)) {
              return (
                <TableHead
                  className={cellClassName}
                  key={index}
                  scope={node.headerState & HEADER_ROW ? "col" : "row"}
                  {...span}
                >
                  {serializedChildren}
                </TableHead>
              );
            }

            return (
              <TableCell className={cellClassName} key={index} {...span}>
                {serializedChildren}
              </TableCell>
            );
          }
          case "link": {
            const node = _node as SerializedLinkNode;

            const fields: LinkFields = node.fields;

            if (fields.linkType === "custom") {
              const rel = fields.newTab ? "noopener noreferrer" : undefined;

              return (
                <A
                  href={escapeHtml(fields.url || "")}
                  key={index}
                  rel={rel}
                  target={fields.newTab ? "_blank" : undefined}
                >
                  {serializedChildren}
                </A>
              );
            } else {
              return <span key={index}>Internal link coming soon</span>;
            }
          }
          case "upload": {
            const node = _node as SerializedUploadNode;
            const value = node.value as Media;

            if (value.mimeType?.includes("image") && value.url) {
              return (
                <div
                  className="bg-surface m-auto my-5 flex w-fit flex-col justify-center shadow-2xl"
                  key={node.id}
                >
                  <MediaImage
                    className="rounded-t-lg object-cover lg:max-h-[550px] lg:max-w-full"
                    media={value}
                  />
                  <div className="bg-surface text-muted rounded-b px-2 py-1 text-center text-xs lg:max-w-[900px]">
                    {value.alt}
                  </div>
                </div>
              );
            }
          }

          default:
            return null;
        }
      })}
    </>
  );
};

export default SerializeLexical;
