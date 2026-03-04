require("dotenv").config();
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    type: "OAuth2",
    user: process.env.EMAIL_USER,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
  },
});

// Verify the connection configuration
transporter.verify((error, success) => {
  if (error) {
    console.error("Error connecting to email server:", error);
  } else {
    console.log("Email server is ready to send messages");
  }
});

// Function to send email
const sendEmail = async (to, subject, text, html) => {
  try {
    const info = await transporter.sendMail({
      from: `"Backend Ledger" <${process.env.EMAIL_USER}>`, // sender address
      to, // list of receivers
      subject, // Subject line
      text, // plain text body
      html, // html body
    });

    console.log('Message sent: %s', info.messageId);
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

async function sendRegistrationEmail(userEmail,name){
  const subject="Welcome to Backend Ledger!";
  const text=`Hello ${name},\n\nThank you for registering at Backend Ledger. We're exited to have you on board!\n\nBest Regards\n\nThe Backend Ledger Team`;
  const html=`<p>Hello ${name},</p><p>Thank you for registering at Backend Ledger. We're exited to have you on board!</p><p>Best Regards</p><p>The Backend Ledger Team</p>`
  await sendEmail(userEmail,subject,text,html)
}

async function sendTransactionEmail(userEmail,name,amount,toAccount)
{
  const subject="Transaction Completed";
  const text=`Hello ${name},\n\nYour transaction of ${amount} to ${toAccount} has been completed successfully.\n\nBest Regards\n\nThe Backend Ledger Team`;
  const html=`<p>Hello ${name},</p><p>Your transaction of ${amount} to ${toAccount} has been completed successfully.</p><p>Best Regards</p><p>The Backend Ledger Team</p>`
  await sendEmail(userEmail,subject,text,html)
}

async function sendTransactionFailedEmail(userEmail,name,amount,toAccount){
  const subject="Transaction Failed";
  const text=`Hello ${name},\n\nYour transaction of ${amount} to ${toAccount} has failed.\n\nBest Regards\n\nThe Backend Ledger Team`;
  const html=`<p>Hello ${name},</p><p>Your transaction of ${amount} to ${toAccount} has failed.</p><p>Best Regards</p><p>The Backend Ledger Team</p>`
  await sendEmail(userEmail,subject,text,html)
}
module.exports = {sendRegistrationEmail,sendTransactionEmail,sendTransactionFailedEmail};