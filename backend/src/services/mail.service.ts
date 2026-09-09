import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure:
    process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

interface SendEmailData {
  recipient: string;
  subject: string;
  body: string;
}

export const sendEmail = async ({
  recipient,
  subject,
  body,
}: SendEmailData) => {
  console.log("SMTP configuration:", {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: process.env.SMTP_SECURE,
    user: process.env.SMTP_USER,
  });

  try {
    // Verify SMTP connection before sending
    await transporter.verify();

    console.log("SMTP connection verified successfully");

    const info = await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: recipient,
      subject,
      text: body,
      html: `<p>${body.replace(/\n/g, "<br>")}</p>`,
    });

    console.log("Email sent through SMTP:", {
      messageId: info.messageId,
      response: info.response,
    });

    return info;
  } catch (error) {
    console.error("SMTP EMAIL ERROR:", error);

    throw error;
  }
};