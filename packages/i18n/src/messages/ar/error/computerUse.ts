import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/computerUse";

export const messages = {
  "error.computerUse.noAppToDrag": "لا يحتوي هذا الإصدار من OpenBot على تطبيق للسحب.",
  "error.computerUse.helpWindowChanged": "تغيّرت نافذة مساعدة الأذونات قبل بدء السحب.",
  "error.computerUse.noAppToShow": "لا يحتوي هذا الإصدار من OpenBot على تطبيق للعرض.",
  "error.computerUse.fastModel": "استخدم حساب Codex مع GPT Terra أو حساب Claude مع Haiku.",
  "error.computerUse.assistantFailed": "تعذر على المساعد إكمال هذه الخطوة. حاول مرة أخرى.",
  "error.computerUse.findTarget":
    "اسمح بالوصول إلى الشاشة للعثور على هذا العنصر. يمكنك أيضًا تحريك المؤشر إليه وقول «Mark here».",
  "error.computerUse.markPosition": "اختر نقطة على هذه الشاشة خارج اللوحة.",
  "error.computerUse.permissionRequest": "راجع طلب الإذن من النظام. توقف OpenBot وأفرغ قائمة الانتظار.",
  "error.computerUse.queueFull": "قائمة الانتظار ممتلئة. انتظر حتى يكتمل أحد الطلبات.",
  "error.computerUse.enable": "للتحكم في التطبيقات، فعّل استخدام الكمبيوتر في OpenBot واسمح بالوصول إلى الشاشة.",
  "error.computerUse.changed": "تغيرت النافذة المستهدفة. أخبرني بما تريد فعله الآن.",
  "error.computerUse.backgroundDrag": "لا يمكنني السحب في هذه النافذة من دون تحريك مؤشرك. توقفت.",
  "error.computerUse.canvasChanged": "تعذّر عليّ التحقق من الرسم. أبقِ لوحة الرسم ظاهرة وأخبرني بما تريد فعله الآن.",
  "error.computerUse.limit": "أوقفت هذه المهمة مؤقتًا. اطلب مني المتابعة.",
  "error.computerUse.noDriver": "لا يوجد على هذا الحاسوب برنامج تشغيل للتحكم في الحاسوب.",
  "error.computerUse.socketPathTooLong": "طول مسار مقبس التحكم في الحاسوب {length} حرفًا، ويسمح هذا النظام بـ {limit}.",
  "error.computerUse.socketDirectoryNotDirectory": "مجلد مقبس التحكم في الحاسوب {path} ليس مجلدًا.",
  "error.computerUse.socketDirectoryOtherOwner": "مجلد مقبس التحكم في الحاسوب {path} يخص مستخدمًا آخر.",
  "error.computerUse.socketDirectoryShared": "مجلد مقبس التحكم في الحاسوب {path} مفتوح لمستخدمين آخرين.",
  "error.computerUse.socketNotReady": "لم يقبل اتصالًا خلال {seconds} ثانية. {reason}",
  "error.computerUse.stoppedByUser":
    "أوقف المستخدم التحكم في الحاسوب لهذا الوكيل. لا تستخدم التحكم في الحاسوب مرة أخرى في هذا الدور.",
} as const satisfies PartialTranslation<typeof source>;
