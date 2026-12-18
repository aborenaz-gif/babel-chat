# StrangersAbroad - دردشة مع غرباء مع ترجمة فورية

## النشر التلقائي (GitHub Actions)
كل `push` على `main` ينسخ الملفات للسيرفر ويشغّل `deploy.sh`.

Secrets المطلوبة في Settings → Secrets and variables → Actions:

| Secret | القيمة |
|---|---|
| `DO_HOST` | IP السيرفر |
| `DO_SSH_KEY` | المفتاح الخاص (private key) للنشر |
| `ANTHROPIC_API_KEY` | اختياري - بس إذا غيّرت المترجم لـ claude |
| `DOMAIN` | اختياري - الدومين (بدونه يشتغل على بورت 8080) |
| `EMAIL` | اختياري - لشهادة SSL |
| `DO_USER` | اختياري - الافتراضي root |

## أوامر مفيدة
| الأمر | وش يسوي |
|---|---|
| `pm2 logs babel` | السجلات |
| `pm2 restart babel --update-env` | إعادة تشغيل بعد تعديل `.env` |
| `curl localhost:3010/health` | فحص الحالة وعدد المتصلين |
| `nano /opt/babel/.env` | تغيير المفتاح أو الموديل |

## التحديث
ارفع النسخة الجديدة، وشغّل `deploy.sh` مرة ثانية. ملف `.env` ما يتغير.

## ملاحظات
- **الترجمة:** مجانية عن طريق LibreTranslate، يشتغل في Docker على نفس السيرفر ويحتاج 4 GB رام تقريباً. أول تشغيل ينزّل ملفات اللغات وياخذ كم دقيقة. تقدر تغيّر المترجم من `TRANSLATOR` في `/opt/babel/.env` إلى `mymemory` أو `claude`.
- **الخصوصية:** ما فيه قاعدة بيانات، والرسايل ما تنحفظ.
- **الحماية:** فيه حد للرسايل (٨ رسايل كل ١٠ ثواني)، وطول الرسالة ٢٨٠ حرف.

## لوحة التحكم
`/admin` - الإحصائيات، الإعدادات، ومحرك الترجمة. كلمة المرور الأولى تنولّد تلقائياً في `/opt/babel/.env` (`ADMIN_PASSWORD`)، وتقدر تغيّرها من اللوحة.

Quran text in lib/quran.txt: Tanzil Quran Text (tanzil.net), reduced to a letter skeleton for matching only. Tanzil licence: verbatim copying allowed with attribution; the text is not shown to anyone.
