// Invented names and numbers only.
const first = ['أحمد', 'محمد', 'يوسف', 'عمر', 'علي', 'إبراهيم', 'خالد', 'حمزة', 'أنس', 'سالم'];
const second = ['المثال', 'التجريبي', 'النموذج', 'الاختبار'];

export const students = Array.from({ length: 200 }, (_, index) => ({
	number: String(index + 1).padStart(4, '0'),
	name: `${first[index % first.length]} ${first[(index * 3 + 1) % first.length]} ${second[index % second.length]}`,
	phone: `+000 00 000 ${String(index + 1).padStart(4, '0')}`,
	date: `2027-01-${String((index % 28) + 1).padStart(2, '0')}`
}));
