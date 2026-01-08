# FireFolio डिप्लॉयमेंट रोडमैप (Firebase + Netlify)

यह गाइड FireFolio (Firebase backend + static frontend) को लोकल टेस्ट से लेकर प्रोडक्शन डिप्लॉयमेंट तक ले जाने के लिए तैयार किया गया है। इसे क्रम में फॉलो करें।

---

## 1. प्रोजेक्ट तैयार करें
1. रिपोज़िटरी डाउनलोड या क्लोन करें (`firefolio` फ़ोल्डर)।
2. `firebase-config.example.js` को कॉपी करके उसी फ़ोल्डर में `firebase-config.js` बनाएँ और Firebase Web app config पेस्ट करें (FIREBASE_SETUP_GUIDE देखें)।
3. `.gitignore` में `firebase-config.js` जोड़ें ताकि keys वर्शन कंट्रोल में न जाएँ।

---

## 2. Firebase सेटअप (संक्षिप्त री-कैप)
- Firestore collections: `projects`, `journalEntries`, `testimonials`, `inquiries`.
- Firestore rules: सार्वजनिक read + authenticated लिखना (गाइड देखें)।
- Authentication: Email/Password method enable करें और admin user बनाएँ।
- यदि Firebase Hosting उपयोग करना है तो CLI (`firebase init hosting`) setup करें।

विस्तृत जानकारी के लिए `FIREBASE_SETUP_GUIDE.md` फॉलो करें।

---

## 3. लोकल परीक्षण
1. `firefolio` डायरेक्टरी में लोकल सर्वर चलाएँ (उदा. `npx serve .` या VS Code Live Server)।
2. `index.html` खोलें:
   - Projects, Journal, Testimonials सेक्शन Firestore से काम कर रहे हैं या नहीं देखें।
   - Contact form submit करने पर Firestore के `inquiries` कलेक्शन में नई एंट्री आ रही है या नहीं चेक करें।
3. `admin.html` खोलें:
   - Firebase config न होने पर warning आनी चाहिए (guard check)।
   - Admin क्रेडेंशियल से लॉगिन करें (Email/Password)।
   - Projects/Journal/Testimonial CRUD टेस्ट करें—रिकॉर्ड add/delete होने चाहिए और metrics अपडेट हों।

---

## 4. Build समय `firebase-config.js` auto-generate करना
Production में keys hardcode न करें। Netlify या Firebase Hosting build स्टेप में यह फ़ाइल generate करें। उदाहरण (Netlify):

**netlify.toml**
```toml
[build]
  command = "npm run build"

[[plugins]]
  package = "@netlify/plugin-sitemap"
```

**package.json** (उदाहरण scripts)
```json
{
  "scripts": {
    "prebuild": "node scripts/write-config.js",
    "build": "cp -r firefolio dist"
  }
}
```

**scripts/write-config.js**
```js
const fs = require("fs");
const path = require("path");

const config = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID,
  measurementId: process.env.FIREBASE_MEASUREMENT_ID
};

const output = `window.__FIREBASE_ENV = ${JSON.stringify(config, null, 2)};`;
fs.writeFileSync(path.join(__dirname, "../firefolio/firebase-config.js"), output);
```

Build से पहले Netlify env vars सेट हों तो यह script `firebase-config.js` बना देगा।

---

## 5. Netlify पर डिप्लॉय
1. Netlify में लॉगिन → “Add new site” → “Import an existing project” (Git से) या “Deploy manually” (zip ड्रैग और ड्रॉप)।
2. यदि Git से deploy कर रहे हैं:
   - Build Command: `npm run build`
   - Publish Directory: `firefolio` या `dist` (आपके build script पर निर्भर)।
   - Environment variables सेक्शन में सभी `FIREBASE_*` keys जोड़ें।
   - Build होने पर Netlify site URL note करें।
3. Zip deploy (learning purpose): सुनिश्चित करें `firebase-config.js` zip में मौजूद हो, पर ध्यान रखें कि keys पब्लिक होंगी।

---

## 6. Firebase Hosting (वैकल्पिक विकल्प)
1. `firebase init hosting`
   - Public directory: `firefolio`
   - Single-page app: `No`
   - GitHub deploy: वैकल्पिक
2. Deploy से पहले `firebase-config.js` generate करें (ऊपर बताए script से)।
3. `firebase deploy --only hosting`

Firestore/Functions deploy करने के लिए CLI से अलग कमांड (यदि आवश्यकता हो)।

---

## 7. अंतिम चेकलिस्ट
- [ ] `index.html` पर projects/journal/testimonials live data दिखा रहे हैं?
- [ ] Contact form submit करने पर Firestore `inquiries` में entry बन रही है?
- [ ] Admin dashboard पर लॉगिन + CRUD + delete काम कर रहे हैं?
- [ ] Firestore rules production mode में हैं और अनधिकृत writes ब्लॉक कर रहे हैं?
- [ ] Netlify साइट HTTPS पर चल रही है और console में कोई error नहीं?
- [ ] `firebase-config.js` repo में commit नहीं हुआ?

---

## 8. SEO और इंडेक्सिंग
1. Netlify साइट URL गूगल में submit करने के लिए Search Console में साइट verify करें।
2. Sitemap बनाएँ (Netlify plugin या मैनुअल) और Search Console में submit करें।
3. कुछ external backlinks (LinkedIn, GitHub README) जोड़ें। Google indexing तेज़ होगी।

---

## 9. उन्नत सुधार (बाद में)
- Cloud Functions से Lead notifications (ईमेल/Slack) भेजना
- Netlify/WAF पर rate-limiting/recaptcha जोड़ना
- Firebase Analytics / Google Analytics integration
- Vercel या Render alternative deploy pipelines

---

**Ready**: अब आप Firebase-powered FireFolio साइट को दुनिया के सामने डिप्लॉय कर सकते हैं।
