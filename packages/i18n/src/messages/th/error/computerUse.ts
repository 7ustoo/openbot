import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/computerUse";

export const messages = {
  "error.computerUse.noAppToDrag": "OpenBot รุ่นนี้ไม่มีแอปพลิเคชันให้ลาก",
  "error.computerUse.helpWindowChanged": "หน้าต่างช่วยเหลือเรื่องสิทธิ์เปลี่ยนไปก่อนเริ่มลาก",
  "error.computerUse.noAppToShow": "OpenBot รุ่นนี้ไม่มีแอปพลิเคชันให้แสดง",
  "error.computerUse.fastModel": "ใช้บัญชี Codex ที่มี GPT Terra หรือบัญชี Claude ที่มี Haiku",
  "error.computerUse.assistantFailed": "ผู้ช่วยทำขั้นตอนนี้ไม่สำเร็จ โปรดลองอีกครั้ง",
  "error.computerUse.findTarget": "อนุญาตให้เข้าถึงหน้าจอเพื่อค้นหารายการนี้ หรือเลื่อนตัวชี้ไปที่รายการแล้วพูดว่า “Mark here”",
  "error.computerUse.markPosition": "เลือกจุดบนหน้าจอนี้ที่อยู่นอกแผงควบคุม",
  "error.computerUse.permissionRequest": "ตรวจสอบคำขอสิทธิ์ของระบบ OpenBot หยุดทำงานและล้างคิวแล้ว",
  "error.computerUse.queueFull": "คิวเต็ม โปรดรอให้คำขอหนึ่งเสร็จสิ้น",
  "error.computerUse.enable": "หากต้องการควบคุมแอป ให้เปิดการใช้คอมพิวเตอร์ใน OpenBot แล้วอนุญาตให้เข้าถึงหน้าจอ",
  "error.computerUse.changed": "หน้าต่างเป้าหมายเปลี่ยนไป โปรดบอกฉันว่าต้องทำอะไรต่อ",
  "error.computerUse.backgroundDrag": "ฉันหยุดแล้วเพราะการลากในหน้าต่างนี้ต้องเลื่อนตัวชี้ของคุณ",
  "error.computerUse.canvasChanged": "ฉันตรวจสอบภาพวาดไม่ได้ โปรดเปิดพื้นที่วาดภาพค้างไว้และบอกฉันว่าต้องทำอะไรต่อ",
  "error.computerUse.limit": "ฉันหยุดงานนี้ชั่วคราวแล้ว โปรดบอกให้ฉันทำต่อ",
  "error.computerUse.noDriver": "คอมพิวเตอร์เครื่องนี้ไม่มีไดรเวอร์ควบคุมคอมพิวเตอร์",
  "error.computerUse.socketPathTooLong":
    "เส้นทางซ็อกเก็ตของการควบคุมคอมพิวเตอร์ยาว {length} อักขระ แต่ระบบนี้อนุญาต {limit} อักขระ",
  "error.computerUse.socketDirectoryNotDirectory": "ไดเรกทอรีซ็อกเก็ตของการควบคุมคอมพิวเตอร์ {path} ไม่ใช่ไดเรกทอรี",
  "error.computerUse.socketDirectoryOtherOwner": "ไดเรกทอรีซ็อกเก็ตของการควบคุมคอมพิวเตอร์ {path} เป็นของผู้ใช้อื่น",
  "error.computerUse.socketDirectoryShared": "ไดเรกทอรีซ็อกเก็ตของการควบคุมคอมพิวเตอร์ {path} เปิดให้ผู้ใช้อื่นเข้าถึงได้",
  "error.computerUse.socketNotReady": "ไม่ได้รับการเชื่อมต่อภายใน {seconds} วินาที {reason}",
  "error.computerUse.stoppedByUser": "ผู้ใช้หยุดการควบคุมคอมพิวเตอร์ของเอเจนต์นี้แล้ว อย่าใช้การควบคุมคอมพิวเตอร์อีกในรอบนี้",
} as const satisfies PartialTranslation<typeof source>;
