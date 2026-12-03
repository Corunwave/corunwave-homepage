// 본문(Lexical JSON)에서 media 업로드 노드를 순서대로 뽑는 순수 함수. 서버·클라이언트가 함께 쓴다.
type LexicalNode = {
  type?: string;
  text?: string;
  relationTo?: string;
  value?: number | string | { id?: number | string; url?: string | null; alt?: string | null };
  fields?: { isThumbnail?: boolean; align?: string } | null;
  children?: LexicalNode[];
};

export type NewsContentImage = { id: number | string; url?: string | null; alt?: string | null; isThumbnail?: boolean };

export const extractContentImages = (content: unknown): NewsContentImage[] => {
  const images: NewsContentImage[] = [];
  const walk = (node: LexicalNode | undefined) => {
    if (!node) return;
    if (node.type === "upload" && node.relationTo === "media" && node.value != null) {
      const isThumbnail = node.fields?.isThumbnail === true;
      if (typeof node.value === "object") {
        if (node.value.id != null) images.push({ id: node.value.id, url: node.value.url, alt: node.value.alt, isThumbnail });
      } else {
        images.push({ id: node.value, isThumbnail });
      }
    }
    node.children?.forEach(walk);
  };
  walk((content as { root?: LexicalNode } | null | undefined)?.root);
  return images;
};

// 대표 이미지: 본문에서 '대표로 지정'한 이미지, 없으면 본문 첫 이미지.
export const pickContentThumbnail = (content: unknown) => {
  const images = extractContentImages(content);
  return (images.find((image) => image.isThumbnail) ?? images[0])?.id;
};

export const isContentEmpty = (content: unknown) => {
  const root = (content as { root?: LexicalNode } | null | undefined)?.root;
  return !root?.children?.length;
};

// 본문의 글자만 이어 붙여 앞 max자로 자른다. 블록(문단·제목·목록) 사이는 공백 하나로 합친다.
export const extractPlainText = (content: unknown, max: number) => {
  const parts: string[] = [];
  const walk = (node: LexicalNode | undefined) => {
    if (!node) return;
    if (typeof node.text === "string") parts.push(node.text);
    if (node.children?.length) {
      node.children.forEach(walk);
      parts.push(" ");
    }
  };
  walk((content as { root?: LexicalNode } | null | undefined)?.root);
  const text = parts.join("").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
};
