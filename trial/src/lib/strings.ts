export const strings = {
	home: 'تجربة سجل الكُتّاب',
	counters: 'العدّادات',
	scan: 'تصوير الصفحات',
	database: 'فحص قاعدة البيانات',
	number: 'الرقم',
	phone: 'الهاتف',
	date: 'التاريخ',
	passage: 'المقطع',
	passageHint: 'مثال: سورة الملك، من 1 إلى 10',
	undo: 'تراجع',
	reset: 'تصفير',
	share: 'مشاركة',
	onScreen: 'على الشاشة',
	saved: 'المحفوظ',
	slowestWrite: 'أبطأ حفظ (مللي ثانية)',
	loading: 'جارٍ التحميل…',
	writeFailed: 'تعذّر الحفظ. أُعيد تحميل الأعداد المحفوظة.',
	loadFailed: 'تعذّر فتح قاعدة البيانات.',
	startScan: 'صوّر صفحة',
	scanning: 'جارٍ التصوير…',
	cancelled: 'أُلغي التصوير.',
	zoom: 'تكبير',
	size: 'الحجم',
	kilobytes: 'ك.ب',
	passed: 'نجح',
	failed: 'فشل',
	scannerStatus: {
		ready: 'الماسح جاهز.',
		'not-downloaded': 'لم يُنزَّل الماسح بعد. صِل الجهاز بالإنترنت مرة واحدة ثم اضغط «صوّر صفحة».',
		'no-play-services': 'خدمات Google Play غير متوفرة على هذا الجهاز، فلا يمكن التصوير.'
	},
	scannerError: {
		ERR_SCANNER_NO_PLAY_SERVICES: 'خدمات Google Play غير متوفرة على هذا الجهاز، فلا يمكن التصوير.',
		ERR_SCANNER_NOT_DOWNLOADED: 'لم يُنزَّل الماسح بعد. صِل الجهاز بالإنترنت مرة واحدة ثم أعد المحاولة.',
		ERR_SCANNER_UNSUPPORTED: 'هذا الجهاز لا يدعم الماسح.'
	} as Record<string, string>,
	scannerFailed: 'تعذّر التصوير.',
	mistakes: {
		lahn_jali: 'لحن جلي',
		lahn_khafi: 'لحن خفي',
		fath: 'فتح',
		waqf: 'وقف وابتداء',
		ada: 'أداء'
	}
};

/** Keeps a phone number or a date in its own order inside Arabic text. */
export const ltr = (text: string) => `\u2066${text}\u2069`;
