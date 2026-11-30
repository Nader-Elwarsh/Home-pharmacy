export interface NavItem {
  to: string;
  label: string;
  icon: string;
}

// الشريط السفلي (موبايل) والقايمة الجانبية (كمبيوتر)
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'الرئيسية', icon: 'home' },
  { to: '/cabinet', label: 'الخزانة', icon: 'cabinet' },
  { to: '/family', label: 'الأسرة', icon: 'family' },
  { to: '/treatments', label: 'العلاجات', icon: 'pill' },
  { to: '/health', label: 'الصحة', icon: 'health' },
  { to: '/more', label: 'المزيد', icon: 'more' },
];
