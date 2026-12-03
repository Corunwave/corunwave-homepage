// 소식 업로드 한도·허용 형식. 관리자 안내 문구와 서버 검증이 같은 값을 쓴다.
// Vercel 함수 요청 본문 한도(약 4.5MB) 때문에 서버 경유 업로드는 4MB가 상한이다.
// S3 clientUploads(브라우저→Supabase 직접)를 스테이징에서 검증하면 IMAGE 10MB·ATTACHMENT 20MB로 올린다.
export const MB = 1024 * 1024;

export const IMAGE_MAX_BYTES = 4 * MB;
export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "avif"];

export const ATTACHMENT_MAX_BYTES = 4 * MB;
export const ATTACHMENT_MAX_COUNT = 10;
export const ATTACHMENT_EXTENSIONS = ["pdf", "hwp", "hwpx", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "zip"];

export const IMAGE_GUIDE = `이미지: ${IMAGE_EXTENSIONS.join(", ")} · 파일당 ${IMAGE_MAX_BYTES / MB}MB 이하`;
export const ATTACHMENT_GUIDE = `파일: ${ATTACHMENT_EXTENSIONS.join(", ")} · 파일당 ${ATTACHMENT_MAX_BYTES / MB}MB 이하, 최대 ${ATTACHMENT_MAX_COUNT}개`;
