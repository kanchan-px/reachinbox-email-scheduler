import transporter from "../config/mail";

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
  const info = await transporter.sendMail({
    from: process.env.SMTP_USER,
    to: recipient,
    subject,
    text: body,
    html: `<p>${body.replace(/\n/g, "<br />")}</p>`,
  });

  return info;
};