import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      nav: {
        dashboard: 'Dashboard',
        storyJourney: 'Story Journey',
        simulation: 'Simulation',
        courses: 'Courses',
        miniGames: 'Mini Games',
        quizzes: 'Quizzes',
        profile: 'Profile',
        facts: 'Facts',
        diseaseScanner: 'Disease Scanner',
        cropCalendar: 'Crop Calendar',
        communityForum: 'Community Forum',
        certificates: 'Certificates',
        myResults: 'My Results',
      },
      common: {
        loading: 'Loading...',
        darkMode: 'Dark Mode',
        lightMode: 'Light Mode',
        language: 'বাংলা',
      },
    },
  },
  bn: {
    translation: {
      nav: {
        dashboard: 'ড্যাশবোর্ড',
        storyJourney: 'গল্পের যাত্রা',
        simulation: 'সিমুলেশন',
        courses: 'কোর্সসমূহ',
        miniGames: 'মিনি গেমস',
        quizzes: 'কুইজ',
        profile: 'প্রোফাইল',
        facts: 'কৃষি তথ্য',
        diseaseScanner: 'রোগ শনাক্তকরণ',
        cropCalendar: 'ফসল ক্যালেন্ডার',
        communityForum: 'কমিউনিটি ফোরাম',
        certificates: 'সার্টিফিকেট',
        myResults: 'আমার ফলাফল',
      },
      common: {
        loading: 'লোড হচ্ছে...',
        darkMode: 'ডার্ক মোড',
        lightMode: 'লাইট মোড',
        language: 'EN',
      },
    },
  },
};

const savedLang = typeof window !== 'undefined' ? localStorage.getItem('harvestia_lang') || 'bn' : 'bn';

i18n.use(initReactI18next).init({
  resources,
  lng: savedLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
