import type { Access, CollectionConfig, Where } from "payload";
import { hasRole, isCeoOrEditor } from "../access/roles";
import { CMS_TAGS, revalidateCms } from "../hooks/revalidate";
import { newsEditor } from "../lib/editors";
import { extractPlainText, pickContentThumbnail } from "../lib/newsContent";
import { slugify } from "../lib/slugify";
import { ATTACHMENT_GUIDE, ATTACHMENT_MAX_COUNT, IMAGE_GUIDE } from "../lib/uploadLimits";

// 로그인한 대표·에디터는 초안까지 모두 보고, 그 밖에는 "게시됨 + 게시 시각이 지난 글"만 본다.
// 게시 시각을 미래로 두면 그 시각부터 공개 목록에 나타난다(예약 게시).
const readNews: Access = ({ req: { user } }) => {
  if (hasRole(user, "ceo", "editor")) return true;
  const visible: Where = {
    and: [
      { _status: { equals: "published" } },
      { publishedAt: { less_than_equal: new Date().toISOString() } },
    ],
  };
  return visible;
};

const NEWS_SUMMARY_LENGTH = 120;

export const News: CollectionConfig = {
  slug: "news",
  labels: { singular: "소식", plural: "소식" },
  admin: {
    group: "소식",
    useAsTitle: "title",
    defaultColumns: ["title", "tag", "_status", "publishedAt", "updatedAt"],
    listSearchableFields: ["title", "slug"],
    hidden: ({ user }) => !hasRole(user, "ceo", "editor"),
    description: "소식 게시글입니다. '임시저장'은 공개되지 않고, '게시'하면 아래 게시 시각부터 공개됩니다.",
  },
  defaultSort: "-publishedAt",
  access: {
    read: readNews,
    create: isCeoOrEditor,
    update: isCeoOrEditor,
    delete: isCeoOrEditor,
  },
  versions: {
    maxPerDoc: 20,
    drafts: { autosave: { interval: 2000 } },
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && typeof data.title === "string") return { ...data, slug: slugify(data.title) };
        return data;
      },
    ],
    afterChange: [
      ({ doc }) => {
        revalidateCms(CMS_TAGS.news)();
        return doc;
      },
    ],
    afterDelete: [
      ({ doc }) => {
        revalidateCms(CMS_TAGS.news)();
        return doc;
      },
    ],
  },
  fields: [
    { name: "title", label: "제목", type: "text", required: true, maxLength: 50, admin: { description: "50자 이내로 입력합니다." } },
    {
      name: "summary",
      label: "요약",
      type: "textarea",
      admin: { hidden: true },
      hooks: {
        // 직접 쓰지 않는다. 저장할 때마다 본문 앞부분으로 채워 목록 카드와 공유 미리보기에 쓴다.
        beforeChange: [
          ({ value, siblingData }) =>
            siblingData.content ? extractPlainText(siblingData.content, NEWS_SUMMARY_LENGTH) : value,
        ],
      },
    },
    {
      name: "thumbnail",
      label: "대표 이미지",
      type: "upload",
      relationTo: "media",
      admin: {
        hidden: true,
        description: "본문에서 '대표로 지정'한 이미지가 저장 시 자동으로 들어옵니다.",
      },
      hooks: {
        // 본문에서 대표로 지정한 이미지 → 본문 첫 이미지 → (기존 소식의) 이전 값 순으로 정한다. 본문에 이미지가 없고 값도 없으면 사이트가 기본 이미지를 쓴다.
        beforeChange: [
          ({ value, siblingData }) => {
            const fromContent = siblingData.content ? pickContentThumbnail(siblingData.content) : undefined;
            return fromContent ?? value ?? null;
          },
        ],
      },
    },
    {
      name: "content",
      label: "본문",
      type: "richText",
      editor: newsEditor,
      required: true,
      admin: { description: IMAGE_GUIDE },
    },
    {
      name: "attachments",
      label: "첨부파일",
      type: "upload",
      relationTo: "news-attachments",
      hasMany: true,
      maxRows: ATTACHMENT_MAX_COUNT,
      admin: { description: `소식 상세 하단에 내려받기 목록으로 표시됩니다. 파일 첨부는 여기서만 합니다. ${ATTACHMENT_GUIDE}` },
    },
    {
      name: "tag",
      label: "태그",
      type: "select",
      required: true,
      options: [
        { label: "사내소식", value: "internal" },
        { label: "기술소식", value: "tech" },
      ],
      admin: { position: "sidebar" },
    },
    {
      name: "publishedAt",
      label: "게시 시각",
      type: "date",
      index: true,
      admin: {
        position: "sidebar",
        date: { pickerAppearance: "dayAndTime" },
        description: "'게시' 상태에서 이 시각부터 공개됩니다. 미래 시각으로 두면 예약 게시가 됩니다. 비워두면 처음 게시하는 순간으로 채워집니다.",
      },
      hooks: {
        beforeChange: [
          ({ value, siblingData }) => {
            if (value) return value;
            return siblingData._status === "published" ? new Date().toISOString() : value;
          },
        ],
      },
    },
    {
      name: "slug",
      label: "주소",
      type: "text",
      unique: true,
      index: true,
      admin: { position: "sidebar", description: "소식 상세 주소에 쓰입니다. 비워두면 제목으로 자동 생성됩니다." },
    },
  ],
};
