export const APPOINTMENT_STATUSES = ["SCHEDULED", "CONFIRMED", "DONE", "CANCELLED", "NO_SHOW"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  SCHEDULED: "برنامه‌ریزی‌شده",
  CONFIRMED: "قطعی‌شده",
  DONE: "انجام‌شده",
  CANCELLED: "لغو‌شده",
  NO_SHOW: "غیبت",
};

export const LEAD_STATUSES = ["NEW", "CONTACTED", "INTERESTED", "CONVERTED", "LOST"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "جدید",
  CONTACTED: "تماس گرفته‌شده",
  INTERESTED: "علاقه‌مند",
  CONVERTED: "تبدیل به مراجع",
  LOST: "از دست رفته",
};

export const LEAD_SOURCES = ["PHONE", "WEBSITE", "INSTAGRAM", "REFERRAL", "WALK_IN", "OTHER"] as const;
export const LEAD_SOURCE_LABELS: Record<(typeof LEAD_SOURCES)[number], string> = {
  PHONE: "تماس تلفنی",
  WEBSITE: "وب‌سایت",
  INSTAGRAM: "اینستاگرام",
  REFERRAL: "معرفی",
  WALK_IN: "مراجعه حضوری",
  OTHER: "سایر",
};

export const PATIENT_STATUSES = ["ACTIVE", "DISCHARGED", "ARCHIVED"] as const;
export type PatientStatus = (typeof PATIENT_STATUSES)[number];
export const PATIENT_STATUS_LABELS: Record<PatientStatus, string> = {
  ACTIVE: "در حال درمان",
  DISCHARGED: "ترخیص‌شده",
  ARCHIVED: "بایگانی",
};

export const PAYMENT_METHODS = ["CASH", "CARD", "TRANSFER", "WALLET", "ONLINE"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "نقدی",
  CARD: "کارتخوان",
  TRANSFER: "کارت به کارت / حواله",
  WALLET: "کیف پول",
  ONLINE: "درگاه آنلاین",
};

export const INVOICE_STATUSES = ["DRAFT", "ISSUED", "PARTIAL", "PAID", "CANCELLED"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];
export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  DRAFT: "پیش‌نویس",
  ISSUED: "صادر‌شده",
  PARTIAL: "پرداخت جزئی",
  PAID: "تسویه‌شده",
  CANCELLED: "باطل‌شده",
};

export const WALLET_TX_TYPES = ["DEPOSIT", "WITHDRAW", "CHARGE", "REFUND", "GIFT", "ADJUST"] as const;
export type WalletTxType = (typeof WALLET_TX_TYPES)[number];
export const WALLET_TX_LABELS: Record<WalletTxType, string> = {
  DEPOSIT: "شارژ کیف پول",
  WITHDRAW: "برداشت",
  CHARGE: "پرداخت از کیف پول",
  REFUND: "بازگشت وجه",
  GIFT: "هدیه / اعتبار",
  ADJUST: "اصلاح حساب",
};

export const FEEDBACK_TYPES = ["COMPLAINT", "SUGGESTION", "PRAISE"] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number];
export const FEEDBACK_TYPE_LABELS: Record<FeedbackType, string> = {
  COMPLAINT: "انتقاد",
  SUGGESTION: "پیشنهاد",
  PRAISE: "تشکر",
};
export const FEEDBACK_STATUSES = ["OPEN", "REVIEWED", "RESOLVED"] as const;
export const FEEDBACK_STATUS_LABELS: Record<(typeof FEEDBACK_STATUSES)[number], string> = {
  OPEN: "جدید",
  REVIEWED: "بررسی‌شده",
  RESOLVED: "پاسخ داده‌شده",
};

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export const GENDER_LABELS: Record<(typeof GENDERS)[number], string> = {
  MALE: "مرد",
  FEMALE: "زن",
  OTHER: "سایر",
};

export const GOAL_STATUSES = ["ACTIVE", "ACHIEVED", "PAUSED", "DROPPED"] as const;
export const GOAL_STATUS_LABELS: Record<(typeof GOAL_STATUSES)[number], string> = {
  ACTIVE: "در حال پیگیری",
  ACHIEVED: "محقق‌شده",
  PAUSED: "متوقف",
  DROPPED: "منتفی",
};

/** پیش‌فرض‌های تنظیمات؛ همه از پنل مدیریت قابل تغییرند و در دیتابیس ذخیره می‌شوند */
export const DEFAULT_SETTINGS: Record<string, { value: string; group: string; label: string; description?: string; type: "text" | "number" | "boolean" | "json" | "password" | "textarea" | "select" | "image"; options?: string[]; secret?: boolean }> = {
  "clinic.name": { value: "کلینیک توان‌بخشی ذهن سبز 💚", group: "clinic", label: "نام کلینیک", type: "text" },
  "clinic.logo": { value: "/brand/logo-mark.png", group: "clinic", label: "لوگوی کلینیک", type: "image", description: "در سایت، پنل و فاکتور نمایش داده می‌شود (ترجیحاً مربع، PNG)" },
  "clinic.licenseNo": { value: "ک.د ۲۴۳۰", group: "clinic", label: "شماره نظام پزشکی / مجوز", type: "text" },
  "clinic.tagline": { value: "همراه شما در مسیر استقلال و توانمندی", group: "clinic", label: "شعار کلینیک", type: "text" },
  "clinic.phone": { value: "05138667661", group: "clinic", label: "تلفن کلینیک", type: "text" },
  "clinic.mobile": { value: "", group: "clinic", label: "موبایل / واتساپ", type: "text" },
  "clinic.address": { value: "مشهد - حاشیه خیابان معلم، نرسیده به معلم ۶۳، پلاک ۱۵۳۳، طبقه اول، واحد ۲", group: "clinic", label: "آدرس", type: "textarea" },
  "clinic.email": { value: "", group: "clinic", label: "ایمیل", type: "text" },
  "clinic.instagram": { value: "", group: "clinic", label: "اینستاگرام", type: "text" },
  "clinic.workingHours": { value: "شنبه تا پنجشنبه، ۸ صبح تا ۸ شب", group: "clinic", label: "ساعات کاری (متن)", type: "text" },
  "clinic.about": { value: "کلینیک توان‌بخشی ذهن سبز 💚 در مشهد با تیمی از درمانگران مجرب، خدمات توان‌بخشی جسمی، ذهنی و شناختی را برای کودکان و بزرگسالان ارائه می‌دهد.", group: "clinic", label: "درباره ما", type: "textarea" },
  "clinic.mapUrl": { value: "", group: "clinic", label: "لینک نقشه", type: "text" },
  "clinic.services": {
    value: JSON.stringify([
      { title: "توان‌بخشی جسمی", description: "بهبود دامنه حرکتی، قدرت عضلانی و مهارت‌های حرکتی ظریف و درشت", icon: "activity" },
      { title: "توان‌بخشی ذهنی و شناختی", description: "تقویت توجه، حافظه، حل مسئله و کارکردهای اجرایی", icon: "brain" },
      { title: "یکپارچگی حسی", description: "تنظیم پردازش حسی برای کودکان با اختلالات حسی", icon: "sparkles" },
      { title: "توانبخشی سکته و آسیب مغزی", description: "بازگشت به فعالیت‌های روزمره پس از آسیب‌های عصبی", icon: "heart-pulse" },
      { title: "مهارت‌های زندگی روزمره", description: "آموزش استقلال در فعالیت‌های روزمره زندگی (ADL)", icon: "home" },
      { title: "ارزیابی تخصصی", description: "ارزیابی جامع جسمی، ادراکی-حرکتی و شناختی", icon: "clipboard-check" },
    ]),
    group: "clinic",
    label: "خدمات (JSON)",
    type: "json",
  },
  "schedule.defaultDuration": { value: "45", group: "schedule", label: "مدت پیش‌فرض هر جلسه (دقیقه)", type: "number" },
  "schedule.startHour": { value: "8", group: "schedule", label: "ساعت شروع کار", type: "number" },
  "schedule.endHour": { value: "22", group: "schedule", label: "ساعت پایان کار", type: "number" },
  "schedule.slotMinutes": { value: "15", group: "schedule", label: "دقت زمان‌بندی (دقیقه)", type: "number" },
  "schedule.reminderHoursBefore": { value: "2", group: "schedule", label: "یادآوری پیامکی چند ساعت قبل از جلسه", type: "number" },
  "schedule.assessmentPrice": { value: "", group: "finance", label: "قیمت جلسه ارزیابی (تومان)", type: "number", description: "خالی = همان قیمت جلسه عادی. اولین نوبت هر مراجع جدید خودکار «جلسه ارزیابی» ثبت می‌شود." },
  "schedule.defaultSessionPrice": { value: "500000", group: "finance", label: "قیمت پیش‌فرض هر جلسه (تومان)", type: "number" },
  "finance.currency": { value: "تومان", group: "finance", label: "واحد پول", type: "text" },
  "finance.dueDays": { value: "7", group: "finance", label: "مهلت پرداخت صورت‌حساب (روز)", type: "number" },
  "finance.cardNumber": { value: "", group: "finance", label: "شماره کارت کلینیک (برای کارت‌به‌کارت)", type: "text", description: "به مراجعین در بخش مالی نمایش داده می‌شود" },
  "finance.cardOwner": { value: "", group: "finance", label: "نام صاحب کارت", type: "text" },
  "finance.paymentNote": { value: "پس از واریز، از بخش «اعلام پرداخت» مبلغ و شماره پیگیری را ثبت کنید تا پس از تأیید پذیرش در حساب شما منظور شود.", group: "finance", label: "راهنمای پرداخت برای مراجع", type: "textarea" },
  "crm.birthdayDaysAhead": { value: "7", group: "crm", label: "نمایش تولدهای چند روز آینده", type: "number" },
  "crm.birthdaySmsEnabled": { value: "false", group: "crm", label: "ارسال خودکار پیامک تبریک تولد", type: "boolean" },
  "sms.provider": { value: "mock", group: "sms", label: "حالت ارسال پیامک", type: "select", options: ["mock", "melipayamak-rest", "melipayamak-console"], description: "mock: بدون ارسال واقعی (فقط ثبت در لاگ). melipayamak-rest: با نام کاربری و رمز. melipayamak-console: با کلید API کنسول." },
  "sms.username": { value: "", group: "sms", label: "نام کاربری ملی‌پیامک", type: "text" },
  "sms.password": { value: "", group: "sms", label: "رمز عبور ملی‌پیامک", type: "password", secret: true },
  "sms.apiKey": { value: "", group: "sms", label: "کلید API کنسول ملی‌پیامک", type: "password", secret: true },
  "sms.from": { value: "", group: "sms", label: "شماره فرستنده", type: "text" },
  "sms.autoCancelled": { value: "true", group: "sms", label: "پیامک لغو نوبت به مراجع", type: "boolean" },
  "sms.autoReschedule": { value: "true", group: "sms", label: "پیامک «نوبت شما جابه‌جا شد» وقتی زمان نوبت قطعی تغییر کند", type: "boolean" },
  "sms.autoInvoice": { value: "false", group: "sms", label: "پیامک صدور صورت‌حساب (مبلغ و مهلت پرداخت)", type: "boolean" },
  "sms.autoWaitlist": { value: "true", group: "sms", label: "پیامک به نفر اول لیست انتظار وقتی نوبتی لغو می‌شود", type: "boolean" },
  "finance.autoDebtReminderDays": { value: "0", group: "finance", label: "یادآوری خودکار بدهی چند روز قبل از سررسید (۰ = خاموش)", type: "number", description: "هر روز ساعت ۱۰ صبح بررسی می‌شود؛ برای هر صورت‌حساب فقط یک بار ارسال می‌شود." },
  "finance.debtAlertThreshold": { value: "6000000", group: "finance", label: "سقف بدهی برای پیامک هشدار (تومان)", type: "number", description: "وقتی مانده بدهی مراجع از این مبلغ بیشتر شود، یک بار پیامک «بدهی از سقف گذشت» برایش ارسال می‌شود و به مدیر اعلان می‌رسد. ۰ = خاموش" },
  "sms.autoDebtAlert": { value: "true", group: "sms", label: "پیامک خودکار وقتی بدهی مراجع از سقف تعیین‌شده بیشتر شود", type: "boolean", description: "سقف در تنظیمات مالی تعیین می‌شود (پیش‌فرض ۶ میلیون تومان)" },
  "questionnaire.askOnNewPatient": { value: "true", group: "questionnaire", label: "برای هر مراجع جدید از منشی بپرسد «پرسشنامه پروفایل حسی ارسال شود؟»", type: "boolean" },
  "questionnaire.askOnAssessment": { value: "true", group: "questionnaire", label: "برای هر جلسه ارزیابی (اگر مراجع هنوز پرسشنامه ندارد) از منشی بپرسد", type: "boolean" },
  "screening.referTitle": { value: "نیاز به بررسی دقیق‌تر", group: "questionnaire", label: "تست سایت — عنوان پیام «نیاز به بررسی»", type: "text", description: "وقتی نمره در طبقه «بیشتر» یا «خیلی بیشتر از دیگران» باشد به والد نمایش داده می‌شود" },
  "screening.referText": { value: "کودک شما بر اساس ارزیابی انجام‌شده با پروفایل حسی، نیاز به بررسی دقیق‌تر دارد. پیشنهاد می‌کنیم برای ارزیابی کامل با کاردرمانگر کلینیک هماهنگ کنید.", group: "questionnaire", label: "تست سایت — متن پیام «نیاز به بررسی»", type: "textarea" },
  "screening.typicalTitle": { value: "مورد قابل‌توجهی دیده نشد", group: "questionnaire", label: "تست سایت — عنوان پیام نتیجه عادی", type: "text", description: "وقتی نمره در طبقه «خیلی کمتر»، «کمتر» یا «مانند اکثر کودکان» باشد" },
  "screening.typicalText": { value: "در این ارزیابی مورد قابل‌توجهی دیده نشد؛ اما اگر در ماه‌های آینده علامتی مشاهده کردید یا نگرانی شما ادامه داشت، می‌توانید ۲ تا ۳ ماه دیگر دوباره این تست را انجام دهید یا برای بررسی دقیق‌تر با کلینیک تماس بگیرید.", group: "questionnaire", label: "تست سایت — متن پیام نتیجه عادی", type: "textarea" },
  "sms.autoQuestionnaire": { value: "true", group: "sms", label: "پیامک «پرسشنامه برای شما فعال شد» هنگام ارسال پرسشنامه به مراجع", type: "boolean" },
  "sms.autoScreening": { value: "true", group: "sms", label: "پیامک نتیجه غربالگری سایت (پروفایل حسی) به والد", type: "boolean", description: "دو الگو: «نیاز به بررسی دقیق‌تر» و «مورد قابل‌توجهی دیده نشد»؛ تا کد الگوی ملی‌پیامک ثبت نشود ارسال نمی‌شود" },
  "sms.autoNoShow": { value: "false", group: "sms", label: "پیامک پیگیری غیبت (وقتی نوبتی «غیبت» ثبت شود)", type: "boolean" },
  "sms.autoBookingReceived": { value: "true", group: "sms", label: "پیامک «درخواست شما ثبت شد» برای رزرو آنلاین", type: "boolean" },
  "sms.usePatterns": { value: "true", group: "sms", label: "ارسال با الگوهای تأییدشده (خدماتی)", type: "boolean", description: "الگوهایی که «کد الگو» دارند از طریق سرویس الگوی ملی‌پیامک ارسال می‌شوند." },
  "sms.sharedLine": { value: "true", group: "sms", label: "خط خدماتی اشتراکی (فقط الگو)", type: "boolean", description: "اگر فعال باشد، ارسال متن آزاد انجام نمی‌شود و هر الگو باید «کد الگو» داشته باشد. برای خط اختصاصی غیرفعال کنید." },
  "sms.signature": { value: "کلینیک توان‌بخشی ذهن سبز 💚", group: "sms", label: "امضای انتهای پیامک‌ها", type: "text" },
  "sms.autoOnFix": { value: "false", group: "sms", label: "ارسال خودکار پیامک هنگام قطعی‌شدن برنامه", type: "boolean" },
  "sms.autoReminder": { value: "true", group: "sms", label: "ارسال خودکار یادآوری قبل از جلسه", type: "boolean" },
  "sms.autoWelcome": { value: "true", group: "sms", label: "ارسال پیامک خوش‌آمد به مراجع جدید", type: "boolean" },
  "security.otpTtlMinutes": { value: "5", group: "security", label: "اعتبار کد یکبارمصرف (دقیقه)", type: "number" },
  "security.sessionDays": { value: "14", group: "security", label: "مدت اعتبار ورود (روز)", type: "number" },
  "clinic.city": { value: "مشهد", group: "clinic", label: "شهر", type: "text", description: "در عنوان صفحه‌ها و داده ساختاریافته گوگل استفاده می‌شود" },
  "clinic.postalCode": { value: "", group: "clinic", label: "کد پستی", type: "text" },
  "clinic.geoLat": { value: "", group: "clinic", label: "عرض جغرافیایی (Latitude)", type: "text", description: "از گوگل‌مپ: روی محل کلیک راست ← عدد اول. مثلاً 36.3105" },
  "clinic.geoLng": { value: "", group: "clinic", label: "طول جغرافیایی (Longitude)", type: "text", description: "عدد دوم در گوگل‌مپ. مثلاً 59.5989" },
  "clinic.openDays": { value: "شنبه,یکشنبه,دوشنبه,سه‌شنبه,چهارشنبه,پنجشنبه", group: "clinic", label: "روزهای کاری (با ویرگول)", type: "text", description: "برای ساعت کاری ساختاریافته گوگل؛ ساعت شروع و پایان از تنظیمات نوبت‌دهی خوانده می‌شود" },
  "seo.homeTitle": { value: "کلینیک کاردرمانی و توان‌بخشی ذهن سبز مشهد", group: "seo", label: "عنوان صفحه اصلی (title)", type: "text", description: "حداکثر حدود ۶۰ حرف؛ کلیدواژه‌های اصلی: کلینیک کاردرمانی مشهد، کلینیک توان‌بخشی مشهد، ذهن سبز" },
  "seo.homeDescription": { value: "کلینیک ذهن سبز؛ مرکز کاردرمانی و توان‌بخشی کودکان و بزرگسالان در مشهد. ارزیابی تخصصی، برنامه درمانی شخصی، یکپارچگی حسی، توان‌بخشی شناختی و سکته مغزی. رزرو نوبت آنلاین.", group: "seo", label: "توضیح صفحه اصلی (meta description)", type: "textarea", description: "حداکثر حدود ۱۶۰ حرف" },
  "seo.keywords": { value: "کلینیک کاردرمانی مشهد, کلینیک توان بخشی مشهد, کلینیک ذهن سبز, ذهن سبز, کاردرمانی مشهد, توانبخشی مشهد, عقیل شجاعی", group: "seo", label: "کلیدواژه‌ها (با ویرگول)", type: "textarea", description: "برای متا کیوردز و راهنمای نوشتن عنوان‌ها" },
  "seo.googleVerification": { value: "", group: "seo", label: "کد تأیید Google Search Console", type: "text", description: "فقط مقدار content از تگ google-site-verification" },
  "seo.verificationMeta": { value: "", group: "seo", label: "متاتگ تأیید مالکیت سایت (اینماد و ...)", type: "textarea", description: "روش «افزودن متاتگ» اینماد: متاتگی را که اینماد داده کامل کپی کنید و اینجا بچسبانید (هر متاتگ در یک خط)، مثل <meta name=\"enamad\" content=\"123456\" />. بعد از ذخیره، یک دقیقه صبر کنید و در اینماد «تأیید متاتگ» را بزنید." },
  "seo.verificationFiles": { value: "", group: "seo", label: "فایل تأیید مالکیت سایت (روش بارگذاری فایل)", type: "textarea", description: "روش «بارگذاری فایل» اینماد: فقط نام فایلی را که اینماد داده بنویسید (مثلاً 123456.txt). سایت آن فایل را در آدرس اصلی دامنه نشان می‌دهد. اگر محتوای خاصی خواسته شده، بعد از نام فایل علامت | و محتوا را بنویسید. هر فایل در یک خط." },
  "public.enamadCode": { value: "", group: "public", label: "کد نماد اعتماد الکترونیکی (اینماد)", type: "textarea", description: "بعد از صدور اینماد، کد HTML نماد را از پنل اینماد کامل کپی کنید و اینجا بچسبانید تا نماد در پایین همه صفحات سایت نمایش داده شود." },
  "seo.bingVerification": { value: "", group: "seo", label: "کد تأیید Bing Webmaster", type: "text", description: "مقدار content از تگ msvalidate.01" },
  "seo.servicesTitle": { value: "خدمات کاردرمانی و توان‌بخشی", group: "seo", label: "عنوان بخش خدمات", type: "text" },
  "public.showTherapists": { value: "true", group: "public", label: "نمایش درمانگران در سایت", type: "boolean" },
  "public.heroTitle": { value: "ذهنی سبز، زندگی‌ای توانمند", group: "public", label: "عنوان اصلی صفحه نخست", type: "text" },
  "site.baseUrl": { value: "http://localhost:3000", group: "public", label: "آدرس سایت (برای لینک پیامک‌ها و بازگشت از درگاه)", type: "text", description: "مثال: https://zehnesabz.ir" },
  "booking.enabled": { value: "true", group: "booking", label: "نوبت‌دهی آنلاین از سایت", type: "boolean" },
  "booking.daysAhead": { value: "14", group: "booking", label: "تا چند روز آینده قابل رزرو باشد", type: "number" },
  "booking.autoSms": { value: "true", group: "booking", label: "پیامک به مراجع پس از تأیید درخواست", type: "boolean" },
  "payment.provider": { value: "off", group: "payment", label: "درگاه پرداخت آنلاین", type: "select", options: ["off", "zibal", "zarinpal"], description: "zibal = زیبال، zarinpal = زرین‌پال، off = خاموش. بعد از انتخاب، مرچنت همان درگاه را وارد کنید و حالت آزمایشی را خاموش کنید." },
  "payment.zibalMerchant": { value: "", group: "payment", label: "مرچنت زیبال (کد مرچنت درگاه)", type: "password", secret: true, description: "در پنل زیبال: درگاه‌ها ← کلینیک ← «کد مرچنت» (دکمه کپی). در حالت آزمایشی لازم نیست." },
  "public.zibalTrust": { value: "false", group: "public", label: "نمایش نشان اعتماد زیبال در پایین سایت", type: "boolean" },
  "payment.merchantId": { value: "", group: "payment", label: "مرچنت آی‌دی زرین‌پال", type: "password", secret: true },
  "payment.sandbox": { value: "true", group: "payment", label: "حالت آزمایشی درگاه (بدون پول واقعی)", type: "boolean", description: "برای تست روشن بماند؛ برای دریافت پول واقعی خاموش کنید." },
  "payment.minAmount": { value: "10000", group: "payment", label: "حداقل مبلغ پرداخت آنلاین (تومان)", type: "number" },
  "survey.enabled": { value: "true", group: "crm", label: "رضایت‌سنجی خودکار پیامکی", type: "boolean" },
  "survey.everySessions": { value: "5", group: "crm", label: "هر چند جلسه یک‌بار رضایت‌سنجی ارسال شود", type: "number" },
  "consent.required": { value: "true", group: "consent", label: "دریافت رضایت‌نامه از مراجعین جدید الزامی باشد", type: "boolean" },
  "consent.title": { value: "رضایت‌نامه آگاهانه درمان", group: "consent", label: "عنوان رضایت‌نامه", type: "text" },
  "consent.text": { value: "اینجانب با آگاهی کامل از روند درمان توان‌بخشی، اهداف، مدت و هزینه‌های آن، رضایت خود را برای شروع و ادامه درمان در کلینیک اعلام می‌دارم.\nمتعهد می‌شوم در جلسات به‌موقع حاضر شوم و در صورت لغو، حداقل ۲۴ ساعت قبل اطلاع دهم.\nاطلاعات پرونده محرمانه است و فقط در اختیار تیم درمان قرار می‌گیرد.", group: "consent", label: "متن رضایت‌نامه", type: "textarea", description: "با تغییر متن، مراجعین باید نسخه جدید را دوباره امضا کنند." },
  "app.apkUrl": { value: "", group: "app", label: "لینک دانلود فایل APK اندروید", type: "text", description: "اگر با PWABuilder فایل اندروید ساختید، لینکش را اینجا بگذارید تا در صفحه «نصب اپلیکیشن» نمایش داده شود." },
  "app.storeUrl": { value: "", group: "app", label: "لینک اپ در بازار / مایکت / گوگل‌پلی", type: "text" },
  "app.assetlinks": { value: "", group: "app", label: "assetlinks.json (تأیید مالکیت دامنه برای اپ اندروید)", type: "textarea", description: "محتوای فایلی که PWABuilder می‌دهد را عیناً اینجا بگذارید؛ در آدرس /.well-known/assetlinks.json منتشر می‌شود." },
  "backup.enabled": { value: "true", group: "security", label: "بکاپ خودکار روزانه دیتابیس (۳ بامداد)", type: "boolean" },
  "backup.keep": { value: "14", group: "security", label: "تعداد نسخه‌های بکاپ نگه‌داری‌شده", type: "number" },
  "public.mediaTitle": { value: "رسانه ذهن سبز", group: "public", label: "نام بخش محتوا (مقاله، ویدیو، پادکست، کتاب)", type: "text", description: "در منوی سایت و صفحه محتوا نمایش داده می‌شود" },
  "public.mediaSubtitle": { value: "مقاله، ویدیو، پادکست و کتاب؛ از تیم درمانگران و منابع معتبر", group: "public", label: "زیرعنوان بخش محتوا", type: "text" },
  "public.stats.enabled": { value: "true", group: "public", label: "نمایش نوار آمار و افتخارات در سایت", type: "boolean" },
  "public.stats.years": { value: "", group: "public", label: "سال‌های تجربه", type: "number", description: "خالی = نمایش داده نمی‌شود" },
  "public.stats.patients": { value: "", group: "public", label: "تعداد مراجعین", type: "number", description: "خالی = خودکار از تعداد پرونده‌ها" },
  "public.stats.sessions": { value: "", group: "public", label: "تعداد جلسات درمانی", type: "number", description: "خالی = خودکار از جلسات انجام‌شده" },
  "public.stats.satisfaction": { value: "", group: "public", label: "درصد رضایت مراجعین", type: "number", description: "خالی = خودکار از امتیاز نظرسنجی‌ها" },
  "public.stats.therapists": { value: "", group: "public", label: "تعداد درمانگران", type: "number", description: "خالی = خودکار از درمانگران فعال" },
  "public.stats.extraLabel": { value: "", group: "public", label: "آمار دلخواه: عنوان", type: "text", description: "مثلاً «کارگاه آموزشی برگزارشده»" },
  "public.stats.extraValue": { value: "", group: "public", label: "آمار دلخواه: مقدار", type: "text" },
  "public.heroSubtitle": { value: "کلینیک تخصصی توان‌بخشی کودکان و بزرگسالان؛ ارزیابی دقیق، برنامه درمانی شخصی و پیگیری مستمر پیشرفت", group: "public", label: "زیرعنوان صفحه نخست", type: "textarea" },
};
