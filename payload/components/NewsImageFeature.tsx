"use client";

import {
  $createUploadNode,
  UploadFeatureClient,
  toolbarFeatureButtonsGroupWithItems,
} from "@payloadcms/richtext-lexical/client";
import {
  $createRangeSelection,
  $getPreviousSelection,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $setSelection,
  COMMAND_PRIORITY_HIGH,
  DROP_COMMAND,
  PASTE_COMMAND,
  createCommand,
} from "@payloadcms/richtext-lexical/lexical";
import { useLexicalComposerContext } from "@payloadcms/richtext-lexical/lexical/react/LexicalComposerContext";
import { $insertNodeToNearestRoot, mergeRegister } from "@payloadcms/richtext-lexical/lexical/utils";
import { toast, useConfig } from "@payloadcms/ui";
import { useEffect } from "react";
import {
  ATTACHMENT_GUIDE,
  IMAGE_EXTENSIONS,
  IMAGE_GUIDE,
  IMAGE_MAX_BYTES,
  IMAGE_MIME_TYPES,
  MB,
} from "../lib/uploadLimits";

/*
 * 소식 본문 이미지: 붙여넣기·끌어다 놓기·툴바 버튼 모두 팝업 없이 바로 올려 본문에 넣는다.
 * Payload 기본 업로드 기능은 파일마다 '일괄 업로드' 창이나 이미지 목록 창을 띄우므로, 같은 노드를 쓰되 그 입구만 바꾼다.
 */
const OPEN_IMAGE_PICKER = createCommand<void>("OPEN_NEWS_IMAGE_PICKER");

const IMAGE_ACCEPT = IMAGE_EXTENSIONS.map((extension) => `.${extension}`).join(",");

const extensionOf = (file: File) => file.name.split(".").pop()?.toLowerCase() ?? "";
const looksLikeImage = (file: File) => file.type.startsWith("image/") || IMAGE_EXTENSIONS.includes(extensionOf(file));

const newNodeId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 24);

const checkImage = (file: File) => {
  if (!IMAGE_EXTENSIONS.includes(extensionOf(file)) || (file.type && !IMAGE_MIME_TYPES.includes(file.type))) {
    return `'${file.name}'은(는) 올릴 수 없는 형식입니다. (${IMAGE_EXTENSIONS.join(", ")}만 가능)`;
  }
  if (file.size > IMAGE_MAX_BYTES) {
    return `'${file.name}'은(는) 용량이 큽니다. ${IMAGE_MAX_BYTES / MB}MB 이하로 올려 주세요.`;
  }
  return null;
};

// 붙여넣은 내용이 이미지 하나뿐인지(글자 없이 <img>만 있는지) 본다. 글이 섞인 붙여넣기(워드 등)는 건드리지 않는다.
const isImageOnlyPaste = (clipboard: DataTransfer) => {
  const html = clipboard.getData("text/html");
  if (!html) return !clipboard.getData("text/plain");
  return new DOMParser().parseFromString(html, "text/html").body.textContent?.trim() === "";
};

const NewsImagePlugin = () => {
  const [editor] = useLexicalComposerContext();
  const { config } = useConfig();
  const endpoint = `${config.serverURL ?? ""}${config.routes.api}/media`;

  useEffect(() => {
    const upload = async (file: File): Promise<number | string | null> => {
      const toastId = toast.loading(`'${file.name}' 올리는 중…`);
      try {
        const body = new FormData();
        body.append("file", file);
        body.append("_payload", JSON.stringify({ alt: "" }));
        const response = await fetch(endpoint, { method: "POST", body, credentials: "include" });
        const result = (await response.json().catch(() => null)) as {
          doc?: { id: number | string };
          errors?: { message?: string }[];
        } | null;
        if (!response.ok || !result?.doc) {
          throw new Error(result?.errors?.[0]?.message ?? "이미지를 올리지 못했습니다.");
        }
        toast.success("이미지를 넣었습니다.", { id: toastId });
        return result.doc.id;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "이미지를 올리지 못했습니다.", { id: toastId });
        return null;
      }
    };

    const insert = (mediaId: number | string) => {
      editor.update(() => {
        const selection = $getSelection() ?? $getPreviousSelection();
        if (!$isRangeSelection(selection)) return;
        const node = $createUploadNode({
          data: {
            id: newNodeId(),
            fields: { isThumbnail: false, align: "center" },
            relationTo: "media",
            value: mediaId,
          },
        });
        const focusNode = selection.focus.getNode();
        $insertNodeToNearestRoot(node);
        if ($isParagraphNode(focusNode) && !focusNode.__first) focusNode.remove();
      });
    };

    const handleFiles = async (files: File[]) => {
      for (const file of files) {
        const problem = checkImage(file);
        if (problem) {
          toast.error(problem);
          continue;
        }
        const mediaId = await upload(file);
        if (mediaId != null) insert(mediaId);
      }
    };

    const openPicker = () => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = IMAGE_ACCEPT;
      input.multiple = true;
      input.onchange = () => void handleFiles(Array.from(input.files ?? []));
      input.click();
    };

    return mergeRegister(
      editor.registerCommand(
        OPEN_IMAGE_PICKER,
        () => {
          openPicker();
          return true;
        },
        COMMAND_PRIORITY_HIGH,
      ),
      editor.registerCommand(
        PASTE_COMMAND,
        (event) => {
          if (!(event instanceof ClipboardEvent) || !event.clipboardData) return false;
          const images = Array.from(event.clipboardData.files).filter(looksLikeImage);
          if (!images.length || !isImageOnlyPaste(event.clipboardData)) return false;
          event.preventDefault();
          void handleFiles(images);
          return true;
        },
        COMMAND_PRIORITY_HIGH,
      ),
      editor.registerCommand(
        DROP_COMMAND,
        (event) => {
          const files = Array.from(event.dataTransfer?.files ?? []);
          if (!files.length) return false;
          event.preventDefault();
          event.stopPropagation();

          // 문서 파일은 본문에 넣지 않는다. 하단 '첨부파일'에서만 올린다.
          const images = files.filter(looksLikeImage);
          if (images.length < files.length) toast.error(`파일은 본문에 넣을 수 없습니다. 아래 '첨부파일'에서 올려 주세요. (${ATTACHMENT_GUIDE})`);
          if (!images.length) return true;

          // 놓은 자리에 이미지가 들어가도록 커서를 옮겨 둔다.
          const range = document.caretRangeFromPoint?.(event.clientX, event.clientY);
          if (range) {
            editor.update(() => {
              const selection = $createRangeSelection();
              selection.applyDOMRange(range);
              $setSelection(selection);
            });
          }
          void handleFiles(images);
          return true;
        },
        COMMAND_PRIORITY_HIGH,
      ),
    );
  }, [editor, endpoint]);

  return null;
};

const ImageButton = () => (
  <span title={IMAGE_GUIDE}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
      <circle cx="7" cy="8" r="1.5" />
      <path d="M3 15l4.5-4.5 3 3L13 11l4 4" />
    </svg>
  </span>
);

// 기본 업로드 기능에서 노드·본문 입력 처리는 그대로 두고, 팝업을 띄우는 툴바·슬래시 메뉴 항목과 붙여넣기·드롭 입구만 바꾼다.
export const NewsImageFeatureClient: typeof UploadFeatureClient = (props) => {
  const provider = UploadFeatureClient(props);
  const base = provider.feature;
  return {
    ...provider,
    feature: (args) => {
      const feature = typeof base === "function" ? base(args) : base;
      return {
        ...feature,
        plugins: [...(feature.plugins ?? []), { Component: NewsImagePlugin, position: "normal" }],
        slashMenu: undefined,
        toolbarFixed: {
          groups: [
            toolbarFeatureButtonsGroupWithItems([
              {
                ChildComponent: ImageButton,
                key: "newsImage",
                label: "이미지",
                onSelect: ({ editor }) => {
                  editor.dispatchCommand(OPEN_IMAGE_PICKER, undefined);
                },
                order: 1,
              },
            ]),
          ],
        },
      };
    },
  };
};
