// English and Nepali interface text. Elements with data-t="key" are translated.
const STRINGS = {
  en: {},
  ne: {
    tagline: 'महिनावारी र प्रजनन स्वास्थ्यको तपाईंको साथी।',
    signIn: 'साइन इन', register: 'दर्ता', name: 'नाम', email: 'इमेल', password: 'पासवर्ड',
    authNote: 'तपाईंको खाता Firebase ले सुरक्षित राख्छ र तपाईंको डेटा तपाईंलाई मात्र देखिन्छ। जुनसुकै डिभाइसबाट साइन इन गर्न सकिन्छ।',
    home: 'गृहपृष्ठ', logPeriod: 'महिनावारी दर्ता', pregnancy: 'गर्भावस्था', articles: 'लेखहरू',
    forum: 'छलफल', reminders: 'सम्झना', partner: 'साथी मोड', contacts: 'स्वास्थ्य सम्पर्क',
    profile: 'प्रोफाइल', logout: 'बाहिरिनुहोस्',
    glance: 'तपाईंको चक्र एक नजरमा', avgCycle: 'औसत चक्र', nextPeriod: 'अर्को महिनावारी (अनुमानित)',
    ovulation: 'डिम्बक्षरण (अनुमानित)', fertile: 'उर्वर अवधि', calendar: 'पात्रो',
    lgPeriod: 'दर्ता गरिएको महिनावारी', lgPredicted: 'अनुमानित महिनावारी',
    startDate: 'महिनावारी सुरु मिति', periodLen: 'महिनावारीको अवधि (दिन)', symptoms: 'लक्षणहरू',
    save: 'सुरक्षित गर्नुहोस्', history: 'चक्रको इतिहास',
    lmp: 'अन्तिम महिनावारीको पहिलो दिन', calcDue: 'प्रसूति मिति निकाल्नुहोस्',
    clearPreg: 'गर्भावस्था ट्र्याकिङ रोक्नुहोस्', milestones: 'साप्ताहिक विकास',
    milestoneEmpty: 'यस हप्ताको विकास हेर्न अन्तिम महिनावारी मिति राख्नुहोस्।',
    all: 'सबै', saved: 'सुरक्षित', postTitle: 'शीर्षक', postBody: 'आफ्नो अनुभव वा प्रश्न लेख्नुहोस्',
    anon: 'नाम नदेखाई पोस्ट गर्नुहोस्', post: 'पोस्ट गर्नुहोस्',
    forumNote: 'दयालु बन्नुहोस्। रिपोर्ट गरिएका पोस्ट एडमिनले हेर्छन्।',
    remPeriod: 'अर्को महिनावारी अघि सम्झाउनुहोस्', daysBefore: 'कति दिन अघि',
    remFertile: 'उर्वर अवधि सुरु हुँदा सम्झाउनुहोस्', saveRem: 'सम्झना सुरक्षित गर्नुहोस्',
    testRem: 'परीक्षण सूचना पठाउनुहोस्', upcoming: 'आउँदा सम्झनाहरू',
    remNote: 'Ivy Flow खुला हुँदा ब्राउजरले सूचना देखाउँछ।',
    shareOn: 'साथीसँग साझा गर्नुहोस्', shareNote: 'सुरुमा बन्द हुन्छ। के साझा गर्ने तपाईं आफैं छान्नुहोस्, र जुनसुकै बेला रोक्न सक्नुहुन्छ।',
    sharePhase: 'हालको चरण', shareNext: 'अर्को महिनावारी मिति', shareTips: 'सहयोगका सुझाव',
    partnerName: 'साथीको नाम', saveShare: 'साझा सेटिङ सुरक्षित गर्नुहोस्', partnerSees: 'तपाईंको साथीले देख्ने कुरा',
    emergency: 'नेपालका आपतकालीन नम्बरहरू', numbersNote: 'नम्बरहरू स्थानीय सेवासँग पुष्टि गर्नुहोस्।',
    myContacts: 'मेरो स्वास्थ्य चौकी र महिला स्वास्थ्य स्वयंसेविका',
    myContactsHelp: 'नजिकको स्वास्थ्य चौकी र महिला सामुदायिक स्वास्थ्य स्वयंसेविकाको सम्पर्क यहाँ राख्नुहोस्।',
    cName: 'नाम', cType: 'प्रकार', cPhone: 'फोन', cPlace: 'ठाउँ', addContact: 'सम्पर्क थप्नुहोस्',
    age: 'उमेर', usualCycle: 'सामान्य चक्र (दिन)', saveProfile: 'प्रोफाइल सुरक्षित गर्नुहोस्',
    privacy: 'गोपनीयता र डेटा', privacyText: 'तपाईंको डेटा तपाईंकै हो। हरेक खाताले आफ्नो डेटा मात्र देख्छ।',
    exportData: 'मेरो डेटा डाउनलोड गर्नुहोस्', deleteData: 'मेरो सबै डेटा मेटाउनुहोस्',
    notes: 'दैनिक टिपोट', notesTitle: 'आज कस्तो महसुस गर्दै हुनुहुन्छ?', noteDate: 'मिति', mood: 'मुड',
    noteText: 'टिपोट (ऐच्छिक)', saveNote: 'टिपोट सुरक्षित गर्नुहोस्', moodChart: 'पछिल्लो ३० दिनको मुड',
    symptomChart: 'धेरै देखिएका लक्षण (पछिल्लो ९० दिन)', recentNotes: 'हालका टिपोटहरू', install: 'एप इन्स्टल गर्नुहोस्',
    feedback: 'प्रतिक्रिया पठाउनुहोस्', feedbackHelp: 'तपाईंको प्रतिक्रियाले Ivy Flow सुधार गर्न मद्दत गर्छ।',
    fbRating: 'Ivy Flow प्रयोग गर्न कत्तिको सजिलो छ?', fbUseful: 'तपाईंलाई सबैभन्दा उपयोगी सुविधा कुन हो?',
    fbText: 'के सुधार गर्नुपर्छ?', sendFeedback: 'प्रतिक्रिया पठाउनुहोस्',
    disclaimer: 'Ivy Flow ले अनुमान मात्र दिन्छ, यो चिकित्सकीय सल्लाह होइन। स्वास्थ्य समस्याका लागि स्वास्थ्यकर्मीलाई भेट्नुहोस्।'
  }
};
const DOW = { en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ne: ['आइत', 'सोम', 'मंगल', 'बुध', 'बिही', 'शुक्र', 'शनि'] };

function applyLanguage(lang) {
  document.documentElement.lang = lang === 'ne' ? 'ne' : 'en';
  document.querySelectorAll('[data-t]').forEach(el => {
    if (!el.dataset.en) el.dataset.en = el.textContent;
    const key = el.dataset.t;
    el.textContent = (lang === 'ne' && STRINGS.ne[key]) ? STRINGS.ne[key] : el.dataset.en;
  });
}
