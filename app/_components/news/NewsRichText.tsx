import { RichText } from "@payloadcms/richtext-lexical/react";
import type { JSXConvertersFunction } from "@payloadcms/richtext-lexical/react";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";

const ALIGNS = ["left", "center", "right"] as const;
type Align = (typeof ALIGNS)[number];

const readAlign = (value: unknown): Align => (ALIGNS.find((align) => align === value) ?? "center");

// 본문 이미지를 정렬 값(왼쪽·가운데·오른쪽)에 맞는 figure로 감싼다. 정렬이 저장되지 않은 기존 이미지는 가운데다.
const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  upload: (args) => {
    const base = defaultConverters.upload;
    const image = typeof base === "function" ? base(args) : base;
    if (!image) return null;
    const { align } = (args.node.fields ?? {}) as { align?: unknown };
    return (
      <figure className="news-article__figure" data-align={readAlign(align)}>
        {image}
      </figure>
    );
  },
});

export default function NewsRichText({ data }: { data: SerializedEditorState }) {
  return <RichText data={data} converters={converters} />;
}
