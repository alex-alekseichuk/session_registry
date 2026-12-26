// SMS delivery module.
//
// In production send_sms would call an SMS gateway (Twilio, MessageBird,
// ...) to deliver the code to the phone. For now it just logs the send,
// which is enough for development and testing.
async function send_sms(phone, code) {
  console.log(`[sms] sending code ${code} to ${phone}`);
}

module.exports = { send_sms };
