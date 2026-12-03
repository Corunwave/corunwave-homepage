"use client";

import { useTheme } from "@payloadcms/ui";

// 관리자 로그인 화면 등에 표시되는 로고. 다크 테마에서는 흰색 로고로 바꾼다. 크기는 속성으로 지정한다(style prop 금지).
export function AdminLogo() {
  const { theme } = useTheme();
  const src =
    theme === "dark" ? "/images/logos/corunwave-ko-en-white.png" : "/images/logos/corunwave-ko-en-color.png";

  return (
    // eslint-disable-next-line @next/next/no-img-element -- 관리자 전용 로고라 최적화가 필요 없다
    <img src={src} alt="코런웨이브" width={240} height={80} />
  );
}
