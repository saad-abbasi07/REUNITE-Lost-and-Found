# Firebase Cloud Functions for REUNITE

This directory contains Firebase Cloud Functions for the REUNITE application.

## Setup Instructions

### 1. Install Dependencies
```bash
cd functions
npm install
```

### 2. Configure Email Settings

You need to set up email configuration for sending notifications. The functions use Gmail by default.

#### Option A: Use Gmail (Recommended for development)

1. Enable 2-Factor Authentication on your Gmail account
2. Generate an App Password:
   - Go to Google Account settings
   - Security → 2-Step Verification → App Passwords
   - Generate a new app password for "Mail"
3. Set the Firebase config:
   ```bash
   firebase functions:config:set email.user="your-email@gmail.com" email.pass="your-app-password"
   ```

#### Option B: Use a different email service

Modify `src/index.ts` to use a different email service (SendGrid, Mailgun, etc.) and update the transporter configuration accordingly.

### 3. Deploy Functions

```bash
firebase deploy --only functions
```

## Available Functions

### `onClaimStatusChange`
Triggers when a claim's status changes in Firestore.
- Sends email when claim is approved
- Sends email when claim is rejected (with reason)

### `onNewClaim`
Triggers when a new claim is created in Firestore.
- Sends confirmation email to the claimant

## Local Development

To test functions locally:

```bash
npm run build
firebase emulators:start --only functions
```

## Notes

- Functions are written in TypeScript
- Built output goes to `lib/` directory
- Email templates are inline in the function code
