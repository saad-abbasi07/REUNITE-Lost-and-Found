import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import * as nodemailer from "nodemailer";

admin.initializeApp();

// Configure email transporter (using Gmail as example)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: functions.config().email.user,
    pass: functions.config().email.pass,
  },
});

// Send email notification when claim status changes
export const onClaimStatusChange = functions.firestore
  .document("claims/{claimId}")
  .onUpdate(async (change, context) => {
    const newData = change.after.data();
    const oldData = change.before.data();

    // Only send email if status changed
    if (newData?.status === oldData?.status) return null;

    const claimId = context.params.claimId;
    const contactEmail = newData?.contactEmail;
    const lostItemName = newData?.lostItemName;
    const foundItemName = newData?.foundItemName;
    const status = newData?.status;
    const rejectionReason = newData?.rejectionReason;

    if (!contactEmail) return null;

    let subject: string;
    let html: string;

    if (status === "approved") {
      subject = "Your Claim Has Been Approved! 🎉";
      html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4CAF50;">Claim Approved!</h2>
          <p>Great news! Your claim for <strong>${lostItemName}</strong> has been approved.</p>
          <p>The found item <strong>${foundItemName}</strong> matches your lost item.</p>
          <p>Please contact the finder to arrange pickup.</p>
          <hr style="margin: 20px 0;">
          <p style="color: #8892A6; font-size: 12px;">This is an automated message from REUNITE.</p>
        </div>
      `;
    } else if (status === "rejected") {
      subject = "Your Claim Has Been Rejected";
      html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #FF5C5C;">Claim Rejected</h2>
          <p>Your claim for <strong>${lostItemName}</strong> has been rejected.</p>
          <p><strong>Reason:</strong> ${rejectionReason || "No reason provided"}</p>
          <p>Please review the details and submit a new claim if you believe this is an error.</p>
          <hr style="margin: 20px 0;">
          <p style="color: #8892A6; font-size: 12px;">This is an automated message from REUNITE.</p>
        </div>
      `;
    } else {
      return null;
    }

    const mailOptions = {
      from: functions.config().email.user,
      to: contactEmail,
      subject: subject,
      html: html,
    };

    try {
      await transporter.sendMail(mailOptions);
      console.log(`Email sent to ${contactEmail} for claim ${claimId}`);
      return null;
    } catch (error) {
      console.error("Error sending email:", error);
      return null;
    }
  });

// Send email notification when new claim is submitted
export const onNewClaim = functions.firestore
  .document("claims/{claimId}")
  .onCreate(async (snap, context) => {
    const claimData = snap.data();
    const contactEmail = claimData?.contactEmail;
    const lostItemName = claimData?.lostItemName;
    const foundItemName = claimData?.foundItemName;

    if (!contactEmail) return null;

    const mailOptions = {
      from: functions.config().email.user,
      to: contactEmail,
      subject: "Your Claim Has Been Submitted",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4DA3FF;">Claim Submitted Successfully</h2>
          <p>Your claim for <strong>${lostItemName}</strong> has been submitted for review.</p>
          <p>Found item: <strong>${foundItemName}</strong></p>
          <p>Our team will review your claim and you will receive an email notification once a decision is made.</p>
          <p>Claim ID: ${context.params.claimId}</p>
          <hr style="margin: 20px 0;">
          <p style="color: #8892A6; font-size: 12px;">This is an automated message from REUNITE.</p>
        </div>
      `,
    };

    try {
      await transporter.sendMail(mailOptions);
      console.log(`Email sent to ${contactEmail} for new claim ${context.params.claimId}`);
      return null;
    } catch (error) {
      console.error("Error sending email:", error);
      return null;
    }
  });
