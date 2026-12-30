import React, { useState } from 'react';

// Step-by-step help for readers, in English and Tamil. Used on the order page, in "My library",
// inside the reader (? Help button) and on the /how-to-read page.
const LANG_KEY = 'dip_help_lang';

const TEXT = {
  en: {
    title: 'How to read your e-book',
    intro: 'Your e-book opens on this website, in your phone or computer browser. There is nothing to download or install.',
    sections: [
      ['1. Open your book', [
        'Go to the website and tap "Login" or "My library". Type the email you used when you bought the book. We send a 6-digit code to that email. Type the code.',
        'Tap your book, then tap "Read now →". You can also tap "Read now" on your order page, or the link in your order email.',
        'Check your Spam or Promotions folder if the code email does not arrive.',
      ]],
      ['2. Turn the pages', [
        'Phone: tap the right side of the page to go forward and the left side to go back. You can also drag the page corner like a real book.',
        'Use the ‹ and › buttons at the bottom, or slide the bar at the bottom to jump anywhere in the book.',
        'Computer: use the ← and → arrow keys, or Space for the next page. On a wide screen you see two pages, like an open book.',
      ]],
      ['3. Settings (⚙ button, top right)', [
        'Theme: Light (white page), Sepia (soft yellow, easy on the eyes) or Dark (for reading at night).',
        'Page size: tap A− to make the page smaller or A+ to make it bigger, or slide the bar. When the page is bigger than the screen, scroll with your finger to move around, and use the arrow buttons to turn pages. Page size goes back to 100% each time you open the book.',
        'Brightness: slide to make the page dimmer or brighter.',
        'Go to page: type a page number and tap "Go".',
        'Reset to default: puts everything back as it was at the start.',
      ]],
      ['4. Good to know', [
        'The book remembers the page where you stopped. It opens on that page next time on the same phone or computer.',
        'You need an internet connection to read. If a page says "Could not load this page", check your internet and turn to the page again.',
        'If you switch to another app or window, the book hides itself to protect it. Come back and tap "Reading paused" to continue.',
        'The e-book is for your own reading only. It cannot be downloaded, printed or copied, and it opens on a limited number of devices.',
        'If you changed your phone or need help, write to davidrajpublications@gmail.com or call +91 9994401291.',
      ]],
    ],
  },
  ta: {
    title: 'உங்கள் மின்னூலை எப்படிப் படிப்பது',
    intro: 'உங்கள் மின்னூல் இந்த இணையதளத்திலேயே, உங்கள் தொலைபேசி அல்லது கணினியின் பிரவுசரில் திறக்கும். எதையும் பதிவிறக்கம் (download) செய்யவோ நிறுவவோ தேவையில்லை.',
    sections: [
      ['1. புத்தகத்தைத் திறக்க', [
        'இணையதளத்தில் "Login" அல்லது "My library" என்பதைத் தொடவும். புத்தகம் வாங்கும்போது கொடுத்த மின்னஞ்சலை (email) உள்ளிடவும். அந்த மின்னஞ்சலுக்கு 6 இலக்க குறியீடு (code) வரும். அதை உள்ளிடவும்.',
        'உங்கள் புத்தகத்தைத் தொட்டு, "Read now →" என்பதைத் தொடவும். ஆர்டர் பக்கத்திலுள்ள "Read now" அல்லது ஆர்டர் மின்னஞ்சலிலுள்ள இணைப்பையும் பயன்படுத்தலாம்.',
        'குறியீடு மின்னஞ்சல் வரவில்லை என்றால் Spam அல்லது Promotions பகுதியைப் பாருங்கள்.',
      ]],
      ['2. பக்கங்களைத் திருப்ப', [
        'தொலைபேசி: முன்னே செல்ல பக்கத்தின் வலது பக்கத்தையும், பின்னே செல்ல இடது பக்கத்தையும் தொடவும். நிஜப் புத்தகம் போல பக்கத்தின் மூலையை இழுத்தும் திருப்பலாம்.',
        'கீழே உள்ள ‹ மற்றும் › பொத்தான்களைப் பயன்படுத்தலாம். அல்லது கீழேயுள்ள கோட்டை நகர்த்தி புத்தகத்தின் எந்தப் பக்கத்திற்கும் உடனே செல்லலாம்.',
        'கணினி: ← மற்றும் → அம்புக்குறி விசைகளை அல்லது அடுத்த பக்கத்திற்கு Space விசையை அழுத்தவும். அகலமான திரையில் திறந்த புத்தகம் போல இரண்டு பக்கங்கள் தெரியும்.',
      ]],
      ['3. செட்டிங்ஸ் (வலது மேல் மூலையில் ⚙ பொத்தான்)', [
        'Theme: Light (வெள்ளைப் பக்கம்), Sepia (மென்மையான மஞ்சள் நிறம், கண்களுக்கு இதமானது), Dark (இரவில் படிக்க).',
        'Page size (பக்க அளவு): பக்கத்தைச் சிறிதாக்க A− ஐயும், பெரிதாக்க A+ ஐயும் தொடவும். அல்லது கோட்டை நகர்த்தவும். பக்கம் திரையை விடப் பெரிதாக இருந்தால், விரலால் நகர்த்திப் பார்க்கலாம்; பக்கம் திருப்ப அம்புக்குறி பொத்தான்களைப் பயன்படுத்தவும். ஒவ்வொரு முறை புத்தகத்தைத் திறக்கும்போதும் அளவு 100% ஆக மாறிவிடும்.',
        'Brightness (ஒளி): பக்கத்தை மங்கலாக அல்லது பிரகாசமாக்க கோட்டை நகர்த்தவும்.',
        'Go to page: பக்க எண்ணை உள்ளிட்டு "Go" என்பதைத் தொடவும்.',
        'Reset to default: எல்லாவற்றையும் ஆரம்ப நிலைக்குக் கொண்டுவரும்.',
      ]],
      ['4. தெரிந்து கொள்ள வேண்டியவை', [
        'நீங்கள் நிறுத்திய பக்கத்தை புத்தகம் நினைவில் வைத்திருக்கும். அதே தொலைபேசி அல்லது கணினியில் அடுத்த முறை அந்தப் பக்கத்திலேயே திறக்கும்.',
        'படிக்க இணைய இணைப்பு (internet) தேவை. "Could not load this page" என்று வந்தால், இணையத்தைச் சரிபார்த்து மீண்டும் அந்தப் பக்கத்திற்குச் செல்லவும்.',
        'வேறு செயலி அல்லது வேறு window க்கு மாறினால், புத்தகத்தைப் பாதுகாக்க அது தானாக மறைந்துவிடும். திரும்பி வந்து "Reading paused" என்பதைத் தொட்டால் தொடரலாம்.',
        'இந்த மின்னூல் உங்கள் சொந்த வாசிப்புக்கு மட்டுமே. இதைப் பதிவிறக்கவோ, அச்சிடவோ, நகலெடுக்கவோ முடியாது. குறைந்த எண்ணிக்கையிலான சாதனங்களில் மட்டுமே திறக்கும்.',
        'தொலைபேசியை மாற்றியிருந்தால் அல்லது உதவி தேவைப்பட்டால் davidrajpublications@gmail.com க்கு எழுதவும் அல்லது +91 9994401291 ஐ அழைக்கவும்.',
      ]],
    ],
  },
};

export default function ReadGuide({ open = false, compact = false }) {
  const [lang, setLang] = useState(() => { try { return localStorage.getItem(LANG_KEY) || 'en'; } catch { return 'en'; } });
  const pick = (l) => { setLang(l); try { localStorage.setItem(LANG_KEY, l); } catch { /* private mode */ } };
  const t = TEXT[lang];
  return (
    <div className={`rguide ${compact ? 'compact' : ''}`} lang={lang === 'ta' ? 'ta' : 'en'}>
      <div className="rguide-head">
        <h2>{t.title}</h2>
        <div className="rguide-lang" role="group" aria-label="Language">
          <button type="button" className={lang === 'en' ? 'on' : ''} onClick={() => pick('en')}>English</button>
          <button type="button" className={lang === 'ta' ? 'on' : ''} onClick={() => pick('ta')}>தமிழ்</button>
        </div>
      </div>
      <p>{t.intro}</p>
      {t.sections.map(([h, items], i) => (
        <details key={`${lang}${i}`} open={open || i === 0}>
          <summary>{h}</summary>
          <ul>{items.map((x, j) => <li key={j}>{x}</li>)}</ul>
        </details>
      ))}
    </div>
  );
}
