import { Language } from './translations';

export interface LegalSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LegalDocument {
  title: string;
  intro: string;
  sections: LegalSection[];
}

export const PRIVACY_POLICY: Record<Language, LegalDocument> = {
  en: {
    title: 'Privacy Policy',
    intro:
      'Shift at the North Pole (powered by D’Tactics IT) is a browser-based festive adventure game. The game itself runs in your browser and uses D’Tactics IT’s lightweight DTCampaign analytics SDK to understand basic gameplay usage. This policy accurately describes what is and is not collected.',
    sections: [
      {
        heading: '1. Information We Collect & Analytics',
        paragraphs: [
          'This game does not require registration, accounts, or logins, and never asks for your name, email address, phone number, or precise location. The greeting card text and names you type remain in your browser: they are never sent to our analytics system or to any server operated by us. They leave your device only when you choose to save or share the card yourself.',
          'The game loads the DTCampaign Analytics SDK (v2.0.0) from /shared/analytics.js and initializes it once per page load with campaign ID “find_your_name_2.0” and a Google Apps Script receiver endpoint. While the SDK is active it may send the following limited technical and usage information to that endpoint: a randomly generated visitor identifier stored in your browser’s localStorage (or the literal value “anon” if analytics consent is denied), a session identifier that changes on every page load and related timestamps, the page URL and title, the page referrer and UTM campaign parameters, browser language, and screen dimensions. Gameplay events sent through the SDK include language selection, game start, resume and restart, mission completion, game completion, and share attempts, with simple properties such as the selected language, mission name, number of restored rooms, shift duration, number of gifts loaded, and sharing method. The SDK also automatically records a “page_view” event when the page loads and a “session_end” event when the page is closed or exits, with total and visible duration in milliseconds.',
          'Your greeting card message, recipient name, sender name, and contact details are never included in analytics events. We do not use advertising networks or sell this analytics data.',
          'Events are batched and delivered to the Google Apps Script endpoint (hosted on script.google.com). If a request fails, the SDK retries briefly with back-off and then drops the events silently. Analytics failures never interrupt gameplay.',
          'Consent controls: The DTCampaign SDK has a consent setting stored under the localStorage key “dtc_consent”, controllable through DTCampaign.setConsent(false). When analytics consent is denied, the SDK does not create or store a visitor identifier and labels events as anonymous (“anon”).',
        ],
      },
      {
        heading: '2. Local Browser Storage',
        paragraphs: [
          'To provide a smooth experience between visits and to operate the game and its analytics, a small set of preferences, progress and analytics identifiers is stored in your browser’s localStorage. The stored values themselves stay on your device; the analytics events sent by the SDK are described in Section 1:',
        ],
        bullets: [
          'Selected display language (English or Tamil).',
          'Whether you dismissed the desktop experience recommendation.',
          'Audio mute preference.',
          'Current workshop restoration progress (completed rooms, elapsed shift time, and loaded gift count), which is cleared automatically when you choose Start Again or Restart Factory.',
          'DTCampaign SDK keys: “dtc_vid” (a random visitor identifier, stored only when analytics consent is allowed) and “dtc_consent” (your consent preference). If consent is denied, no visitor identifier is stored.',
        ],
      },
      {
        heading: '3. Christmas Greeting Cards',
        paragraphs: [
          'When you personalize the Christmas greeting card with a recipient name, sender name, and custom message, all text formatting and card image generation occur entirely inside your browser using the HTML5 Canvas API. The card text and names you enter are not sent to the analytics SDK or to any server operated by us.',
          'Your personalized card is shared only when you tap Share and choose a destination in your device’s share sheet. If you reload the page or start a new shift without sharing, unshared card edits are discarded.',
        ],
      },
      {
        heading: '4. Sharing Content',
        paragraphs: [
          'When you tap Share, the game renders a JPEG (or PNG fallback) image of your personalized greeting card and combines it with a short greeting message in your selected language that contains the link https://guessme.co/. The image file and the short message are passed directly to your operating system or browser’s native share dialog (Web Share API) when supported. If direct file sharing is not supported, the game offers to save the card image and copy the short message so you can share them yourself.',
          'The game itself does not send your card image or shared content to any server operated by us, and none of your card content is sent to the analytics endpoint. Once you choose to share through a third-party app (such as a messaging, social media, or email service), that third party’s privacy policy governs how it handles the shared content. The GuessMe link is included as text only; the game does not fetch guessme.co.',
        ],
      },
      {
        heading: '5. Third-Party Services & External Links',
        paragraphs: [
          'To render English and Tamil typography cleanly across devices, this application loads web fonts from Google Fonts (fonts.googleapis.com and fonts.gstatic.com). When your browser requests those font files, Google receives standard technical connection information (such as your IP address and browser user agent) in accordance with Google’s privacy policy.',
          'The DTCampaign analytics SDK sends event batches to a Google Apps Script web app endpoint at script.google.com, operated for D’Tactics IT analytics. Google’s hosting infrastructure may process technical connection data as part of delivering and storing those requests, subject to Google’s privacy policy.',
          'The interface contains an external link to the D’Tactics IT website (https://dtacticsit.com/). Shared greeting messages also include the text link https://guessme.co/. Opening these external links takes you to external websites outside this game, governed by their own terms and privacy practices.',
        ],
      },
      {
        heading: '6. Managing Your Privacy & Local Data',
        paragraphs: [
          'You remain in control of data stored on your device. You can reset game progress at any time using Restart Factory or Start Again, change your language in Settings, or delete all locally stored data for this game (preferences, saved progress and the DTCampaign analytics keys) by clearing site data in your browser settings.',
          'The analytics SDK also honors its consent setting: if analytics consent is denied (dtc_consent is set to “false”), it stores no visitor identifier and labels events as anonymous (“anon”).',
        ],
      },
      {
        heading: '7. Website & Contact Information',
        paragraphs: [
          'For official information or inquiries related to D’Tactics IT, please visit the official website at https://dtacticsit.com/.',
        ],
      },
    ],
  },

  ta: {
    title: 'தனியுரிமைக் கொள்கை',
    intro:
      'Shift at the North Pole (Powered by D’Tactics IT) என்பது உலாவியில் இயங்கும் கிறிஸ்துமஸ் சாகச விளையாட்டு. விளையாட்டு உங்கள் உலாவியிலேயே இயங்குகிறது; அடிப்படை விளையாட்டுப் பயன்பாட்டைப் புரிந்துகொள்ள D’Tactics IT-இன் இலகுவான DTCampaign பகுப்பாய்வு SDK-ஐ இது பயன்படுத்துகிறது. எவை சேகரிக்கப்படுகின்றன, எவை சேகரிக்கப்படவில்லை என்பதை இந்தக் கொள்கை துல்லியமாக விளக்குகிறது.',
    sections: [
      {
        heading: '1. சேகரிக்கப்படும் தகவல்கள் மற்றும் பகுப்பாய்வு',
        paragraphs: [
          'இந்த விளையாட்டை விளையாட எந்தக் கணக்கோ, பதிவோ அல்லது உள்நுழைவோ தேவையில்லை. உங்கள் பெயர், மின்னஞ்சல் முகவரி, தொலைபேசி எண் அல்லது துல்லியமான இருப்பிடம் போன்றவை எப்போதும் கேட்கப்படுவதில்லை. நீங்கள் வாழ்த்து அட்டையில் தட்டச்சு செய்யும் வாழ்த்துச் செய்தியும் பெயர்களும் உங்கள் உலாவியிலேயே இருக்கும்; அவை பகுப்பாய்வு அமைப்பிற்கோ அல்லது எங்கள் சேவையகத்திற்கோ அனுப்பப்படுவதில்லை. நீங்கள் அட்டையைச் சேமிக்கவோ பகிரவோ முடிவெடுக்கும்போது மட்டுமே அவை உங்கள் சாதனத்தை விட்டு வெளியேறும்.',
          'இந்த விளையாட்டு /shared/analytics.js என்ற இடத்திலிருந்து DTCampaign Analytics SDK (v2.0.0)-ஐ ஏற்றி, ஒவ்வொரு பக்க ஏற்றத்திலும் ஒருமுறை “find_your_name_2.0” என்ற பிரச்சார அடையாள எண்ணுடனும் Google Apps Script பெறும் முகவரியுடனும் அதைத் தொடக்குகிறது. SDK செயலில் இருக்கும்போது, கீழ்க்காணும் வரையறுக்கப்பட்ட தொழில்நுட்ப மற்றும் பயன்பாட்டுத் தகவல்களை அந்த முகவரிக்கு அனுப்பலாம்: உங்கள் உலாவியின் localStorage-இல் சேமிக்கப்படும் ஒரு சீரற்ற பார்வையாளர் அடையாள எண் (பகுப்பாய்வு ஒப்புதல் மறுக்கப்பட்டிருந்தால் “anon” என்ற குறி), ஒவ்வொரு பக்க ஏற்றத்திற்குமான அமர்வு அடையாள எண் மற்றும் நேர முத்திரைகள், பக்க முகவரி மற்றும் தலைப்பு, வந்த மூலப் பக்கம் மற்றும் UTM பிரச்சார அளவுருக்கள், உலாவியின் மொழி மற்றும் திரை அளவு. மேலும், SDK மூலம் அனுப்பப்படும் விளையாட்டு நிகழ்வுகளில் மொழித் தேர்வு, விளையாட்டுத் தொடக்கம், தொடர்ச்சி மற்றும் மீள்தொடக்கம், பணி நிறைவு, விளையாட்டு நிறைவு மற்றும் பகிர்வு முயற்சிகள் அடங்கும்; அவற்றுடன் தேர்ந்தெடுத்த மொழி, பணியின் பெயர், சரிசெய்யப்பட்ட அறைகளின் எண்ணிக்கை, பணியின் கால அளவு, ஏற்றப்பட்ட பரிசுகளின் எண்ணிக்கை மற்றும் பகிர்வு முறை போன்ற எளிய விவரங்களே செல்லும். கூடுதலாக, SDK தானாகவே பக்கம் ஏற்றப்படும்போது “page_view” நிகழ்வையும், பக்கம் மூடப்படும்போது அல்லது வெளியேறும்போது மொத்த மற்றும் தெரிந்த கால அளவுகளுடன் “session_end” நிகழ்வையும் பதிவு செய்யும்.',
          'உங்கள் வாழ்த்து அட்டைச் செய்தி, பெறுநர் பெயர், அனுப்புநர் பெயர் அல்லது தொடர்புத் தகவல்கள் பகுப்பாய்வு நிகழ்வுகளில் ஒருபோதும் இடம்பெறாது. விளம்பர நெட்வொர்க்குகளை நாங்கள் பயன்படுத்துவதில்லை; இந்தப் பகுப்பாய்வுத் தகவலை நாங்கள் விற்பதுமில்லை.',
          'நிகழ்வுகள் சிறிய தொகுதிகளாகத் தொகுக்கப்பட்டு Google Apps Script முகவரிக்கு (script.google.com-இல் ஹோஸ்ட் செய்யப்பட்டுள்ளது) அனுப்பப்படும். அனுப்புதல் தோல்வியடைந்தால், SDK சிறிது நேரம் இடைவெளிகளுடன் மீண்டும் முயன்று பின்னர் நிகழ்வுகளை அமைதியாகக் கைவிடும். பகுப்பாய்வுத் தோல்விகள் விளையாட்டின் செயல்பாட்டை ஒருபோதும் தடைசெய்யாது.',
          'ஒப்புதல் கட்டுப்பாடு: DTCampaign SDK-யில் “dtc_consent” என்ற localStorage விசையில் சேமிக்கப்படும் ஒப்புதல் அமைப்பு உள்ளது; அதை DTCampaign.setConsent(false) மூலம் நிர்வகிக்கலாம். பகுப்பாய்வு ஒப்புதல் மறுக்கப்பட்டால், SDK பார்வையாளர் அடையாள எண்ணை உருவாக்குவதோ சேமிப்பதோ இல்லை; நிகழ்வுகள் “anon” என்ற அநாமதேயக் குறியுடன் அனுப்பப்படும்.',
        ],
      },
      {
        heading: '2. உலாவியின் உள்ளூர் சேமிப்பு (Local Storage)',
        paragraphs: [
          'அடுத்தடுத்த வருகைகளிலும் சிறந்த அனுபவத்தை வழங்கவும், விளையாட்டையும் அதன் பகுப்பாய்வையும் இயக்கவும், சில விருப்பங்களும் முன்னேற்றமும் பகுப்பாய்வு அடையாள எண்களும் உங்கள் உலாவியின் localStorage-இல் சேமிக்கப்படுகின்றன. சேமிக்கப்பட்ட மதிப்புகள் உங்கள் சாதனத்திலேயே இருக்கும்; SDK அனுப்பும் பகுப்பாய்வு நிகழ்வுகள் பிரிவு 1-இல் விளக்கப்பட்டுள்ளன:',
        ],
        bullets: [
          'நீங்கள் தேர்ந்தெடுத்த மொழி (தமிழ் அல்லது English).',
          'கணினி அனுபவப் பரிந்துரைச் செய்தியை நீங்கள் மூடியுள்ளீர்களா என்ற நிலை.',
          'ஒலி இயக்க / நிறுத்த அமைப்பு.',
          'தற்போதைய தொழிற்சாலை சீரமைப்பு முன்னேற்றம் (முடிக்கப்பட்ட அறைகள், செலவான நேரம், ஏற்றப்பட்ட பரிசுகள்). "மீண்டும் தொடங்கு" அல்லது "தொழிற்சாலையை மீட்டமை" என்பதைத் தேர்ந்தெடுத்தால் இது தானாக அழிக்கப்படும்.',
          'DTCampaign SDK-யின் பகுப்பாய்வு விசைகள்: “dtc_vid” (பகுப்பாய்வு ஒப்புதல் அனுமதிக்கப்பட்டால் மட்டுமே சேமிக்கப்படும் சீரற்ற பார்வையாளர் அடையாள எண்) மற்றும் “dtc_consent” (உங்கள் ஒப்புதல் விருப்பம்). ஒப்புதல் மறுக்கப்பட்டிருந்தால் பார்வையாளர் அடையாள எண் எதுவும் சேமிக்கப்படாது.',
        ],
      },
      {
        heading: '3. கிறிஸ்துமஸ் வாழ்த்து அட்டைகள்',
        paragraphs: [
          'வாழ்த்து அட்டையில் நீங்கள் உள்ளிடும் பெறுநர் பெயர், அனுப்புநர் பெயர் மற்றும் வாழ்த்துச் செய்தி ஆகியவை அனைத்தும் உங்கள் உலாவியிலேயே HTML5 Canvas மூலம் படமாக உருவாக்கப்படுகின்றன. நீங்கள் உள்ளிடும் வாழ்த்துச் செய்தியும் பெயர்களும் பகுப்பாய்வு SDK-க்கோ எங்கள் சேவையகத்திற்கோ அனுப்பப்படுவதில்லை.',
          'நீங்கள் "பகிரவும்" என்பதைத் தொட்டு உங்கள் சாதனத்தின் பகிர்வுப் பலகையில் ஒரு இடத்தைத் தேர்ந்தெடுக்கும்போது மட்டுமே உங்கள் தனிப்பயன் அட்டை பகிரப்படும். பகிராமல் பக்கத்தை மீண்டும் ஏற்றினாலோ புதிய ஆட்டத்தைத் தொடங்கினாலோ பகிரப்படாத அட்டைத் திருத்தங்கள் நீக்கப்படும்.',
        ],
      },
      {
        heading: '4. உள்ளடக்கத்தைப் பகிர்தல்',
        paragraphs: [
          'நீங்கள் "பகிரவும்" பொத்தானைத் தொடும்போது, விளையாட்டு உங்கள் தனிப்பயன் வாழ்த்து அட்டையை JPEG (அல்லது PNG மாற்று) படமாக உருவாக்கி, https://guessme.co/ என்ற இணைப்பைக் கொண்ட உங்கள் தேர்ந்தெடுத்த மொழியின் சுருக்கமான வாழ்த்துச் செய்தியுடன் இணைக்கிறது. ஆதரிக்கப்படும்போது, படக் கோப்பும் சுருக்கமான செய்தியும் நேரடியாக உங்கள் இயக்க முறைமை அல்லது உலாவியின் இயல்பான பகிர்வு வசதிக்கு (Web Share API) வழங்கப்படும். நேரடிப் படப் பகிர்வு ஆதரிக்கப்படாத உலாவிகளில், அட்டைப் படத்தைச் சேமிக்கவும் சுருக்கமான செய்தியை நகலெடுக்கவும் வாய்ப்புகள் வழங்கப்படும்; பிறகு அவற்றை நீங்களே பகிரலாம்.',
          'உங்கள் அட்டைப் படத்தையோ பகிரப்பட்ட உள்ளடக்கத்தையோ விளையாட்டு எங்கள் சேவையகத்திற்கு அனுப்புவதில்லை; உங்கள் அட்டை உள்ளடக்கம் எதுவும் பகுப்பாய்வு முகவரிக்கும் அனுப்பப்படுவதில்லை. நீங்கள் மூன்றாம் தரப்பு செயலி மூலம் (எ.கா. செய்தி செயலி, சமூக வலைதளம் அல்லது மின்னஞ்சல்) பகிரத் தேர்ந்தெடுத்தால், அந்தச் செயலியின் தனியுரிமைக் கொள்கையே பகிரப்பட்ட உள்ளடக்கத்திற்குப் பொருந்தும். GuessMe இணைப்பு உரை வடிவில் மட்டுமே சேர்க்கப்படுகிறது; விளையாட்டு guessme.co-வை அணுகுவதில்லை.',
        ],
      },
      {
        heading: '5. மூன்றாம் தரப்பு சேவைகள் மற்றும் வெளிப்புற இணைப்புகள்',
        paragraphs: [
          'தமிழ் மற்றும் ஆங்கில எழுத்துருக்கள் எல்லா சாதனங்களிலும் அழகாகவும் தெளிவாகவும் தெரிய, Google Fonts (fonts.googleapis.com மற்றும் fonts.gstatic.com) மூலம் எழுத்துருக்கள் ஏற்றப்படுகின்றன. எழுத்துருக் கோப்புகளை உங்கள் உலாவி பதிவிறக்கும்போது, Google நிறுவனத்தின் தனியுரிமைக் கொள்கைக்கு உட்பட்டு IP முகவரி மற்றும் உலாவி விவரம் போன்ற வழக்கமான தொழில்நுட்ப இணைப்புத் தகவல்கள் Google-க்குச் செல்லும்.',
          'DTCampaign பகுப்பாய்வு SDK நிகழ்வுத் தொகுதிகளை D’Tactics IT-இன் பகுப்பாய்விற்காக இயக்கப்படும் script.google.com-இல் உள்ள Google Apps Script வலைப் பயன்பாட்டு முகவரிக்கு அனுப்புகிறது. அந்தக் கோரிக்கைகளை வழங்கும் போது Google-இன் ஹோஸ்டிங் உள்கட்டமைப்பு தொழில்நுட்ப இணைப்புத் தகவல்களை Google-இன் தனியுரிமைக் கொள்கைக்கு உட்பட்டு செயலாக்கலாம்.',
          'இந்தச் செயலியில் D’Tactics IT இணையதளத்திற்கான (https://dtacticsit.com/) வெளிப்புற இணைப்பு உள்ளது. பகிரப்படும் வாழ்த்துச் செய்திகளில் https://guessme.co/ என்ற இணைப்பும் உரையாக இடம்பெறுகிறது. இந்த வெளிப்புற இணைப்புகளைத் திறப்பது உங்களை விளையாட்டிற்கு வெளியே உள்ள வெளிப்புற இணையதளங்களுக்கு அழைத்துச் செல்லும்; அவை அவற்றின் சொந்த விதிமுறைகளுக்கும் தனியுரிமை நடைமுறைகளுக்கும் உட்பட்டவை.',
        ],
      },
      {
        heading: '6. உங்கள் தரவையும் தனியுரிமையையும் நிர்வகித்தல்',
        paragraphs: [
          'உங்கள் சாதனத்தில் சேமிக்கப்படும் தகவல்களின் கட்டுப்பாடு உங்களிடமே உள்ளது. எப்போது வேண்டுமானாலும் "மீண்டும் தொடங்கு" மூலம் விளையாட்டு முன்னேற்றத்தை அழிக்கலாம், அமைப்புகளில் மொழியை மாற்றலாம் அல்லது உலாவியின் அமைப்புகளில் (site data) இந்த விளையாட்டின் உள்ளூர் தரவை (விருப்பங்கள், சேமிக்கப்பட்ட முன்னேற்றம் மற்றும் DTCampaign பகுப்பாய்வு விசைகள்) முழுமையாக நீக்கலாம்.',
          'பகுப்பாய்வு SDK அதன் ஒப்புதல் அமைப்பையும் மதிக்கிறது: ஒப்புதல் மறுக்கப்பட்டிருந்தால் (dtc_consent “false” என அமைக்கப்பட்டால்), அது பார்வையாளர் அடையாள எண்ணைச் சேமிக்காது; நிகழ்வுகள் “anon” என்ற அநாமதேயக் குறியுடன் அனுப்பப்படும்.',
        ],
      },
      {
        heading: '7. இணையதளம் மற்றும் தொடர்புத் தகவல்',
        paragraphs: [
          'D’Tactics IT குறித்த அதிகாரப்பூர்வ தகவல்களுக்கு அல்லது தொடர்புக்கு https://dtacticsit.com/ என்ற இணையதளத்தைப் பார்வையிடவும்.',
        ],
      },
    ],
  },
};

export const TERMS_AND_CONDITIONS: Record<Language, LegalDocument> = {
  en: {
    title: 'Terms & Conditions',
    intro:
      'By accessing or playing Shift at the North Pole (powered by D’Tactics IT), you agree to the following simple, fair terms governing use of this browser game.',
    sections: [
      {
        heading: '1. Game Usage',
        paragraphs: [
          'Shift at the North Pole is provided for personal, non-commercial entertainment directly in your web browser. You may play the game, explore the workshop, and create and share personal Christmas greeting cards using the built-in greeting card feature.',
        ],
      },
      {
        heading: '2. Acceptable Use',
        paragraphs: [
          'When using this game or customizing greeting cards to share with others, you agree not to:',
        ],
        bullets: [
          'Use the greeting card generator to create unlawful, abusive, defamatory, or harmful content. You are solely responsible for any custom messages you write and share.',
          'Attempt to disrupt, overload, interfere with, or bypass the normal functioning or security of the hosted application.',
          'Use the game or its branding in a misleading manner that implies unauthorized official endorsement.',
        ],
      },
      {
        heading: '3. Intellectual Property & Assets',
        paragraphs: [
          'The game code, layout, artwork, illustrations, synthesized audio design, localized text, and the “Shift at the North Pole” presentation are protected by applicable intellectual property rights. “D’Tactics IT” is the brand name of its respective owner.',
          'You may share greeting cards you personalize for personal festive greetings, provided you do not resell the underlying artwork or redistribute the game itself as your own commercial product without permission.',
        ],
      },
      {
        heading: '4. Disclaimer of Warranties',
        paragraphs: [
          'This game is provided on an “as is” and “as available” basis without warranties of any kind, whether express or implied, including implied warranties of merchantability, fitness for a particular purpose, or uninterrupted, error-free availability.',
          'Visual rendering, font loading, audio playback, native file sharing capabilities and analytics delivery depend on your browser, operating system, network connection and device.',
        ],
      },
      {
        heading: '5. Limitation of Liability',
        paragraphs: [
          'To the maximum extent permitted by applicable law, D’Tactics IT and the creators of this game shall not be liable for any indirect, incidental, special, or consequential damages, or loss of locally stored progress, arising out of or related to your use of or inability to use this game.',
        ],
      },
      {
        heading: '6. Third-Party Links & Resources',
        paragraphs: [
          'This application loads web typography from Google Fonts, loads the DTCampaign Analytics SDK from /shared/analytics.js and sends usage events (as described in the Privacy Policy) to a Google Apps Script receiver at script.google.com, and links to https://dtacticsit.com/. Shared greeting messages include the text link https://guessme.co/. These third-party services and websites are governed by their own terms and policies, and we are not responsible for their availability or external content.',
        ],
      },
      {
        heading: '7. Changes to These Terms',
        paragraphs: [
          'These terms and the Privacy Policy may be updated from time to time if the game’s features or technical behavior change. Continued use of the game after an update indicates acceptance of the revised terms.',
        ],
      },
    ],
  },

  ta: {
    title: 'விதிமுறைகள் & நிபந்தனைகள்',
    intro:
      'Shift at the North Pole (Powered by D’Tactics IT) உலாவி விளையாட்டைத் திறந்து விளையாடுவதன் மூலம், கீழ்க்காணும் எளிய மற்றும் நியாயமான விதிமுறைகளுக்கு நீங்கள் உடன்படுகிறீர்கள்.',
    sections: [
      {
        heading: '1. விளையாட்டின் பயன்பாடு',
        paragraphs: [
          'Shift at the North Pole என்பது உங்கள் இணைய உலாவியில் தனிப்பட்ட, வணிக நோக்கமற்ற பொழுதுபோக்கிற்காக வழங்கப்படுகிறது. நீங்கள் விளையாட்டை விளையாடலாம், தொழிற்சாலையைச் சரிசெய்யலாம் மற்றும் இதில் உள்ள வசதி மூலம் தனிப்பட்ட கிறிஸ்துமஸ் வாழ்த்து அட்டைகளை உருவாக்கிப் பகிரலாம்.',
        ],
      },
      {
        heading: '2. ஏற்கத்தக்க பயன்பாடு',
        paragraphs: [
          'இந்த விளையாட்டைப் பயன்படுத்தும்போதும், மற்றவர்களுடன் பகிர வாழ்த்து அட்டைகளைத் திருத்தும்போதும் பின்வருவனவற்றைச் செய்ய மாட்டீர்கள் என ஒப்புக்கொள்கிறீர்கள்:',
        ],
        bullets: [
          'சட்டவிரோதமான, அவதூறான, தகாத அல்லது தீங்கு விளைவிக்கும் செய்திகளை உருவாக்க வாழ்த்து அட்டை வசதியைப் பயன்படுத்துதல். நீங்கள் எழுதிப் பகிரும் செய்திகளுக்கு நீங்களே முழுப் பொறுப்பு.',
          'விளையாட்டின் இயல்பான செயல்பாட்டையோ பாதுகாப்பையோ சீர்குலைக்க அல்லது தடுக்க முயற்சித்தல்.',
          'அங்கீகாரமில்லாத அதிகாரப்பூர்வ ஆதரவு உள்ளதைப் போலத் தவறாகக் காட்டும் வகையில் விளையாட்டையோ அதன் பெயரையோ பயன்படுத்துதல்.',
        ],
      },
      {
        heading: '3. அறிவுசார் சொத்துரிமை மற்றும் கலைப்பொருட்கள்',
        paragraphs: [
          'இந்த விளையாட்டின் நிரல் குறியீடு, வடிவமைப்பு, ஓவியங்கள், ஒலி அமைப்பு, மொழிபெயர்ப்புகள் மற்றும் "Shift at the North Pole" படைப்பு ஆகியவை உரிய அறிவுசார் சொத்துரிமைச் சட்டங்களால் பாதுகாக்கப்படுகின்றன. "D’Tactics IT" என்ற பெயர் அதன் உரிமையாளருக்குச் சொந்தமானது.',
          'தனிப்பட்ட பண்டிகை வாழ்த்துகளுக்காக நீங்கள் உருவாக்கிய வாழ்த்து அட்டைகளைப் பகிரலாம்; ஆனால் அனுமதியின்றி விளையாட்டின் மூல ஓவியங்களை விற்கவோ அல்லது விளையாட்டை உங்கள் வணிகத் தயாரிப்பாக மறுபகிர்வு செய்யவோ கூடாது.',
        ],
      },
      {
        heading: '4. உத்தரவாத மறுப்பு',
        paragraphs: [
          'இந்த விளையாட்டு "உள்ளது உள்ளபடியே" (as is) மற்றும் "கிடைக்கும் நிலையில்" (as available) எந்தவித வெளிப்படையான அல்லது மறைமுக உத்தரவாதமும் இன்றி வழங்கப்படுகிறது. தடையற்ற அல்லது பிழையற்ற இயக்கம் குறித்த எந்த உத்தரவாதமும் இல்லை.',
          'காட்சித் தரம், எழுத்துரு ஏற்றம், ஒலி, நேரடிப் படப் பகிர்வு மற்றும் பகுப்பாய்வுத் தகவல் அனுப்புதல் ஆகியவை நீங்கள் பயன்படுத்தும் உலாவி, இயக்க முறைமை, வலையமைப்பு இணைப்பு மற்றும் சாதனத்தைப் பொறுத்து மாறுபடும்.',
        ],
      },
      {
        heading: '5. பொறுப்பு வரம்பு',
        paragraphs: [
          'பொருந்தும் சட்டத்தால் அனுமதிக்கப்பட்ட அதிகபட்ச அளவிற்கு, இந்த விளையாட்டைப் பயன்படுத்துவதாலோ பயன்படுத்த முடியாததாலோ ஏற்படும் நேரடியற்ற அல்லது தற்செயலான இழப்புகளுக்கும், உங்கள் உலாவியில் சேமிக்கப்பட்ட முன்னேற்றம் அழிவதற்கும் D’Tactics IT மற்றும் இதன் உருவாக்குநர்கள் பொறுப்பல்ல.',
        ],
      },
      {
        heading: '6. மூன்றாம் தரப்பு இணைப்புகள் மற்றும் வளங்கள்',
        paragraphs: [
          'இந்தச் செயலி Google Fonts மூலம் எழுத்துருக்களை ஏற்றுகிறது, /shared/analytics.js-இலிருந்து DTCampaign Analytics SDK-ஐ ஏற்றி, script.google.com-இல் உள்ள Google Apps Script பெறுநருக்குப் பயன்பாட்டு நிகழ்வுகளை (தனியுரிமைக் கொள்கையில் விளக்கப்பட்டபடி) அனுப்புகிறது; மேலும் https://dtacticsit.com/ இணையதளத்திற்கான இணைப்பையும் கொண்டுள்ளது. பகிரப்படும் வாழ்த்துச் செய்திகளில் https://guessme.co/ என்ற உரை இணைப்பு இடம்பெறுகிறது. இந்த மூன்றாம் தரப்பு சேவைகளும் இணையதளங்களும் அவற்றின் சொந்த விதிமுறைகளுக்கும் கொள்கைகளுக்கும் உட்பட்டவை.',
        ],
      },
      {
        heading: '7. விதிமுறைகளில் மாற்றங்கள்',
        paragraphs: [
          'விளையாட்டின் அம்சங்கள் அல்லது தொழில்நுட்ப செயல்பாட்டில் மாற்றங்கள் செய்யப்படும்போது இந்த விதிமுறைகளும் தனியுரிமைக் கொள்கையும் அவ்வப்போது புதுப்பிக்கப்படலாம். புதுப்பிப்பிற்குப் பிறகும் விளையாட்டைத் தொடர்ந்து பயன்படுத்துவது புதிய விதிமுறைகளை ஏற்பதாகக் கருதப்படும்.',
        ],
      },
    ],
  },
};
