# Firebase सेटअप वॉकथ्रू (स्टेप-बाय-स्टेप)

यह दस्तावेज़ Firebase को शून्य से सेटअप करने के हर कदम को विस्तार से समझाता है। उद्देश्य है कि आप बिना किसी भ्रम के Firestore डेटाबेस, Authentication और कॉन्फ़िगरेशन पूरी तरह तैयार कर सकें।

---

## 1. अवलोकन (Overview)

```
┌──────────────────────────────┐
│  Firebase Project            │
│  ╰─ Web App (FireFolio)      │
│     ╰─ Firestore Database    │
│     ╰─ Authentication (Email)│
└──────────────────────────────┘
            │
            ▼
┌──────────────────────────────┐
│  FireFolio Frontend          │
│  (index.html / admin.html)   │
│  Firebase SDK + config.js    │
└──────────────────────────────┘
```

- **Project**: Firebase में आपका कंटेनर जहाँ से सभी सेवाएँ नियंत्रित होंगी।
- **Web App**: FireFolio फ्रंटएंड जो Firebase SDK का उपयोग करेगा।
- **Firestore**: पोर्टफोलियो डेटा (projects, journal, testimonials, inquiries) रखने वाला NoSQL डेटाबेस।
- **Authentication**: Admin panel के लिए Email/Password लॉगिन।

> ⚠️ Firebase में डेटाबेस चुनते समय **Cloud Firestore** चुनें। MongoDB विकल्प Firebase का हिस्सा नहीं है; यदि आपने गलती से MongoDB चुना है तो वापस Firebase Console पर आकर Firestore Database को enable करें।

---

## 2. Firebase Console पर प्रोजेक्ट बनाना

1. ब्राउज़र में https://console.firebase.google.com खोलें।
2. “Add project” या “Create project” बटन दबाएँ।
3. प्रोजेक्ट नाम दें (उदा. `arjun-dev-firefolio`).
4. Google Analytics पूछे तो अभी **Disable** कर सकते हैं (बाद में enable करना संभव है)।
5. “Create project” पर क्लिक करें और provisioning पूरा होने दें।

> जब प्रोजेक्ट तैयार हो जाएगा तो आपको “Continue” बटन दिखेगा।

---

## 3. Web App रजिस्टर करना

1. Firebase Console → Project Overview पेज पर “</>” आइकन (Web) पर क्लिक करें।
2. App nickname: `firefolio-web` (कोई भी समझने योग्य नाम दें)।
3. “Also set up Firebase Hosting” ऑप्शन अभी अनचेक रखें (Netlify यूज़ कर रहे हैं तो आवश्यक नहीं)।
4. “Register app” → अगली स्क्रीन पर Firebase SDK snippet दिखेगा।
5. “Config” टैब चुनें और जो ऑब्जेक्ट दिख रहा हो उसे कॉपी करें (apiKey, authDomain, projectId, आदि)।

**उदाहरण**:
```js
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "arjun-dev-firefolio.firebaseapp.com",
  projectId: "arjun-dev-firefolio",
  storageBucket: "arjun-dev-firefolio.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456",
  measurementId: "G-XYZ123"
};
```

---

## 4. `firebase-config.js` तैयार करना

1. FireFolio प्रोजेक्ट फ़ोल्डर में `firebase-config.example.js` पहले से मौजूद है।
2. इसे कॉपी करके `firebase-config.js` नाम की नई फ़ाइल बनाएँ (Git में commit न करें)।
3. `firebase-config.js` का फॉर्मेट ऐसा होना चाहिए:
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
4. ऊपर कॉपी किए गए config मानों को यहाँ भरें।
5. फ़ाइल सेव करके ब्राउज़र में `firefolio/index.html` खोलकर console में errors चेक करें।

---

## 5. Firestore Database सक्रिय करना

1. Firebase Console → Build → **Firestore Database** पर जाएँ।
2. “Create database” पर क्लिक करें।
3. “Production mode” चुनें → “Next” → Location चुनें (उदा. `asia-south1` या `us-central1`)
4. Database बनने पर आपको Firestore के डैशबोर्ड पर भेज दिया जाएगा।

### 5.1 कलेक्शन बनाना

Firestore एक NoSQL डेटाबेस है। यहाँ हम अलग-अलग collections बनाएँगे:

| Collection | Purpose                        | Example fields |
|------------|--------------------------------|----------------|
| `projects` | पब्लिक पोर्टफोलियो केस स्टडी | title, description, stack, impact, etc. |
| `journalEntries` | जर्नल/ब्लॉग एंट्रीज़ | title, summary, publishedOn |
| `testimonials` | क्लाइंट quotes | client, role, quote |
| `inquiries` | Contact form submissions | name, email, interest, message |

#### स्टेप्स (हर collection के लिए दोहराएँ):
1. “Start collection” पर क्लिक करें।
2. Collection ID टाइप करें (उदा. `projects`).
3. Document ID auto-ID रहने दें।
4. कुछ फ़ील्ड (जैसे `title`, `description`) demo values के साथ add कर सकते हैं ताकि UI टेस्ट किया जा सके।
5. “Save” पर क्लिक करें।

> बाद में अतिरिक्त फ़ील्ड जोड़ना आसान है, पर admin panel ऊपर दिए गए फ़ील्ड्स expect करता है।

---

## 6. Firestore Security Rules सेट करना

1. Firestore Database → “Rules” टैब पर जाएँ।
2. नीचे दिया गया नियम कॉपी-पेस्ट करें:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /projects/{doc} {
         allow read: if true;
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
         allow create: if true;
         allow read, update, delete: if request.auth != null;
       }
     }
   }
   ```
3. “Publish” बटन दबाएँ।

> इन rules से पब्लिक रीड संभव है (portfolio load होगा) और लिखने का अधिकार केवल लॉगिन यूज़र्स को मिलेगा।

---

## 7. Firebase Authentication सेट करना

1. Firebase Console → Build → **Authentication** → “Get started”
2. “Sign-in method” टैब → “Email/Password” enable करें।
3. “Users” टैब में जाकर “Add user”:
   - Email: आपका admin लॉगिन (उदा. `founder@arjundev.com`)
   - Password: strong पासवर्ड
4. (Optional) “Settings” → Multi-factor authentication enable करें।

> Admin panel (admin.html) में यहीं बनाए गए email/password से लॉगिन होगा।

---

## 8. लोकल वेरिफिकेशन चेकलिस्ट

| क्या चेक करना है? | कहाँ देखें? |
|-------------------|-------------|
| `firebase-config.js` लोड हो रहा है? | ब्राउज़र console में `window.__FIREBASE_ENV` देखें। |
| पब्लिक साइट projects दिखा रही है? | `index.html` → Projects सेक्शन। |
| जर्नल और testimonials दिख रहे हैं? | `journalEntries` और `testimonials` कलेक्शन में डमी डेटा रखें। |
| Contact form submission आ रहा है? | फ़ॉर्म सबमिट करें → Firestore `inquiries`. |
| Admin login काम कर रहा है? | `admin.html` → Email/Password लॉगिन करें। |
| CRUD operations? | Admin panel से project जोड़कर Firestore/पब्लिक साइट पर देखें। |

---

## 9. संभावित समस्याएँ और समाधान

| समस्या | कारण | समाधान |
|--------|-------|---------|
| `Firebase: Need to provide options` error | `firebase-config.js` missing | फ़ाइल बनाएँ और keys भरें। |
| `permission-denied` | Rules या Authentication issue | Rules section चेक करें; admin लॉगिन verify करें। |
| Contact form काम नहीं कर रहा | `inquiries` collection absent या rules block | Collection बनाएँ; rules में allow create:true ensure करें। |
| Metrics `--` दिखा रहे हैं | Authenticated नहीं हैं या data खाली है | Admin login करें, data जोड़ें। |

---

## 10. आगे क्या?
- Deployment के लिए `DEPLOYMENT_ROADMAP.md` देखें (Netlify / Firebase Hosting options)।
- Environment variables से `firebase-config.js` automate करने के लिए build script का प्रयोग करें।
- Google Search Console में साइट submit करके indexing तेज़ करें।

---

अब आप Firebase Console में वापस जाकर क्रमवार इन चरणों को पूरा करें। अगर किसी बिंदु पर प्रश्न हो तो उसी सेक्शन की तालिका/डायग्राम देखकर cross-check करें। शुभकामनाएँ!
