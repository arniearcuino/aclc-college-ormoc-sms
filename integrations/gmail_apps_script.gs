/**
 * ACLC College Ormoc City SMS — Gmail Auto-Enrollment & Notification Bridge
 * Deploy as a Google Apps Script Web App (Execute as: Me, Who has access: Anyone).
 * Paste the resulting Web App URL into GOOGLE_APPS_SCRIPT_GMAIL_URL in .env / Render.
 *
 * Expected Email Schema:
 *   Subject: [ACLC-ENROLL] BSIT - Dela Cruz, Maria Angelica
 *   Body (optional key:value lines):
 *     Name: Dela Cruz, Maria Angelica
 *     Program: BSIT
 *     Email: maria@example.com
 */
function doGet() {
  var prefix = '[ACLC-ENROLL]';
  var threads = GmailApp.search('is:unread subject:"' + prefix + '"', 0, 20);
  var messages = [];

  for (var i = 0; i < threads.length; i++) {
    var msgs = threads[i].getMessages();
    for (var j = 0; j < msgs.length; j++) {
      var m = msgs[j];
      if (!m.isUnread()) continue;
      messages.push({
        id: m.getId(),
        subject: m.getSubject(),
        from: m.getFrom(),
        date: m.getDate().toISOString(),
        body: m.getPlainBody().slice(0, 1000)
      });
      m.markRead();
    }
  }

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, messages: messages }))
    .setMimeType(ContentService.MimeType.JSON);
}
