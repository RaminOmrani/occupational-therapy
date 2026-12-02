import { permanentRedirect } from "next/navigation";

/** لینک کوتاه اینستاگرام (zehnesabz.com/azmoon) → آزمون آنلاین پروفایل حسی */
export default function AzmoonRedirect() {
  permanentRedirect("/tests/sensory-profile");
}
