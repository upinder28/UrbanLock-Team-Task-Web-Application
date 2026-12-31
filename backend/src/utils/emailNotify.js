import nodemailer from "nodemailer";

const getTransporter = () => nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendEmail = async ({ to, subject, html }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
  try {
    await getTransporter().sendMail({
      from: `"UrbanLock" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
  } catch (err) {
    console.warn("Email send failed:", err.message);
  }
};

// Task assigned email
export const sendTaskAssignedEmail = async ({ toEmail, toName, taskTitle, assignedBy, dueDate, link }) => {
  await sendEmail({
    to: toEmail,
    subject: `📋 New Task Assigned: ${taskTitle}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
        <div style="background:#1e3a5f;padding:24px;text-align:center">
          <h2 style="color:white;margin:0">🔒 UrbanLock</h2>
        </div>
        <div style="padding:24px">
          <p style="font-size:16px">Hi <strong>${toName}</strong>,</p>
          <p>A new task has been assigned to you:</p>
          <div style="background:#f0f7ff;border-left:4px solid #3B82F6;padding:16px;border-radius:8px;margin:16px 0">
            <p style="margin:0;font-size:18px;font-weight:700;color:#1e3a5f">${taskTitle}</p>
            <p style="margin:4px 0 0;color:#64748b;font-size:13px">Assigned by: ${assignedBy}</p>
            ${dueDate ? `<p style="margin:4px 0 0;color:#64748b;font-size:13px">Due: ${dueDate}</p>` : ""}
          </div>
          ${link ? `<a href="${link}" style="display:inline-block;background:#3B82F6;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">View Task</a>` : ""}
        </div>
        <div style="background:#f8fafc;padding:16px;text-align:center;font-size:12px;color:#94a3b8">
          UrbanLock — Enterprise Team Management
        </div>
      </div>
    `,
  });
};

// Meeting scheduled email
export const sendMeetingEmail = async ({ toEmail, toName, meetingTitle, date, link }) => {
  await sendEmail({
    to: toEmail,
    subject: `📅 Meeting Scheduled: ${meetingTitle}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
        <div style="background:#1e3a5f;padding:24px;text-align:center">
          <h2 style="color:white;margin:0">🔒 UrbanLock</h2>
        </div>
        <div style="padding:24px">
          <p style="font-size:16px">Hi <strong>${toName}</strong>,</p>
          <p>You have been added to a meeting:</p>
          <div style="background:#f0fff4;border-left:4px solid #22c55e;padding:16px;border-radius:8px;margin:16px 0">
            <p style="margin:0;font-size:18px;font-weight:700;color:#1e3a5f">${meetingTitle}</p>
            ${date ? `<p style="margin:4px 0 0;color:#64748b;font-size:13px">Date: ${date}</p>` : ""}
          </div>
          ${link ? `<a href="${link}" style="display:inline-block;background:#22c55e;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">View Meeting</a>` : ""}
        </div>
        <div style="background:#f8fafc;padding:16px;text-align:center;font-size:12px;color:#94a3b8">
          UrbanLock — Enterprise Team Management
        </div>
      </div>
    `,
  });
};
