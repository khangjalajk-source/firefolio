# Firebase सेटअप गाइड (FireFolio)

यह गाइड FireFolio (Arjun Dev Studio पोर्टफोलियो) प्रोजेक्ट के लिए Firebase बैकएंड तैयार करने के सभी चरण बताता है। सभी निर्देश हिन्दी में हैं और डेवलपर-फ्रेंडली स्पष्टीकरण के साथ दिए गए हैं।

## 0. आवश्यकताएँ
- Google खाता (Firebase Console उपयोग के लिए)
- लोकल मशीन पर Node.js (कम से कम 18.x) इंस्टॉल
- VS Code / IDE और git (डिप्लॉयमेंट के लिए वैकल्पिक)

---

## 1. Firebase प्रोजेक्ट बनाना
1. https://console.firebase.google.com खोलें → “Add project” पर क्लिक करें।
2. प्रोजेक्ट नाम दें (उदा. `firefolio-dev`), Google Analytics वैकल्पिक रखें।
3. प्रोजेक्ट तैयार होने के बाद **Project settings → General** में जाएँ।
4. `Your apps` सेक्शन में “Web” (</>) ऐप जोड़ें।
   - App nickname: `firefolio-web`
   - Hosting setup अभी Optional (बाद में) → “Register app” → “Next” पर क्लिक करें।
5. “Firebase SDK snippet” → “Config” सेक्शन में बताए गए मान (apiKey, authDomain, projectId, आदि) कॉपी करें।

---

## 2. Firebase कॉन्फ़िग कोड (config.js)
1. FireFolio प्रोजेक्ट में `firebase-config.example.js` पहले से उपलब्ध है।
2. उसे कॉपी करके **`firebase-config.js`** नाम से नई फ़ाइल बनाएं (Git पर commit न करें)।
3. कॉपी किए गए मान पेस्ट करें:
   ```js
   window.__FIREBASE_ENV = {
     apiKey: "...",
     authDomain: "...",
     projectId: "...",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "...",
     measurementId: "..."
   };
   ```
4. `firebase-config.js` को **Netlify/Firebase Hosting पर डिप्लॉय से पहले** auto-generate करने के लिए build script लिखना बेहतर (Deployment गाइड देखें)।

---

## 3. Firestore डेटाबेस सेटअप
1. Firebase Console → Build → Firestore Database → “Create database”
   - Mode: **Production**
   - Cloud Firestore location: region चुनें (उदा. `asia-south1`)
2. पहली बार “Start in production mode” चुनने पर कुछ default rules सेट होते हैं। Rules अगले सेक्शन में अपडेट करेंगे।
3. Firestore → “Start collection” पर क्लिक करें और निम्न collections बनाएँ:
   - `projects`
   - `journalEntries`
   - `testimonials`
   - `inquiries`

### 3.1 कलेक्शन फ़ील्ड्स (सिफ़ारिश)
- **projects**:
  - `title` (string)
  - `tagline` (string)
  - `description` (string)
  - `stack` (string)
  - `impact` (string)
  - `liveUrl` (string, optional)
  - `repoUrl` (string, optional)
  - `order` (number)
  - `createdAt` (timestamp)
- **journalEntries**:
  - `title` (string)
  - `summary` (string)
  - `readingTime` (number)
  - `publishedOn` (string, ISO date)
  - `createdAt` (timestamp)
- **testimonials**:
  - `client` (string)
  - `role` (string)
  - `quote` (string)
  - `createdAt` (timestamp)
- **inquiries**:
  - `name` (string)
  - `email` (string)
  - `interest` (string)
  - `message` (string)
  - `submittedAt` (timestamp)

> Note: Firestore schema flexible है, पर UI और Admin dashboard इन फ़ील्ड्स को expect करते हैं।

---

## 4. Firestore Security Rules
डिफ़ॉल्ट rules read/write block कर देती हैं। इसलिए production-ready rules सेट करें:

1. Firebase Console → Firestore Database → Rules टैब
2. निम्न नियम पेस्ट करें:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /projects/{doc} {
         allow read: if true;  // public projects
         allow write: if request.auth != null;
       }

       match /journalEntries/{doc} {
         allow read: if true;
         allow write: if request.auth != null;
       }

       match /testimonials/{doc} {
         allow read: if true;
         allow write: if request.auth != null;
       }

       match /inquiries/{doc} {
         allow create: if true;  // पब्लिक contact form insert
         allow read, update, delete: if request.auth != null;
       }
     }
   }
   ```
3. Publish पर क्लिक करें। अब public read और authenticated write संभव है और contact form insert open है।

यदि additional सुरक्षा चाहिए (उदा. रोल/claims आधारित), rules में custom conditions जोड़ें।

---

## 5. Firebase Authentication
Admin dashboard Email/Password auth का उपयोग करता है।

1. Console → Build → Authentication → Get started
2. Sign-in method → “Email/Password” enable करें (Passwordless optional)
3. Users टैब → “Add user” से admin अकाउंट बनाएँ (strong पासवर्ड)।
4. सुरक्षा हेतु 2FA enable करें (optional): Auth → Settings → “Multi-factor authentication” → SMS या TOTP enable।

---

## 6. Firebase CLI (Deployment या automation के लिए)
1. CLI इंस्टॉल: `npm install -g firebase-tools`
2. Login: `firebase login`
3. प्रोजेक्ट जोड़ें: `firebase use --add` → प्रोजेक्ट चुनें → alias (उदा. `prod`).
4. Firestore नियम और होस्टिंग config sync करने हेतु `firebase init firestore hosting` (यदि Firebase Hosting इस्तेमाल करेंगे तो)।

---

## 7. Netlify (या अन्य static host) पर environment variables
यदि Netlify/ Vercel पर deploy कर रहे हैं:
1. Netlify Dashboard → Site → Site settings → Build & deploy → Environment → Edit variables
2. जोड़ें:
   - `FIREBASE_API_KEY`
   - `FIREBASE_AUTH_DOMAIN`
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_STORAGE_BUCKET`
   - `FIREBASE_MESSAGING_SENDER_ID`
   - `FIREBASE_APP_ID`
   - `FIREBASE_MEASUREMENT_ID`
3. Build command में `firebase-config.js` generate करने के लिए script लिखें (Deploy गाइड में उदाहरण)।

---

## 8. लोकल टेस्टिंग
1. लोकल सर्वर (VS Code Live Server) पे `firefolio/index.html` खोलें → ensure `firebase-config.js` मौजूद है।
2. Console में errors देखें। Missing config या rules मुद्दों की पहचान आसान होगी।
3. Admin panel (`firefolio/admin.html`) खोलकर admin email/password से login टेस्ट करें।

---

## 9. संसाधन
- [Firebase Firestore Docs](https://firebase.google.com/docs/firestore)
- [Firebase Auth Docs](https://firebase.google.com/docs/auth)
- [Firebase Hosting Docs](https://firebase.google.com/docs/hosting)
- [Firebase Emulator Suite](https://firebase.google.com/docs/emulator-suite) – लोकल testing के लिए।

---

अगला चरण: Deployment Roadmap (Netlify/Firebase Hosting) देखें और production-ready build तैयार करें।
