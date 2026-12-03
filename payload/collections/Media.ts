import type { CollectionConfig } from "payload";
import { isCeo, isCeoOrEditor } from "../access/roles";
import { asciiUploadName } from "../hooks/asciiUploadName";
import { stripImageMetadata } from "../hooks/stripImageMetadata";
import { validateUpload } from "../hooks/validateUpload";
import { IMAGE_EXTENSIONS, IMAGE_GUIDE, IMAGE_MAX_BYTES, IMAGE_MIME_TYPES } from "../lib/uploadLimits";

// 대체 텍스트를 비워 올린 이미지(붙여넣기·드롭)는 파일 이름으로 채운다.
const fallbackAlt = (original: unknown) => {
  const name = typeof original === "string" ? original.trim() : "";
  return !name || /^(pasted-image|image)$/i.test(name) ? "소식 이미지" : name;
};

export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "이미지", plural: "이미지" },
  admin: { group: "파일", useAsTitle: "alt", description: IMAGE_GUIDE },
  access: {
    read: () => true,
    create: isCeoOrEditor,
    update: isCeoOrEditor,
    delete: isCeo,
  },
  upload: {
    mimeTypes: IMAGE_MIME_TYPES,
    focalPoint: false,
    crop: false,
  },
  hooks: {
    beforeOperation: [validateUpload({ extensions: IMAGE_EXTENSIONS, maxBytes: IMAGE_MAX_BYTES }), stripImageMetadata, asciiUploadName],
    beforeValidate: [
      ({ data, operation, req }) => {
        if (operation === "create" && data && !data.alt) return { ...data, alt: fallbackAlt(req.context.originalFileName) };
        return data;
      },
    ],
  },
  fields: [
    {
      name: "alt",
      label: "대체 텍스트",
      type: "text",
      admin: { description: "이미지를 보지 못하는 이용자와 검색엔진을 위한 설명입니다. 비워 올리면 파일 이름으로 채워지며 나중에 고칠 수 있습니다." },
    },
  ],
};
