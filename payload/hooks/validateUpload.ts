import path from "path";
import type { CollectionBeforeOperationHook } from "payload";
import { APIError } from "payload";

// 업로드 파일의 확장자·용량을 서버에서 검증한다. MIME은 브라우저가 비워 보내기도 하므로 확장자로 한 번 더 거른다.
export const validateUpload =
  ({ extensions, maxBytes }: { extensions: string[]; maxBytes: number }): CollectionBeforeOperationHook =>
  ({ args, operation, req }) => {
    if ((operation !== "create" && operation !== "update") || !req.file) return args;

    const extension = path.extname(req.file.name).slice(1).toLowerCase();
    if (!extensions.includes(extension)) {
      throw new APIError(`허용되지 않는 파일 형식입니다. (${extensions.join(", ")}만 가능)`, 400, undefined, true);
    }
    if (req.file.size > maxBytes) {
      throw new APIError(`파일 용량이 너무 큽니다. ${Math.floor(maxBytes / 1024 / 1024)}MB 이하로 올려 주세요.`, 400, undefined, true);
    }
    return args;
  };
