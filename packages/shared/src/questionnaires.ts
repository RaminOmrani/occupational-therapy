/**
 * پرسشنامه‌هایی که مراجع یا والد او خودش تکمیل می‌کند.
 * فعلاً: آزمون پروفایل حسی ۲ (نسخه کودک، تکمیل توسط والد/مراقب) طبق فرم کاغذی کلینیک.
 * نمره هر سؤال ۰ تا ۵ است؛ جمع هر حوزه و هر ربع (جستجوگری، اجتناب، حساسیت، ثبت حسی) خودکار محاسبه می‌شود.
 * هر جمع با جدول نمرات برش کلینیک (فایل Less than others) در یکی از ۵ طبقه «خیلی کمتر از دیگران» تا
 * «خیلی بیشتر از دیگران» قرار می‌گیرد؛ این مقایسه با همسالان است، نه تشخیص. تفسیر نهایی با کاردرمانگر است.
 */

export const QUESTIONNAIRE_TYPES = ["SENSORY_PROFILE_2", "SENSORY_PROFILE_2_VISUAL"] as const;
export type QuestionnaireType = (typeof QUESTIONNAIRE_TYPES)[number];

export interface QuestionnaireItem {
  no: number;
  text: string;
  /** در جمع نمره خام حوزه حساب نمی‌شود (ستاره‌دار در فرم اصلی)؛ فقط در ربع خودش حساب می‌شود */
  notInSection?: boolean;
}
export interface QuestionnaireSection {
  key: string;
  title: string;
  items: QuestionnaireItem[];
}
export interface QuestionnaireQuadrant {
  key: string;
  title: string;
  description: string;
  items: number[];
}
export interface QuestionnaireDef {
  type: QuestionnaireType;
  title: string;
  shortTitle: string;
  slug: string;
  intro: string;
  respondentHint: string;
  scale: { value: number; label: string; hint: string }[];
  sections: QuestionnaireSection[];
  quadrants: QuestionnaireQuadrant[];
  /** حد بالای هر طبقه برای هر حوزه/ربع: [خیلی کمتر، کمتر، مانند اکثر، بیشتر، خیلی بیشتر]؛ ۱- یعنی آن طبقه وجود ندارد */
  norms?: Record<string, [number, number, number, number, number]>;
}

/** طبقه‌های جدول نمرات (به ترتیب) */
export const SCORE_BANDS = [
  { key: "muchLess", label: "خیلی کمتر از دیگران", en: "Much less than others" },
  { key: "less", label: "کمتر از دیگران", en: "Less than others" },
  { key: "typical", label: "مانند اکثر کودکان", en: "Just like the majority of others" },
  { key: "more", label: "بیشتر از دیگران", en: "More than others" },
  { key: "muchMore", label: "خیلی بیشتر از دیگران", en: "Much more than others" },
] as const;

const s = (no: number, text: string, notInSection?: true): QuestionnaireItem => (notInSection ? { no, text, notInSection } : { no, text });

export const SENSORY_PROFILE_2: QuestionnaireDef = {
  type: "SENSORY_PROFILE_2",
  title: "آزمون پروفایل حسی ۲",
  shortTitle: "پروفایل حسی",
  slug: "sensory-profile",
  intro:
    "این پرسشنامه نحوه پاسخ کودک به صدا، نور، لمس، حرکت، بو و مزه را در فعالیت‌های روزمره بررسی می‌کند. لطفاً برای هر جمله، گزینه‌ای را انتخاب کنید که بیشتر با رفتار معمول کودک مطابقت دارد. پاسخ درست یا غلط وجود ندارد.",
  respondentHint: "این پرسشنامه توسط والد یا مراقب اصلی کودک تکمیل می‌شود.",
  scale: [
    { value: 5, label: "تقریباً همیشه", hint: "بیش از ۹۰٪ مواقع" },
    { value: 4, label: "اغلب اوقات", hint: "حدود ۷۵٪ مواقع" },
    { value: 3, label: "گاهی اوقات", hint: "حدود ۵۰٪ مواقع" },
    { value: 2, label: "به ندرت", hint: "حدود ۲۵٪ مواقع" },
    { value: 1, label: "تقریباً هرگز", hint: "کمتر از ۱۰٪ مواقع" },
    { value: 0, label: "صدق نمی‌کند", hint: "این رفتار هیچ‌وقت دیده نمی‌شود" },
  ],
  sections: [
    {
      key: "auditory",
      title: "پردازش شنیداری",
      items: [
        s(1, "در برابر صداهای بلند و غیرمنتظره به شدت واکنش نشان می‌دهد (مثل صدای آژیر، پارس سگ)."),
        s(2, "برای حفاظت از گوش‌هایش در برابر صدا، دست‌هایش را روی گوش‌هایش می‌گذارد."),
        s(3, "هنگامی که تلویزیون یا موزیک روشن است به سختی تکالیفش را کامل می‌کند."),
        s(4, "هنگامی که در اطرافش سر و صدای زیادی باشد حواسش پرت می‌شود."),
        s(5, "سر و صدای زمینه‌ای محیط مانع کارهایش می‌شود (مثل صدای پنکه یا یخچال)."),
        s(6, "به نظر می‌رسد آنچه را می‌گویم نمی‌شنود یا مرا نادیده می‌گیرد."),
        s(7, "هنگامی که نام او را صدا می‌زنم پاسخ نمی‌دهد، در حالی که شنوایی او مشکلی ندارد."),
        s(8, "از صداهای عجیب لذت می‌برد یا به دنبال این است که برای سرگرمی خود سر و صدا تولید کند (مثل صداهای تکراری که با دهانش می‌سازد)."),
      ],
    },
    {
      key: "visual",
      title: "پردازش بینایی",
      items: [
        s(9, "ترجیح می‌دهد در نور کم بازی یا کار کند."),
        s(10, "لباس‌های رنگی یا طرح‌دار را ترجیح می‌دهد."),
        s(11, "از اینکه به اشیا خیره شود لذت می‌برد."),
        s(12, "برای پیدا کردن اشیایی که از نظر دیگران معلوم هستند به کمک نیاز دارد."),
        s(13, "بیش از همسالانش در برابر تابش نورهای درخشان اذیت می‌شود."),
        s(14, "افراد را هنگامی که در اتاق حرکت می‌کنند تماشا می‌کند."),
        s(15, "در برابر تابش نورهای درخشان اذیت می‌شود (مثلاً داخل ماشین، خود را از نور خورشید که از پنجره می‌تابد پنهان می‌کند).", true),
      ],
    },
    {
      key: "touch",
      title: "پردازش لامسه",
      items: [
        s(16, "هنگام نظافت و آراستن مضطرب می‌شود (مثلاً زمانی که موهایش را کوتاه می‌کنم، صورتش را می‌شویم و ناخن‌هایش را کوتاه می‌کنم، گریه می‌کند یا با من جر و بحث می‌کند)."),
        s(17, "هنگام پوشیدن کفش یا جوراب کج‌خلقی می‌کند."),
        s(18, "نسبت به لمس اعضای بدنش به شکل هیجانی یا پرخاشگرانه عکس‌العمل نشان می‌دهد."),
        s(19, "هنگامی که نزدیک دیگران می‌ایستد مضطرب می‌شود (مثلاً هنگام ایستادن در صف)."),
        s(20, "قسمتی از بدنش را که لمس شده می‌مالد یا می‌خاراند."),
        s(21, "تا حد عصبانی کردن دیگران آن‌ها را لمس می‌کند (مثلاً با صورت یا دست و پاهایشان ور می‌رود)."),
        s(22, "برای لمس برخی اسباب‌بازی‌ها، سطوح یا بافت‌ها تمایل و اشتیاق غیرعادی نشان می‌دهد (برای مثال می‌خواهد هر چیزی را لمس کند)."),
        s(23, "به نظر می‌رسد نسبت به درد ناآگاه است و کمتر آن را احساس می‌کند."),
        s(24, "به نظر می‌رسد نسبت به تغییرات دمایی (مثلاً سرد و گرم شدن هوا) ناآگاه است و کمتر آن را احساس می‌کند."),
        s(25, "بیش از همسالانش افراد یا اشیا را لمس می‌کند."),
        s(26, "نسبت به کثیف بودن صورت و دستانش بی‌اعتناست."),
      ],
    },
    {
      key: "movement",
      title: "پردازش حرکتی",
      items: [
        s(27, "آنقدر پرتحرک است که این تحرک زیاد امور زندگی او را به هم می‌ریزد (مثلاً آرام و قرار ندارد و نمی‌تواند یک جا بنشیند)."),
        s(28, "در وضعیت ایستاده یا نشسته روی صندلی یا زمین مرتب تکان می‌خورد و می‌جنبد."),
        s(29, "در بالا و پایین رفتن از پله‌ها یا لبه جدول مکث می‌کند؛ یعنی محتاط است و قبل از حرکت می‌ایستد."),
        s(30, "هنگام انجام فعالیت‌های حرکتی (مثل ورزش و نرمش) بیش از اندازه هیجان‌زده می‌شود."),
        s(31, "حرکات یا بالا رفتن‌های خطرناک انجام می‌دهد."),
        s(32, "بدون توجه به لزوم مراقبت از خود، دنبال فرصت‌هایی می‌گردد تا از جایی بپرد (مثلاً تعمداً از سکوی سالن اجتماعات پایین می‌پرد)."),
        s(33, "هنگام راه رفتن در یک سطح ناهموار به طور غیرمنتظره‌ای تعادلش به هم می‌خورد."),
        s(34, "به نظر می‌رسد متوجه وجود افراد و اشیا نمی‌شود و لذا به آن‌ها برخورد می‌کند."),
      ],
    },
    {
      key: "proprioceptive",
      title: "پردازش حس عمقی",
      items: [
        s(35, "خشک حرکت می‌کند و بدنش انعطاف کمی دارد (برای مثال نمی‌تواند به نرمی حرکت کند، بدود یا بچرخد)."),
        s(36, "زود خسته می‌شود، مخصوصاً هنگامی که ایستاده باشد یا بدن خود را در وضعیت خاصی نگه داشته باشد."),
        s(37, "عضلات ضعیفی دارد."),
        s(38, "برای حفاظت از خود به چیزی تکیه می‌کند (مثلاً سرش را بین دستانش نگه می‌دارد یا به دیوار تکیه می‌زند)."),
        s(39, "بیش از همسالانش اشیا، دیوارها و نرده پله‌ها را می‌گیرد."),
        s(40, "طوری با صدای بلند راه می‌رود که گویی پاهایش سنگین هستند."),
        s(41, "به آدم‌ها، اثاثیه و اشیا آویزان می‌شود."),
        s(42, "هنگام خواب استفاده از پتوهای سنگین را ترجیح می‌دهد."),
      ],
    },
    {
      key: "oral",
      title: "پردازش دهانی",
      items: [
        s(43, "با گذاشتن مواد غذایی یا ظروف غذا (قاشق و چنگال) در دهانش عق می‌زند."),
        s(44, "از برخی طعم‌ها یا بوها که جزو رژیم غذایی معمول کودکان هستند اجتناب می‌کند."),
        s(45, "فقط غذا با برخی طعم‌های خاص را می‌خورد (برای مثال غذای شیرین یا شور)."),
        s(46, "تنها بعضی از بافت‌های مواد غذایی را می‌خورد (برای مثال غذای نرم و آبکی یا سفت و ترد)."),
        s(47, "در خوردن غذا ایرادگیر است، خصوصاً در مورد بافت غذا."),
        // سؤال ۴۸ در فایل PDF کلینیک نیامده بود؛ متن از فرم استاندارد پروفایل حسی ۲ (Chews or licks on nonfood objects)
        s(48, "اشیای غیرخوراکی را می‌جود یا لیس می‌زند."),
        s(49, "تمایل زیادی به برخی طعم‌ها نشان می‌دهد."),
        s(50, "به غذاها، طعم‌ها یا بوهای خاص علاقه دارد."),
        s(51, "اشیا را به سمت دهانش می‌برد."),
        s(52, "بیش از همسالانش لب‌ها و زبانش را گاز می‌گیرد."),
      ],
    },
    {
      key: "behavioral",
      title: "مشکلات رفتاری",
      items: [
        s(53, "مستعد حادثه به نظر می‌رسد (مثلاً به دلیل انداختن وسایل، افتادن‌های مکرر، دردسر در بستن دکمه لباس یا بند کفش و مشکل در یادگیری نوشتن یا نقاشی کردن مورد تمسخر سایر کودکان قرار می‌گیرد)."),
        s(54, "هنگام نقاشی کشیدن، رنگ‌آمیزی کردن و نوشتن عجله می‌کند."),
        s(55, "در مقایسه با همسالانش بیش از اندازه خطر می‌کند (مثلاً از درخت بالا می‌رود یا از روی اثاثیه و مبلمان پایین می‌پرد)."),
        s(56, "بیش از همسالانش فعال (در تکاپو) است."),
        s(57, "به شیوه‌ای سخت‌تر از حد معمول کارها را انجام می‌دهد (مثلاً زمان را هدر می‌دهد یا به آهستگی حرکت می‌کند)."),
        s(58, "لجباز و فاقد حس همکاری است."),
        s(59, "سر مسائل مختلف قشقرق به راه می‌اندازد."),
        s(60, "از پایین پریدن لذت می‌برد."),
        s(61, "از برقراری ارتباط چشمی با من و دیگران امتناع می‌کند."),
      ],
    },
    {
      key: "socioemotional",
      title: "پاسخ‌های هیجانی اجتماعی",
      items: [
        s(62, "عزت نفس پایینی دارد (مثلاً به خودش علاقه چندانی ندارد، آرزو دارد کس دیگری باشد، به ندرت داوطلب می‌شود، اغلب از اجتماع دوری می‌کند، کم سؤال می‌کند، مستقل کار کردن برایش دشوار است)."),
        s(63, "در موقعیت‌های چالش‌برانگیز به حمایت نیاز دارد (برای مثال در انجام فعالیت‌های سریع یا ناآشنایی که باید ظرف مدت کوتاهی انجام شوند)."),
        s(64, "نسبت به انتقاد حساس است."),
        s(65, "ترس‌های معلوم و قابل پیش‌بینی دارد."),
        s(66, "احساس بی‌عرضه بودن می‌کند."),
        s(67, "بیش از حد جدی است."),
        s(68, "هنگامی که نمی‌تواند فعالیتی را تکمیل کند به شدت ناراحت و عصبی می‌شود."),
        s(69, "در تفسیر و فهم زبان بدن و حالت چهره افراد مشکل دارد."),
        s(70, "به آسانی ناامید می‌شود."),
        s(71, "ترس‌هایی دارد که امور روزمره زندگی‌اش را به هم می‌ریزد."),
        s(72, "با تغییر در برنامه‌ها، امور روزمره زندگی و انتظارات مضطرب می‌شود."),
        s(73, "در مقایسه با همسالانش به مراقبت بیشتری در زندگی نیاز دارد (مثلاً نمی‌تواند از نظر عاطفی و فیزیکی از خود دفاع کند)."),
        s(74, "در مقایسه با همسالانش در گروه مشارکت و تعامل کمتری دارد."),
        s(75, "در روابط دوستانه مشکل دارد (مثلاً در برقراری و حفظ رابطه دوستانه ناتوان است)."),
      ],
    },
    {
      key: "attentional",
      title: "پاسخ‌های توجهی",
      items: [
        s(76, "در تعاملات روزانه با من ارتباط چشمی برقرار نمی‌کند."),
        s(77, "در توجه کردن به اشیا و افراد و یا تمرکز کردن روی وظایف محوله و مسائل روزمره مشکل دارد."),
        s(78, "تکالیفش را رها می‌کند تا به تمامی اتفاق‌های اتاق توجه کند."),
        s(79, "در محیط‌هایی با محرک‌های حسی بالا (مثل فضای پرشور مهمانی‌های خانوادگی) بی‌توجه به نظر می‌رسد."),
        s(80, "بیش از حد به اشیا خیره می‌شود."),
        s(81, "بیش از حد به افراد خیره می‌شود."),
        s(82, "هر کسی را که در اتاق حرکت کند تماشا می‌کند."),
        s(83, "از این شاخه به آن شاخه می‌پرد؛ در نتیجه نمی‌تواند کارهایش را تکمیل کند."),
        s(84, "به آسانی گیج و سردرگم می‌شود."),
        s(85, "به سختی می‌تواند اشیا را در یک پس‌زمینه شلوغ پیدا کند (برای مثال پیدا کردن کفش‌هایش در یک اتاق به‌هم‌ریخته یا مدادش در یک کشوی پر از خرت و پرت)."),
        s(86, "به نظر می‌رسد نسبت به ورود افراد به اتاق بی‌توجه است.", true),
      ],
    },
  ],
  // جدول ربع‌ها دقیقاً مطابق صفحه آخر فرم کاغذی کلینیک
  quadrants: [
    { key: "seeking", title: "جستجوگری حسی", description: "میزان تمایل کودک به دریافت محرک‌های حسی بیشتر", items: [14, 21, 22, 25, 27, 28, 30, 31, 32, 41, 48, 49, 50, 51, 55, 56, 60, 82, 83] },
    { key: "avoiding", title: "اجتناب حسی", description: "میزان دوری کودک از محرک‌های حسی", items: [1, 2, 5, 15, 18, 58, 59, 61, 63, 64, 65, 66, 67, 68, 70, 71, 72, 74, 75, 81] },
    { key: "sensitivity", title: "حساسیت حسی", description: "میزان توجه و واکنش کودک به محرک‌های حسی", items: [3, 4, 6, 7, 9, 13, 16, 19, 20, 44, 45, 46, 47, 52, 69, 73, 77, 78, 84] },
    { key: "registration", title: "ثبت حسی", description: "میزان از دست دادن یا متوجه نشدن محرک‌های حسی", items: [8, 12, 23, 24, 26, 33, 34, 35, 36, 37, 38, 39, 40, 53, 54, 57, 62, 76, 79, 80, 85, 86] },
  ],
  // جدول نمرات برش (Less than others / More than others) — فایل کلینیک
  norms: {
    seeking: [6, 19, 47, 60, 95],
    avoiding: [7, 20, 46, 59, 100],
    sensitivity: [6, 17, 42, 53, 95],
    registration: [6, 18, 43, 55, 110],
    auditory: [2, 9, 24, 31, 40],
    visual: [4, 8, 17, 21, 30],
    touch: [0, 7, 21, 28, 55],
    movement: [1, 6, 18, 24, 40],
    proprioceptive: [0, 4, 15, 19, 40],
    oral: [-1, 7, 24, 32, 50],
    behavioral: [1, 8, 22, 29, 45],
    socioemotional: [2, 12, 31, 41, 70],
    attentional: [0, 8, 24, 31, 50],
  },
};

/**
 * غربالگری کوتاه برای خانواده‌ها (لینک اینستاگرام): فقط بخش «پردازش بینایی» پروفایل حسی ۲.
 * سؤال ۱۵ پرسیده می‌شود ولی طبق فرم اصلی در جمع حوزه حساب نمی‌شود؛ جمع ۶ سؤال (حداکثر ۳۰) با جدول نمرات مقایسه می‌شود.
 */
export const SENSORY_PROFILE_2_VISUAL: QuestionnaireDef = {
  type: "SENSORY_PROFILE_2_VISUAL",
  title: "غربالگری پردازش بینایی کودک (پروفایل حسی ۲)",
  shortTitle: "غربالگری بینایی",
  slug: "visual-screening",
  intro:
    "این پرسشنامه کوتاه، بخش «پردازش بینایی» آزمون پروفایل حسی ۲ است و نحوه پاسخ کودک به نور، رنگ و محرک‌های دیداری را در زندگی روزمره بررسی می‌کند. برای هر جمله، گزینه‌ای را انتخاب کنید که بیشتر با رفتار معمول کودک مطابقت دارد. پاسخ درست یا غلط وجود ندارد.",
  respondentHint: "این پرسشنامه توسط والد یا مراقب اصلی کودک تکمیل می‌شود.",
  scale: SENSORY_PROFILE_2.scale,
  sections: SENSORY_PROFILE_2.sections.filter((sec) => sec.key === "visual"),
  quadrants: [],
  norms: { visual: SENSORY_PROFILE_2.norms!.visual },
};

export const QUESTIONNAIRES: Record<QuestionnaireType, QuestionnaireDef> = { SENSORY_PROFILE_2, SENSORY_PROFILE_2_VISUAL };

/**
 * نتیجه غربالگری برای خانواده (طبق نظر کلینیک): «خیلی کمتر»، «کمتر» و «مانند اکثر کودکان» = عادی؛
 * فقط «بیشتر» و «خیلی بیشتر از دیگران» = نیاز به بررسی دقیق‌تر. به خانواده نمره و جزئیات نشان داده نمی‌شود.
 * متن پیام‌ها از تنظیمات (screening.*) قابل تغییر است؛ SCREENING_MESSAGES پیش‌فرض آن‌هاست.
 */
export type ScreeningOutcome = "typical" | "refer";
export function screeningOutcome(scores: QuestionnaireScores): ScreeningOutcome {
  const rows = [...scores.sections, ...scores.quadrants].filter((r) => typeof r.band === "number");
  return rows.some((r) => (r.band as number) > 2) ? "refer" : "typical";
}
export const SCREENING_MESSAGES: Record<ScreeningOutcome, { title: string; text: string }> = {
  refer: {
    title: "نیاز به بررسی دقیق‌تر",
    text: "کودک شما بر اساس ارزیابی انجام‌شده با پروفایل حسی، نیاز به بررسی دقیق‌تر دارد. پیشنهاد می‌کنیم برای ارزیابی کامل با کاردرمانگر کلینیک هماهنگ کنید.",
  },
  typical: {
    title: "مورد قابل‌توجهی دیده نشد",
    text: "در این ارزیابی مورد قابل‌توجهی دیده نشد؛ اما اگر در ماه‌های آینده علامتی مشاهده کردید یا نگرانی شما ادامه داشت، می‌توانید ۲ تا ۳ ماه دیگر دوباره این تست را انجام دهید یا برای بررسی دقیق‌تر با کلینیک تماس بگیرید.",
  },
};

export const QUESTIONNAIRE_STATUS_LABELS: Record<string, string> = {
  STARTED: "شروع‌شده در سایت؛ تکمیل نشده",
  PENDING_APPROVAL: "در انتظار تأیید منشی",
  ASSIGNED: "ارسال‌شده؛ منتظر تکمیل",
  SUBMITTED: "تکمیل‌شده؛ منتظر تحلیل",
  ANALYZED: "تحلیل‌شده",
  DECLINED: "ارسال نشد",
};

export const QUESTIONNAIRE_SOURCE_LABELS: Record<string, string> = {
  NEW_PATIENT: "مراجع جدید",
  ASSESSMENT: "جلسه ارزیابی",
  STAFF: "ارسال توسط کلینیک",
  SELF: "از سایت (عضو)",
  PUBLIC: "از سایت (مهمان)",
};

export type QuestionnaireAnswers = Record<string, number>;

export interface QuestionnaireScoreRow {
  key: string;
  title: string;
  score: number;
  max: number;
  answered: number;
  count: number;
  /** اندیس طبقه در SCORE_BANDS (اگر جدول نمرات برای این ردیف تعریف شده باشد) */
  band?: number;
  bandLabel?: string;
}
export interface QuestionnaireScores {
  answered: number;
  count: number;
  total: number;
  max: number;
  sections: QuestionnaireScoreRow[];
  quadrants: QuestionnaireScoreRow[];
}

export function questionnaireItemCount(def: QuestionnaireDef) {
  return def.sections.reduce((n, sec) => n + sec.items.length, 0);
}

/** طبقه نمره خام طبق جدول نمرات؛ null اگر جدولی برای این ردیف نباشد */
export function scoreBand(def: QuestionnaireDef, key: string, score: number): number | null {
  const n = def.norms?.[key];
  if (!n) return null;
  for (let i = 0; i < n.length; i++) if (n[i] >= 0 && score <= n[i]) return i;
  return n.length - 1;
}

/** جمع نمرات هر حوزه و هر ربع + طبقه هر کدام طبق جدول نمرات (مقایسه با همسالان، نه تشخیص) */
export function scoreQuestionnaire(def: QuestionnaireDef, answers: QuestionnaireAnswers): QuestionnaireScores {
  const top = Math.max(...def.scale.map((x) => x.value));
  const val = (no: number) => { const v = answers[String(no)]; return typeof v === "number" && v >= 0 && v <= top ? v : null; };
  const row = (key: string, title: string, nos: number[]): QuestionnaireScoreRow => {
    const vals = nos.map(val);
    const score = vals.reduce<number>((a, v) => a + (v ?? 0), 0);
    const band = scoreBand(def, key, score);
    return { key, title, score, max: nos.length * top, answered: vals.filter((v) => v !== null).length, count: nos.length, ...(band !== null ? { band, bandLabel: SCORE_BANDS[band].label } : {}) };
  };
  const sections = def.sections.map((sec) => row(sec.key, sec.title, sec.items.filter((i) => !i.notInSection).map((i) => i.no)));
  const quadrants = def.quadrants.map((q) => row(q.key, q.title, q.items));
  const all = def.sections.flatMap((sec) => sec.items.map((i) => i.no));
  const t = row("total", "جمع کل", all);
  return { answered: t.answered, count: t.count, total: t.score, max: t.max, sections, quadrants };
}

/** پاسخ‌ها معتبر و کامل هستند؟ (همه سؤال‌ها با عدد مجاز) */
export function validateAnswers(def: QuestionnaireDef, answers: unknown): { ok: boolean; missing: number[]; clean: QuestionnaireAnswers } {
  const top = Math.max(...def.scale.map((x) => x.value));
  const clean: QuestionnaireAnswers = {};
  const missing: number[] = [];
  const src = (answers && typeof answers === "object" ? answers : {}) as Record<string, unknown>;
  for (const sec of def.sections) for (const it of sec.items) {
    const v = Number(src[String(it.no)]);
    if (Number.isInteger(v) && v >= 0 && v <= top && src[String(it.no)] !== null && src[String(it.no)] !== "") clean[String(it.no)] = v;
    else missing.push(it.no);
  }
  return { ok: missing.length === 0, missing, clean };
}
