import { Link } from "@tanstack/react-router";

/**
 * محرّك عرض آمن لمحتوى المقالات المكتوب بصيغة Markdown مبسّطة.
 *
 * لماذا هذا بدل مكتبة تحرير/عرض جاهزة: لا توجد أي تبعية Markdown/HTML في
 * المشروع حاليًا، والمطلوب فقط مجموعة عناصر أساسية (عناوين، فقرات، تشديد،
 * قوائم، روابط، اقتباسات، صور). بدل إضافة تبعية كبيرة (محرر غني + مُعقِّم
 * HTML)، نحوّل نص Markdown مباشرة إلى عناصر React — لا يمر أي جزء من المحتوى
 * عبر dangerouslySetInnerHTML أو أي تفسير HTML خام، فسطح الحقن غير موجود
 * بالتصميم بدل الاعتماد على تعقيم لاحق.
 *
 * الروابط الداخلية (تبدأ بـ "/") تُعرض عبر <Link> من الموجّه بدل <a> عادية،
 * لتفعيل الربط الداخلي بين المقالات والخدمات والأعمال دون إعادة تحميل الصفحة.
 */

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  // ترتيب المطابقة: صورة، رابط، تشديد قوي، تشديد مائل — كل نمط يُعالج مرة واحدة لكل تمريرة.
  const pattern =
    /!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const key = `${keyPrefix}-${i++}`;
    if (match[1] !== undefined) {
      nodes.push(
        <img
          key={key}
          src={match[2]}
          alt={match[1]}
          loading="lazy"
          className="my-6 w-full rounded-2xl border border-hairline object-cover"
        />,
      );
    } else if (match[3] !== undefined) {
      const href = match[4] ?? "#";
      if (href.startsWith("/")) {
        nodes.push(
          <Link
            key={key}
            to={href}
            className="font-semibold text-primary underline underline-offset-2"
          >
            {match[3]}
          </Link>,
        );
      } else {
        nodes.push(
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary underline underline-offset-2"
          >
            {match[3]}
          </a>,
        );
      }
    } else if (match[5] !== undefined) {
      nodes.push(<strong key={key}>{match[5]}</strong>);
    } else if (match[6] !== undefined) {
      nodes.push(<em key={key}>{match[6]}</em>);
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

type Block =
  | { type: "h2" | "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "quote"; text: string }
  | { type: "ul"; items: string[] };

function parseBlocks(content: string): Block[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = (lines[i] ?? "").trim();
    if (!line) {
      i++;
      continue;
    }
    if (line.startsWith("### ")) {
      blocks.push({ type: "h3", text: line.slice(4) });
      i++;
    } else if (line.startsWith("## ") || line.startsWith("# ")) {
      blocks.push({ type: "h2", text: line.replace(/^#{1,2}\s/, "") });
      i++;
    } else if (line.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("> ")) {
        quoteLines.push((lines[i] ?? "").trim().slice(2));
        i++;
      }
      blocks.push({ type: "quote", text: quoteLines.join(" ") });
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().slice(2));
        i++;
      }
      blocks.push({ type: "ul", items });
    } else {
      const paraLines: string[] = [line];
      i++;
      while (
        i < lines.length &&
        (lines[i] ?? "").trim() &&
        !/^(#{1,3}\s|>\s|[-*]\s)/.test((lines[i] ?? "").trim())
      ) {
        paraLines.push((lines[i] ?? "").trim());
        i++;
      }
      blocks.push({ type: "p", text: paraLines.join(" ") });
    }
  }
  return blocks;
}

/** يعرض محتوى مقال مكتوب بـ Markdown مبسّط كعناصر React آمنة (بلا HTML خام). */
export function ArticleContent({ content }: { content: string }) {
  const blocks = parseBlocks(content);
  return (
    <div className="prose-article max-w-none text-base leading-loose text-navy/85">
      {blocks.map((block, idx) => {
        const key = `b-${idx}`;
        if (block.type === "h2") {
          return (
            <h2 key={key} className="mt-10 mb-4 text-2xl font-extrabold text-navy first:mt-0">
              {renderInline(block.text, key)}
            </h2>
          );
        }
        if (block.type === "h3") {
          return (
            <h3 key={key} className="mt-8 mb-3 text-xl font-bold text-navy">
              {renderInline(block.text, key)}
            </h3>
          );
        }
        if (block.type === "quote") {
          return (
            <blockquote
              key={key}
              className="my-6 border-e-4 border-primary bg-sky/40 px-5 py-4 text-navy/80 italic"
            >
              {renderInline(block.text, key)}
            </blockquote>
          );
        }
        if (block.type === "ul") {
          return (
            <ul key={key} className="my-4 list-disc space-y-2 ps-6">
              {block.items.map((item, itemIdx) => (
                <li key={`${key}-${itemIdx}`}>{renderInline(item, `${key}-${itemIdx}`)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={key} className="my-4">
            {renderInline(block.text, key)}
          </p>
        );
      })}
    </div>
  );
}
