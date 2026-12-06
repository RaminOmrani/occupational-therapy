import { NextResponse, type NextRequest } from "next/server";

/**
 * - www. → بدون www (۳۰۱) تا آدرس canonical یکی باشد
 * - مسیرهای پنل فقط با کوکی ورود در دسترس‌اند؛ اعتبارسنجی واقعی توکن در API انجام می‌شود
 */
export function middleware(req: NextRequest) {
  const host = req.headers.get("host") ?? "";
  if (host.startsWith("www.")) {
    const url = req.nextUrl.clone();
    url.host = host.slice(4).replace(/:\d+$/, "");
    url.port = "";
    url.protocol = "https";
    return NextResponse.redirect(url, 301);
  }
  const token = req.cookies.get("ot_token")?.value;
  const { pathname } = req.nextUrl;
  // فایل‌های تأیید مالکیت دامنه (مثل اینماد) که نامشان در تنظیمات سئو ثبت شده؛ robots.txt خود سایت دست نمی‌خورد
  if (/^\/[A-Za-z0-9_.-]+\.(txt|html?)$/.test(pathname) && pathname !== "/robots.txt") {
    const url = req.nextUrl.clone();
    url.pathname = `/verify-file/${pathname.slice(1)}`;
    return NextResponse.rewrite(url);
  }
  if (pathname.startsWith("/panel") && !token) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (pathname === "/login" && token) {
    const url = req.nextUrl.clone();
    url.pathname = "/panel";
    url.search = "";
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  if (pathname.startsWith("/panel") || pathname === "/login") res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

// /api و /uploads به کار middleware (www، پنل، فایل تأیید) ربطی ندارند. محدودیت حجم بدنه درخواست
// (آپلود ویدیو) جداگانه در next.config.ts با middlewareClientMaxBodySize تنظیم شده است.
export const config = { matcher: ["/((?!api/|_next/static|_next/image|icons/|uploads/|sw.js|manifest.json|favicon.ico).*)"] };
