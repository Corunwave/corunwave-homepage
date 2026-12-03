import {
  AlignFeature,
  BlockquoteFeature,
  BoldFeature,
  FixedToolbarFeature,
  HeadingFeature,
  HorizontalRuleFeature,
  IndentFeature,
  InlineToolbarFeature,
  ItalicFeature,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  StrikethroughFeature,
  UnderlineFeature,
  EXPERIMENTAL_TableFeature,
  UnorderedListFeature,
  lexicalEditor,
} from "@payloadcms/richtext-lexical";
import { NewsImageFeature } from "./newsImageFeature";

/*
 * 소식 본문 에디터. 굵게·기울임·밑줄·목록·링크·인용·구분선과 표·정렬·들여쓰기와 이미지 삽입만 허용한다(파일은 별도 첨부파일 필드).
 * 글자 크기·색·글꼴은 일부러 넣지 않는다(디자인은 코드의 타이포 토큰이 담당).
 */
export const newsEditor = lexicalEditor({
  features: [
    ParagraphFeature(),
    HeadingFeature({ enabledHeadingSizes: ["h2", "h3"] }),
    BoldFeature(),
    ItalicFeature(),
    UnderlineFeature(),
    StrikethroughFeature(),
    UnorderedListFeature(),
    OrderedListFeature(),
    BlockquoteFeature(),
    HorizontalRuleFeature(),
    LinkFeature(),
    AlignFeature(),
    IndentFeature(),
    EXPERIMENTAL_TableFeature(),
    NewsImageFeature({
      collections: {
        media: {
          fields: [
            {
              name: "isThumbnail",
              label: "대표 이미지로 지정",
              type: "checkbox",
              defaultValue: false,
              admin: { description: "소식 목록 카드와 공유 미리보기에 쓰입니다. 여러 장을 지정하면 가장 위의 이미지가 쓰입니다." },
            },
            {
              name: "align",
              label: "정렬",
              type: "select",
              defaultValue: "center",
              options: [
                { label: "왼쪽", value: "left" },
                { label: "가운데", value: "center" },
                { label: "오른쪽", value: "right" },
              ],
            },
          ],
        },
      },
    }),
    FixedToolbarFeature(),
    InlineToolbarFeature(),
  ],
});
