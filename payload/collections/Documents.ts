import type { CollectionConfig } from "payload";
import { isCeoOrEditor } from "../access/roles";
import { asciiUploadName } from "../hooks/asciiUploadName";
import { CMS_TAGS, revalidateCms } from "../hooks/revalidate";

// 버튼 3개와 순서는 고정이다. 홈 버튼 순서는 구분(slot)에서 정해지며 관리자에게는 숫자를 보여주지 않는다.
const SLOT_ORDER: Record<string, number> = { companyProfile: 0, universityPortfolio: 1, enterprisePortfolio: 2 };
const PORTFOLIO_SLOTS = ["universityPortfolio", "enterprisePortfolio"];

// 사이트 로더(`app/_lib/cms/documents.ts`)와 같은 기준: 공개면 홈, 포트폴리오 구분이면 파트너 전략.
const placementOf = (doc: { isPublished?: boolean | null; slot?: string | null }) => {
  const pages = [
    doc.isPublished ? "홈" : null,
    doc.slot && PORTFOLIO_SLOTS.includes(doc.slot) ? "파트너 전략" : null,
  ].filter(Boolean);
  return pages.length ? pages.join(" · ") : "표시 안 됨";
};

export const Documents: CollectionConfig = {
  slug: "documents",
  labels: { singular: "PDF 자료", plural: "PDF 자료실" },
  admin: {
    group: "파일",
    useAsTitle: "label",
    defaultColumns: ["label", "placement", "updatedAt"],
    description:
      "사이트의 PDF 다운로드 버튼 3개에 연결된 파일입니다. 자료를 열어 파일을 교체하면 같은 버튼에 반영됩니다.",
  },
  access: {
    read: () => true,
    // 자료 3개는 seed로 만들어 두고, 관리자는 파일과 버튼 문구만 수정한다.
    create: () => false,
    update: isCeoOrEditor,
    delete: () => false,
  },
  upload: { mimeTypes: ["application/pdf"] },
  hooks: {
    beforeOperation: [asciiUploadName],
    beforeChange: [
      ({ data, req }) => {
        const original = req.context.originalFileName;
        const next: Record<string, unknown> = { ...data, sortOrder: SLOT_ORDER[data.slot], isPublished: true };
        if (!next.downloadName && typeof original === "string") {
          return { ...next, downloadName: `${original}.pdf` };
        }
        return next;
      },
    ],
    afterChange: [
      ({ doc }) => {
        revalidateCms(CMS_TAGS.documents)();
        return doc;
      },
    ],
    afterDelete: [
      ({ doc }) => {
        revalidateCms(CMS_TAGS.documents)();
        return doc;
      },
    ],
  },
  fields: [
    {
      name: "placement",
      label: "표시되는 페이지",
      type: "text",
      virtual: true,
      admin: { readOnly: true },
      hooks: { afterRead: [({ siblingData }) => placementOf(siblingData)] },
    },
    {
      name: "label",
      label: "버튼 문구",
      type: "text",
      required: true,
      admin: { description: "버튼에 표시되는 문구" },
    },
    {
      name: "slot",
      label: "구분",
      type: "select",
      required: true,
      options: [
        { label: "회사소개서", value: "companyProfile" },
        { label: "대학 맞춤형 포트폴리오", value: "universityPortfolio" },
        { label: "기업·공공 맞춤형 포트폴리오", value: "enterprisePortfolio" },
      ],
      admin: { hidden: true },
    },
    {
      name: "downloadName",
      label: "저장될 파일명",
      type: "text",
      admin: { description: "이용자가 내려받을 때의 파일 이름(한글 가능). 비워두면 업로드한 파일명을 사용합니다." },
    },
    {
      name: "sortOrder",
      type: "number",
      defaultValue: 0,
      admin: { hidden: true },
    },
    {
      name: "isPublished",
      label: "공개",
      type: "checkbox",
      defaultValue: true,
      admin: { hidden: true },
    },
  ],
};
