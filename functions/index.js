const functions = require("firebase-functions");
const admin = require("firebase-admin");
admin.initializeApp();

// Notify on new chat message
exports.notifyOnNewChat = functions.database
  .ref("/chats/{chatId}")
  .onCreate(async (snapshot) => {
    const chat = snapshot.val();
    if (!chat.receiver) return null;

    const tokenSnap = await admin.database()
      .ref("fcmTokens/" + chat.receiver).once("value");
    const token = tokenSnap.val();
    if (!token) return null;

    return admin.messaging().send({
      token,
      notification: {
        title: chat.sender + " sent you a message",
        body: chat.text
      },
      data: { jobId: String(chat.jobId || "") }
    });
  });

// Notify owner when someone applies
exports.notifyOnApplicantStatus = functions.database
  .ref("/applicantStatuses/{jobId}/{username}")
  .onWrite(async (change, context) => {
    const status = change.after.val();
    const { username } = context.params;
    if (!status) return null;

    const tokenSnap = await admin.database()
      .ref("fcmTokens/" + username).once("value");
    const token = tokenSnap.val();
    if (!token) return null;

    const title = status === "accepted" ? "🎉 You're accepted!" : "Application update";
    const body = status === "accepted"
      ? "You were accepted for a job. Open JobLink to see details."
      : "Your application status changed.";

    return admin.messaging().send({ token, notification: { title, body } });
  });