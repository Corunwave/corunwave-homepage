import { UploadFeature } from "@payloadcms/richtext-lexical";

type UploadFeatureProps = Parameters<typeof UploadFeature>[0];

// UploadFeature와 같은 노드·검증을 쓰되, 관리자 화면 쪽 기능만 NewsImageFeatureClient로 바꾼다.
export const NewsImageFeature = (props: UploadFeatureProps) => {
  const provider = UploadFeature(props);
  const base = provider.feature;
  return {
    ...provider,
    feature: async (args: Parameters<Extract<typeof base, (...a: never[]) => unknown>>[0]) => {
      const feature = typeof base === "function" ? await base(args) : base;
      return { ...feature, ClientFeature: "/payload/components/NewsImageFeature#NewsImageFeatureClient" };
    },
  };
};
