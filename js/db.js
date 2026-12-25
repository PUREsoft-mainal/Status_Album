const DB_NAME = 'StatusAlbumDB';
const DB_VERSION = 1;
const STORE_NAME = 'stories';
const APP_FOLDER = 'Status_Album';

// تهيئة مجلد التطبيق على ذاكرة الهاتف (عند التشغيل كـ APK)
async function ensureAppDirectory() {
    try {
        if (!window.Capacitor || !window.Capacitor.Plugins || !window.Capacitor.Plugins.Filesystem) return;
        const { Filesystem } = window.Capacitor.Plugins;
        await Filesystem.mkdir({
            path: 'Status_Album',
            directory: 'DOCUMENTS', // مسار ظاهر ومفتوح: /storage/emulated/0/Documents/Status_Album
            recursive: true
        });
    } catch (e) {
        // المجلد موجود مسبقاً أو محمي
    }
}

async function savePhysicalFileToPhone(fileName, base64Data) {
    try {
        if (!window.Capacitor || !window.Capacitor.Plugins || !window.Capacitor.Plugins.Filesystem) {
            return null;
        }
        const { Filesystem } = window.Capacitor.Plugins;
        await ensureAppDirectory();

        const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
        const result = await Filesystem.writeFile({
            path: `Status_Album/${fileName}`,
            data: cleanBase64,
            directory: 'DOCUMENTS', // يظهر في مدير الملفات تحت: المستندات (Documents) > Status_Album
            recursive: true
        });
        return result.uri;
    } catch (e) {
        console.warn('تم الحفظ في قاعدة البيانات الداخلية للتطبيق:', e);
        return null;
    }
}

// تحويل Blob إلى Base64 لحفظه كملف حقيقي
function blobToBase64(blob) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
    });
}

function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
            }
        };
        request.onsuccess = (e) => resolve(e.target.result);
        request.onerror = (e) => reject(e.target.error);
    });
}

async function addStoryToDB(storyData) {
    const timestamp = Date.now();
    // 1. حفظ الصورة كملف فعلي في مجلد التطبيق على الهاتف
    const imgUri = await savePhysicalFileToPhone(`IMG_${timestamp}.jpg`, storyData.image);
    if (imgUri) storyData.imageUri = imgUri;

    // 2. حفظ المقطع الصوتي المقصوص كملف فعلي في نفس المجلد
    if (storyData.audio) {
        const audioBase64 = await blobToBase64(storyData.audio);
        const audioUri = await savePhysicalFileToPhone(`AUD_${timestamp}.webm`, audioBase64);
        if (audioUri) storyData.audioUri = audioUri;
    }

    // 3. تسجيل الفهرس في قاعدة البيانات للعرض السريع
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.add(storyData);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

async function getAllStoriesFromDB() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result.reverse());
        req.onerror = () => reject(req.error);
    });
}

async function deleteStoryFromDB(id) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
    });
}
