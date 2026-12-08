// All UI text lives here, once per language.
// Components never hard-code text: they call t('section.key').
// If a Hindi key is missing, the English text is shown instead.

const en = {
  common: {
    loading: 'Loading…',
    comingSoon: 'Coming soon',
    pleaseWait: 'Please wait…',
    tagline: 'Pakka doctor, paas mein',
  },

  emergency: 'Medical emergency? Call 108 now',

  nav: {
    features: 'Features',
    howItWorks: 'How it works',
    safety: 'Safety',
    login: 'Log in',
    signup: 'Get started',
    dashboard: 'Dashboard',
    logout: 'Log out',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    language: 'Language',
    account: 'Account menu',
    home: 'FikrNot home',
  },

  footer: {
    about:
      'FikrNot helps families find verified doctors and affordable lab tests in their neighbourhood.',
    product: 'Product',
    disclaimer:
      'FikrNot does not diagnose or prescribe. In an emergency, call 108 or go to the nearest hospital.',
    rights: '© {year} FikrNot. A demo project.',
  },

  home: {
    badge: 'Every doctor verified by our team',
    title: 'Trusted doctors and affordable lab tests, close to home',
    subtitle:
      'Find verified doctors near you, compare lab test prices and book a visit in minutes. No guesswork, no hidden charges.',
    ctaStart: 'Get started free',
    ctaDashboard: 'Go to dashboard',
    ctaHow: 'Watch how it works',
    trust: ['Verified doctors', 'Transparent prices', 'English & Hindi'],
    verify: {
      title: 'How a doctor gets verified',
      status: 'Verified',
      steps: [
        { title: 'Identity check', desc: 'Government ID and a live selfie' },
        { title: 'Medical registration', desc: 'Matched with the national medical register' },
        { title: 'Clinic check', desc: 'Geotagged photos and address proof' },
      ],
      footer: 'Only doctors who pass all three checks are shown to patients.',
    },
    features: {
      eyebrow: 'Features',
      title: 'Everything you need for everyday health',
      subtitle:
        'Built for fever, cough and cold, BP and sugar check-ups, and routine blood tests.',
      items: [
        {
          title: 'Doctors near you',
          desc: 'See verified doctors on a map and filter by fee, language and specialty.',
        },
        {
          title: 'Compare lab prices',
          desc: 'Find the most affordable verified lab for CBC, sugar, thyroid and more.',
        },
        {
          title: 'Easy booking',
          desc: 'Request a visit in a few taps and track it from request to completion.',
        },
        {
          title: 'Smart assistant',
          desc: 'Not sure whom to see? The assistant suggests the right type of doctor. It never diagnoses.',
        },
      ],
    },
    how: {
      eyebrow: 'How it works',
      title: 'See FikrNot in action',
      subtitle: 'A quick walkthrough of booking a verified doctor, from search to confirmation.',
    },
    safety: {
      title: 'Your safety comes first',
      desc: 'Before every booking we check for danger signs like chest pain or breathing trouble. If anything looks serious, we guide you to a hospital or 108 instead of a clinic visit.',
      call: 'Call 108',
    },
    cta: {
      title: 'Ready to find a doctor you can trust?',
      subtitle: 'Create a free account in less than a minute.',
      button: 'Create free account',
    },
  },

  demo: {
    tag: 'Demo',
    disclaimer: 'Demo data for illustration. These are not real doctors.',
    steps: [
      {
        title: 'Search for care',
        desc: 'Tell us what you need, a doctor type or a test. Your location finds options nearby.',
      },
      {
        title: 'Pick a verified doctor',
        desc: 'Only doctors who passed identity, registration and clinic checks appear. Compare fee, distance and ratings.',
      },
      {
        title: 'Quick safety check',
        desc: 'A few yes/no questions about danger signs. If anything is serious, we send you to a hospital or 108 instead.',
      },
      {
        title: 'Visit booked',
        desc: 'Choose a time slot and track your request until the doctor accepts.',
      },
    ],
    controls: { pause: 'Pause demo', play: 'Play demo', replay: 'Replay', step: 'Step {n}' },
    screen: {
      searchPlaceholder: 'Search doctor or test',
      query: 'Fever and body ache',
      suggested: 'Suggested doctor type',
      doctorType: 'General Physician',
      otherTypes: ['Pediatrician', 'Dermatologist'],
      nearMe: 'Near me',
      radius: 'Within 3 km',
      search: 'Search',
      results: '3 verified doctors nearby',
      verified: 'Verified',
      km: '{d} km',
      safetyTitle: 'Before you book',
      safetySubtitle: 'Do you have any of these right now?',
      safetyQuestions: ['Chest pain or pressure?', 'Trouble breathing?', 'Fainting or fits?'],
      no: 'No',
      safeResult: 'No danger signs. Safe to visit a clinic.',
      continue: 'Continue',
      bookedTitle: 'Visit requested!',
      slot: 'Today, 6:00 PM',
      requested: 'Request sent',
      accepted: 'Accepted by doctor',
      waiting: 'Waiting for the doctor',
    },
  },

  auth: {
    side: {
      title: 'Healthcare you can trust',
      subtitle: 'Join FikrNot to find verified doctors and affordable labs near you.',
      points: [
        'Every doctor checked by our team',
        'Clear fees and lab prices upfront',
        'Danger-sign check before every booking',
      ],
    },
    email: 'Email address',
    identifier: 'Mobile number or email',
    identifierPlaceholder: '98XXXXXXXX or you@example.com',
    password: 'Password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    note: 'FikrNot does not provide diagnosis or prescriptions.',
    login: {
      title: 'Welcome back',
      subtitle: 'Log in to book visits and track your appointments.',
      button: 'Log in',
      noAccount: 'New to FikrNot?',
      createAccount: 'Create an account',
    },
    signup: {
      title: 'Create your account',
      subtitle: 'It takes less than a minute.',
      iAm: 'I am a',
      roles: {
        patient: { label: 'Patient', desc: 'Find doctors & labs' },
        doctor: { label: 'Doctor', desc: 'Get verified & listed' },
        lab: { label: 'Lab', desc: 'List tests & prices' },
      },
      fullName: 'Full name',
      phone: 'Mobile number',
      phoneHint: 'You will use this number to log in',
      optional: 'Optional',
      emailHintProfessional: 'Required for doctors and labs',
      passwordHint: 'At least 8 characters',
      language: 'Preferred language',
      button: 'Create account',
      haveAccount: 'Already have an account?',
      login: 'Log in',
    },
  },

  verify: {
    title: 'Verify your account',
    subtitle:
      'We send a one-time code to confirm that the mobile number and email are really yours. This stops fake accounts.',
    phone: 'Mobile number',
    email: 'Email',
    required: 'Required',
    optional: 'Optional',
    verified: 'Verified',
    send: 'Send code',
    sending: 'Sending…',
    sentTo: 'We sent a 6-digit code to {target}',
    codeLabel: 'Enter the 6-digit code',
    verify: 'Verify',
    verifying: 'Verifying…',
    resendIn: 'Resend code in {s}s',
    resend: 'Resend code',
    demoTitle: 'Demo',
    demoText: 'No SMS or email is actually sent in this demo. Your code is',
    useCode: 'Use this code',
    allDone: 'Your account is verified',
    allDoneDesc: 'You can now use all the features available to you.',
    continue: 'Continue to dashboard',
    skip: 'Do this later',
    why: 'Until you verify, you can look around but cannot book visits or send applications.',
    banner: {
      title: 'Verify your account',
      patient: 'Verify your mobile number to book doctor visits and lab tests.',
      professional: 'Verify your mobile number and email before applying for verification.',
      button: 'Verify now',
    },
  },

  dashboard: {
    greeting: 'Welcome, {name}',
    subtitle: {
      patient: 'Find verified care near you.',
      doctor: 'Manage your practice on FikrNot.',
      lab: 'Manage your lab on FikrNot.',
      admin: 'Keep FikrNot safe and trusted.',
    },
    roles: { patient: 'Patient', doctor: 'Doctor', lab: 'Lab', admin: 'Admin' },
    next: {
      title: 'Next step',
      patient: 'Your account is ready. Doctor search and lab price comparison are coming soon.',
      doctor:
        'Apply for verification. Patients will see you only after our team verifies your identity, registration and clinic.',
      lab: 'Apply for verification, then add your tests and prices.',
      admin: 'The verification dashboard for pending doctors and labs is coming next.',
    },
    status: { label: 'Verification status', notApplied: 'Not applied yet' },
    actions: {
      title: 'Quick actions',
      patient: ['Find doctors', 'Lab tests', 'My appointments'],
      doctor: ['Apply for verification', 'Appointments', 'Reviews'],
      lab: ['Apply for verification', 'Test prices', 'Bookings'],
      admin: ['Pending verifications', 'Complaints', 'Audit log'],
    },
    account: {
      title: 'Your account',
      name: 'Name',
      email: 'Email',
      phone: 'Mobile',
      language: 'Language',
      role: 'Account type',
      notProvided: 'Not added',
    },
  },

  notFound: {
    title: 'Page not found',
    desc: 'The page you are looking for does not exist or was moved.',
    button: 'Back to home',
  },

  errors: {
    timeout: 'The server is taking too long. Please try again.',
    network: 'Cannot reach the server. Check your internet connection.',
    generic: 'Something went wrong. Please try again.',
  },
};

const hi = {
  common: {
    loading: 'लोड हो रहा है…',
    comingSoon: 'जल्द आ रहा है',
    pleaseWait: 'कृपया रुकें…',
    tagline: 'पक्का डॉक्टर, पास में',
  },

  emergency: 'मेडिकल इमरजेंसी? अभी 108 पर कॉल करें',

  nav: {
    features: 'सुविधाएँ',
    howItWorks: 'यह कैसे काम करता है',
    safety: 'सुरक्षा',
    login: 'लॉग इन',
    signup: 'शुरू करें',
    dashboard: 'डैशबोर्ड',
    logout: 'लॉग आउट',
    openMenu: 'मेन्यू खोलें',
    closeMenu: 'मेन्यू बंद करें',
    language: 'भाषा',
    account: 'अकाउंट मेन्यू',
    home: 'FikrNot होम',
  },

  footer: {
    about:
      'FikrNot परिवारों को उनके इलाके में वेरिफाइड डॉक्टर और सस्ते लैब टेस्ट ढूँढने में मदद करता है।',
    product: 'प्रोडक्ट',
    disclaimer:
      'FikrNot बीमारी की पहचान नहीं करता और दवा नहीं बताता। इमरजेंसी में 108 पर कॉल करें या नज़दीकी अस्पताल जाएँ।',
    rights: '© {year} FikrNot. एक डेमो प्रोजेक्ट।',
  },

  home: {
    badge: 'हर डॉक्टर की जाँच हमारी टीम करती है',
    title: 'भरोसेमंद डॉक्टर और सस्ते लैब टेस्ट, आपके पास',
    subtitle:
      'पास के वेरिफाइड डॉक्टर खोजें, लैब टेस्ट के दाम मिलाएँ और कुछ ही मिनटों में विज़िट बुक करें। कोई अंदाज़ा नहीं, कोई छुपा चार्ज नहीं।',
    ctaStart: 'मुफ़्त में शुरू करें',
    ctaDashboard: 'डैशबोर्ड पर जाएँ',
    ctaHow: 'देखें यह कैसे काम करता है',
    trust: ['वेरिफाइड डॉक्टर', 'साफ़ दाम', 'हिंदी और अंग्रेज़ी'],
    verify: {
      title: 'डॉक्टर का वेरिफिकेशन कैसे होता है',
      status: 'वेरिफाइड',
      steps: [
        { title: 'पहचान की जाँच', desc: 'सरकारी आईडी और लाइव सेल्फ़ी' },
        { title: 'मेडिकल रजिस्ट्रेशन', desc: 'राष्ट्रीय मेडिकल रजिस्टर से मिलान' },
        { title: 'क्लिनिक की जाँच', desc: 'लोकेशन वाली फ़ोटो और पते का प्रमाण' },
      ],
      footer: 'सिर्फ़ वही डॉक्टर मरीज़ों को दिखते हैं जो तीनों जाँच में पास होते हैं।',
    },
    features: {
      eyebrow: 'सुविधाएँ',
      title: 'रोज़मर्रा की सेहत के लिए सब कुछ',
      subtitle: 'बुखार, सर्दी-खाँसी, बीपी और शुगर जाँच, और रूटीन ब्लड टेस्ट के लिए बनाया गया।',
      items: [
        {
          title: 'आपके पास के डॉक्टर',
          desc: 'मैप पर वेरिफाइड डॉक्टर देखें और फ़ीस, भाषा और स्पेशलिटी से फ़िल्टर करें।',
        },
        {
          title: 'लैब के दाम मिलाएँ',
          desc: 'CBC, शुगर, थायरॉइड और दूसरे टेस्ट के लिए सबसे सस्ती वेरिफाइड लैब खोजें।',
        },
        {
          title: 'आसान बुकिंग',
          desc: 'कुछ टैप में विज़िट की रिक्वेस्ट भेजें और उसका स्टेटस देखें।',
        },
        {
          title: 'स्मार्ट असिस्टेंट',
          desc: 'समझ नहीं आ रहा किसे दिखाएँ? असिस्टेंट सही तरह का डॉक्टर सुझाता है। यह बीमारी की पहचान नहीं करता।',
        },
      ],
    },
    how: {
      eyebrow: 'यह कैसे काम करता है',
      title: 'FikrNot को चलते हुए देखें',
      subtitle: 'वेरिफाइड डॉक्टर बुक करने की पूरी झलक, खोज से लेकर कन्फ़र्मेशन तक।',
    },
    safety: {
      title: 'आपकी सुरक्षा सबसे पहले',
      desc: 'हर बुकिंग से पहले हम खतरे के लक्षण जाँचते हैं, जैसे सीने में दर्द या साँस की तकलीफ़। अगर कुछ गंभीर लगे, तो हम क्लिनिक की जगह अस्पताल या 108 की सलाह देते हैं।',
      call: '108 पर कॉल करें',
    },
    cta: {
      title: 'भरोसेमंद डॉक्टर ढूँढने के लिए तैयार हैं?',
      subtitle: 'एक मिनट से कम में मुफ़्त अकाउंट बनाएँ।',
      button: 'मुफ़्त अकाउंट बनाएँ',
    },
  },

  demo: {
    tag: 'डेमो',
    disclaimer: 'समझाने के लिए डेमो डेटा। ये असली डॉक्टर नहीं हैं।',
    steps: [
      {
        title: 'इलाज खोजें',
        desc: 'बताएँ आपको क्या चाहिए, डॉक्टर का प्रकार या कोई टेस्ट। आपकी लोकेशन से पास के विकल्प मिलते हैं।',
      },
      {
        title: 'वेरिफाइड डॉक्टर चुनें',
        desc: 'सिर्फ़ वही डॉक्टर दिखते हैं जिनकी पहचान, रजिस्ट्रेशन और क्लिनिक की जाँच हो चुकी है। फ़ीस, दूरी और रेटिंग मिलाएँ।',
      },
      {
        title: 'छोटी सी सुरक्षा जाँच',
        desc: 'खतरे के लक्षणों पर कुछ हाँ/ना सवाल। कुछ गंभीर लगे तो हम आपको अस्पताल या 108 की ओर भेजते हैं।',
      },
      {
        title: 'विज़िट बुक हो गई',
        desc: 'समय चुनें और डॉक्टर के स्वीकार करने तक अपनी रिक्वेस्ट ट्रैक करें।',
      },
    ],
    controls: { pause: 'डेमो रोकें', play: 'डेमो चलाएँ', replay: 'फिर से', step: 'कदम {n}' },
    screen: {
      searchPlaceholder: 'डॉक्टर या टेस्ट खोजें',
      query: 'बुखार और बदन दर्द',
      suggested: 'सुझाया गया डॉक्टर',
      doctorType: 'जनरल फ़िज़िशियन',
      otherTypes: ['बच्चों के डॉक्टर', 'त्वचा रोग विशेषज्ञ'],
      nearMe: 'पास में',
      radius: '3 किमी के अंदर',
      search: 'खोजें',
      results: 'पास में 3 वेरिफाइड डॉक्टर',
      verified: 'वेरिफाइड',
      km: '{d} किमी',
      safetyTitle: 'बुक करने से पहले',
      safetySubtitle: 'क्या अभी आपको इनमें से कुछ है?',
      safetyQuestions: ['सीने में दर्द या दबाव?', 'साँस लेने में तकलीफ़?', 'बेहोशी या दौरे?'],
      no: 'नहीं',
      safeResult: 'कोई खतरे का लक्षण नहीं। क्लिनिक जाना सुरक्षित है।',
      continue: 'आगे बढ़ें',
      bookedTitle: 'विज़िट की रिक्वेस्ट भेज दी!',
      slot: 'आज, शाम 6:00 बजे',
      requested: 'रिक्वेस्ट भेजी',
      accepted: 'डॉक्टर ने स्वीकार किया',
      waiting: 'डॉक्टर के जवाब का इंतज़ार',
    },
  },

  auth: {
    side: {
      title: 'भरोसेमंद इलाज',
      subtitle: 'पास के वेरिफाइड डॉक्टर और सस्ती लैब ढूँढने के लिए FikrNot से जुड़ें।',
      points: [
        'हर डॉक्टर की जाँच हमारी टीम करती है',
        'फ़ीस और लैब के दाम पहले से साफ़',
        'हर बुकिंग से पहले खतरे के लक्षणों की जाँच',
      ],
    },
    email: 'ईमेल',
    identifier: 'मोबाइल नंबर या ईमेल',
    identifierPlaceholder: '98XXXXXXXX या you@example.com',
    password: 'पासवर्ड',
    showPassword: 'पासवर्ड दिखाएँ',
    hidePassword: 'पासवर्ड छुपाएँ',
    note: 'FikrNot बीमारी की पहचान नहीं करता और दवा नहीं बताता।',
    login: {
      title: 'फिर से स्वागत है',
      subtitle: 'विज़िट बुक करने और अपॉइंटमेंट देखने के लिए लॉग इन करें।',
      button: 'लॉग इन',
      noAccount: 'FikrNot पर नए हैं?',
      createAccount: 'अकाउंट बनाएँ',
    },
    signup: {
      title: 'अपना अकाउंट बनाएँ',
      subtitle: 'इसमें एक मिनट से कम लगता है।',
      iAm: 'मैं हूँ',
      roles: {
        patient: { label: 'मरीज़', desc: 'डॉक्टर और लैब खोजें' },
        doctor: { label: 'डॉक्टर', desc: 'वेरिफाई होकर लिस्ट हों' },
        lab: { label: 'लैब', desc: 'टेस्ट और दाम जोड़ें' },
      },
      fullName: 'पूरा नाम',
      phone: 'मोबाइल नंबर',
      phoneHint: 'इसी नंबर से आप लॉग इन करेंगे',
      optional: 'ज़रूरी नहीं',
      emailHintProfessional: 'डॉक्टर और लैब के लिए ज़रूरी',
      passwordHint: 'कम से कम 8 अक्षर',
      language: 'पसंदीदा भाषा',
      button: 'अकाउंट बनाएँ',
      haveAccount: 'पहले से अकाउंट है?',
      login: 'लॉग इन',
    },
  },

  verify: {
    title: 'अपना अकाउंट वेरिफाई करें',
    subtitle:
      'हम एक बार इस्तेमाल होने वाला कोड भेजते हैं ताकि पक्का हो कि मोबाइल नंबर और ईमेल सच में आपके हैं। इससे नकली अकाउंट रुकते हैं।',
    phone: 'मोबाइल नंबर',
    email: 'ईमेल',
    required: 'ज़रूरी',
    optional: 'ज़रूरी नहीं',
    verified: 'वेरिफाइड',
    send: 'कोड भेजें',
    sending: 'भेज रहे हैं…',
    sentTo: 'हमने {target} पर 6 अंकों का कोड भेजा है',
    codeLabel: '6 अंकों का कोड डालें',
    verify: 'वेरिफाई करें',
    verifying: 'जाँच रहे हैं…',
    resendIn: '{s} सेकंड में फिर से भेजें',
    resend: 'कोड फिर से भेजें',
    demoTitle: 'डेमो',
    demoText: 'इस डेमो में असली SMS या ईमेल नहीं भेजा जाता। आपका कोड है',
    useCode: 'यह कोड डालें',
    allDone: 'आपका अकाउंट वेरिफाई हो गया',
    allDoneDesc: 'अब आप अपने लिए उपलब्ध सभी सुविधाएँ इस्तेमाल कर सकते हैं।',
    continue: 'डैशबोर्ड पर जाएँ',
    skip: 'बाद में करें',
    why: 'वेरिफाई करने तक आप देख सकते हैं, पर विज़िट बुक या आवेदन नहीं भेज सकते।',
    banner: {
      title: 'अपना अकाउंट वेरिफाई करें',
      patient: 'डॉक्टर विज़िट और लैब टेस्ट बुक करने के लिए अपना मोबाइल नंबर वेरिफाई करें।',
      professional: 'वेरिफिकेशन के लिए आवेदन करने से पहले मोबाइल नंबर और ईमेल वेरिफाई करें।',
      button: 'अभी वेरिफाई करें',
    },
  },

  dashboard: {
    greeting: 'नमस्ते, {name}',
    subtitle: {
      patient: 'अपने पास वेरिफाइड इलाज खोजें।',
      doctor: 'FikrNot पर अपनी प्रैक्टिस संभालें।',
      lab: 'FikrNot पर अपनी लैब संभालें।',
      admin: 'FikrNot को सुरक्षित और भरोसेमंद रखें।',
    },
    roles: { patient: 'मरीज़', doctor: 'डॉक्टर', lab: 'लैब', admin: 'एडमिन' },
    next: {
      title: 'अगला कदम',
      patient: 'आपका अकाउंट तैयार है। डॉक्टर खोज और लैब के दाम की तुलना जल्द आ रही है।',
      doctor:
        'वेरिफिकेशन के लिए आवेदन करें। हमारी टीम आपकी पहचान, रजिस्ट्रेशन और क्लिनिक की जाँच के बाद ही आपको मरीज़ों को दिखाएगी।',
      lab: 'वेरिफिकेशन के लिए आवेदन करें, फिर अपने टेस्ट और दाम जोड़ें।',
      admin: 'पेंडिंग डॉक्टर और लैब का वेरिफिकेशन डैशबोर्ड जल्द आ रहा है।',
    },
    status: { label: 'वेरिफिकेशन स्टेटस', notApplied: 'अभी आवेदन नहीं किया' },
    actions: {
      title: 'जल्दी के काम',
      patient: ['डॉक्टर खोजें', 'लैब टेस्ट', 'मेरे अपॉइंटमेंट'],
      doctor: ['वेरिफिकेशन के लिए आवेदन', 'अपॉइंटमेंट', 'रिव्यू'],
      lab: ['वेरिफिकेशन के लिए आवेदन', 'टेस्ट के दाम', 'बुकिंग'],
      admin: ['पेंडिंग वेरिफिकेशन', 'शिकायतें', 'ऑडिट लॉग'],
    },
    account: {
      title: 'आपका अकाउंट',
      name: 'नाम',
      email: 'ईमेल',
      phone: 'मोबाइल',
      language: 'भाषा',
      role: 'अकाउंट का प्रकार',
      notProvided: 'नहीं जोड़ा',
    },
  },

  notFound: {
    title: 'पेज नहीं मिला',
    desc: 'आप जो पेज ढूँढ रहे हैं वह मौजूद नहीं है या हटा दिया गया है।',
    button: 'होम पर वापस जाएँ',
  },

  errors: {
    timeout: 'सर्वर जवाब देने में ज़्यादा समय ले रहा है। फिर से कोशिश करें।',
    network: 'सर्वर से जुड़ नहीं पा रहे। अपना इंटरनेट जाँचें।',
    generic: 'कुछ गड़बड़ हो गई। फिर से कोशिश करें।',
  },
};

const translations = { en, hi };

export default translations;
