import sharp from "sharp";
import type { CollectionBeforeOperationHook } from "payload";

// EXIF(촬영 위치 GPS 등)를 지운다. 방향 정보는 먼저 픽셀에 반영해 사진이 눕지 않게 한다.
export const stripImageMetadata: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if ((operation !== "create" && operation !== "update") || !req.file) return args;

  const cleaned = await sharp(req.file.data, { animated: true }).rotate().toBuffer();
  req.file.data = cleaned;
  req.file.size = cleaned.length;
  return args;
};
