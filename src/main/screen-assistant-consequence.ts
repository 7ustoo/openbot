const consequential =
  /\b(?:send(?:ing)?|submit(?:ting)?|publish(?:ing)?|post(?:ing)?|transfer(?:ring)?|checkout|purchas(?:e|ing)|pay(?:ment|ing)?|buy(?:ing)?|delet(?:e|ing)|trash|overwrit(?:e|ing)|install(?:ing)?|grant(?:ing)?|invit(?:e|ing)|upload(?:ing)?|share|sign out|log out)\b/iu;

const consequentialNoun =
  /\b(?:the|a|an|this|that|these|those|my|your|our|their|his|her|its|first|last|next|new|top|latest)\s+post\b(?!\s+(?:button|icon|key|option|command|now)\b)|\bshare\s+(?:menu|dialog|sheet|panel)\b/giu;

const FINAL_LABELS = `
  place order|order now|book|book now|subscribe|donate|withdraw|remove|erase|discard|merge|merge pull request|approve|confirm|authorize|authorise
  senden|absenden|abschicken|löschen|entfernen|verwerfen|kaufen|jetzt kaufen|bezahlen|zahlungspflichtig bestellen|bestellen|jetzt bestellen|buchen|abonnieren|spenden|veröffentlichen|posten|teilen|bestätigen|genehmigen|überweisen|abmelden
  enviar|eliminar|borrar|descartar|comprar|pagar|pedir|realizar pedido|reservar|suscribirse|donar|publicar|compartir|confirmar|aprobar|autorizar|transferir|cerrar sesión
  envoyer|supprimer|effacer|acheter|payer|commander|passer la commande|réserver|s'abonner|faire un don|publier|partager|confirmer|approuver|autoriser|virer|se déconnecter
  invia|elimina|cancella|scarta|acquista|paga|ordina|effettua ordine|prenota|abbonati|dona|pubblica|condividi|conferma|approva|autorizza|esci
  excluir|apagar|remover|fazer pedido|finalizar compra|assinar|doar|compartilhar|partilhar|aprovar|sair
  verzenden|versturen|verwijderen|wissen|kopen|betalen|bestelling plaatsen|boeken|abonneren|doneren|publiceren|plaatsen|delen|bevestigen|goedkeuren|afmelden|uitloggen
  wyślij|usuń|skasuj|odrzuć|kup|kup teraz|zapłać|kupuję i płacę|zamów|zamawiam|zarezerwuj|subskrybuj|wesprzyj|opublikuj|udostępnij|potwierdź|zatwierdź|autoryzuj|wyloguj|wyloguj się
  gönder|sil|kaldır|satın al|öde|sipariş ver|rezervasyon yap|abone ol|bağış yap|yayınla|paylaş|onayla|çıkış yap|oturumu kapat
  kirim|hapus|buang|beli|bayar|pesan|pesan sekarang|langganan|donasi|terbitkan|bagikan|konfirmasi|setujui|keluar
  отправить|удалить|стереть|купить|оплатить|заказать|оформить заказ|забронировать|подписаться|пожертвовать|опубликовать|поделиться|подтвердить|одобрить|перевести|выйти
  إرسال|حذف|إزالة|شراء|دفع|ادفع|اطلب الآن|تأكيد الطلب|احجز|اشتراك|تبرع|نشر|مشاركة|تأكيد|موافقة|تسجيل الخروج
  שלח|שליחה|מחק|מחיקה|הסר|קנה|שלם|תשלום|הזמן|בצע הזמנה|הירשם כמנוי|תרום|פרסם|שתף|אשר|אישור|התנתק
  送信|送信する|削除|削除する|破棄|購入|購入する|支払う|注文|注文する|注文を確定する|予約する|登録する|寄付する|公開|公開する|投稿|投稿する|共有|確認する|承認|承認する|ログアウト
  보내기|전송|삭제|삭제하기|제거|구매|구매하기|결제|결제하기|주문|주문하기|예약하기|구독|구독하기|기부하기|게시|게시하기|공유|승인|로그아웃
  发送|删除|移除|丢弃|购买|立即购买|付款|支付|下单|提交订单|提交|预订|订阅|捐赠|发布|分享|确认|批准|授权|转账|退出登录
  傳送|發送|送出|刪除|捨棄|購買|立即購買|提交訂單|預訂|訂閱|捐款|發佈|發布|確認|核准|授權|轉帳|登出
  ส่ง|ลบ|นำออก|ซื้อ|ชำระเงิน|จ่ายเงิน|สั่งซื้อ|จอง|สมัครสมาชิก|บริจาค|เผยแพร่|โพสต์|แชร์|ยืนยัน|อนุมัติ|ออกจากระบบ
`;

const finalLabels = new Set(FINAL_LABELS.split(/[|\n]/u).flatMap((label) => label.trim() || []));

export function hasConsequence(text: string): boolean {
  return consequential.test(text.replace(consequentialNoun, " "));
}

export function namesConsequence(text: string): boolean {
  return consequential.test(text);
}

export function consequentialWord(word: string): boolean {
  return consequential.exec(word)?.[0].length === word.length;
}

function finalLabel(name: string): boolean {
  return finalLabels.has(
    name
      .normalize("NFC")
      .toLowerCase()
      .replaceAll("’", "'")
      .replace(/[\p{P}\p{S}\s]+$|^[\p{P}\p{S}\s]+/gu, "")
      .replace(/\s+/gu, " "),
  );
}

export function consequentialButton(name: string): boolean {
  const label = name.trim();
  return (
    finalLabel(label) ||
    consequential.exec(label)?.index === 0 ||
    (label.split(/\s+/u).length <= 4 && hasConsequence(label))
  );
}

export function consequentialMenu(path: readonly string[]): boolean {
  const item = path.at(-1) ?? "";
  return namesConsequence(item) || finalLabel(item);
}
