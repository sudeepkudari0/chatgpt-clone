"use server";

import { Resend } from "resend";

const resendClient = new Resend(process.env.RESEND_API_KEY);

const fromEmail = "Chat-Gpt Clone <admin@mail.thinkroman.com>";
const replyTo = "admin@mail.thinkroman.com";

export const sendAccountCreationEmail = async (
  userEmail: string,
  userName: string,
  password: string,
  whatsappNumber: string
) => {
  try {
    const logoUrl = process.env.NEXT_PUBLIC_BASE_URL
      ? `${process.env.NEXT_PUBLIC_BASE_URL}/logo.png`
      : "https://example.com/default-logo.png";

    await resendClient.emails.send({
      from: fromEmail,
      to: userEmail,
      replyTo: replyTo,
      subject: "Chat-Gpt Clone – Account Created!",
      html: `<!DOCTYPE html>
  <html>
  <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Chat-Gpt Clone – Account Created</title>
      <style>
          body {
              font-family: 'Helvetica Neue', Arial, sans-serif;
              line-height: 1.6;
              color: #333333;
              margin: 0;
              padding: 0;
              background-color: #f6f9fc;
          }
          .container {
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
          }
          .email-wrapper {
              background-color: #ffffff;
              border-radius: 8px;
              box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
              padding: 30px;
          }
          .logo {
              text-align: center;
              margin-bottom: 20px;
          }
          .logo img {
              max-height: 60px;
          }
          .content {
              text-align: center;
          }
          h1 {
              color: #0a5185;
              font-size: 22px;
              font-weight: 600;
              margin-bottom: 20px;
          }
          .message {
              margin-bottom: 25px;
              font-size: 15px;
          }
          .login-details {
              background-color: #f0f7ff;
              border-radius: 6px;
              padding: 20px;
              margin: 20px 0;
              text-align: left;
              border-left: 4px solid #28a745;
          }
          .details-icon {
              display: inline-block;
              background-color: #0a5185;
              color: #ffffff;
              font-weight: bold;
              padding: 5px 12px;
              border-radius: 20px;
              font-size: 12px;
              margin-bottom: 15px;
          }
          .details-item {
              margin-bottom: 10px;
          }
          .details-label {
              font-weight: bold;
              color: #0a5185;
              margin-right: 10px;
          }
          .access-methods {
              background-color: #eafbef;
              border-radius: 6px;
              padding: 20px;
              margin: 20px 0;
          }
          .cta-button {
              display: inline-block;
              background-color: #0a5185;
              color: #ffffff !important;
              text-decoration: none;
              padding: 12px 25px;
              border-radius: 6px;
              margin-top: 15px;
              font-weight: bold;
          }
          .footer {
              text-align: center;
              font-size: 13px;
              color: #777777;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #eeeeee;
          }
      </style>
  </head>
  <body>
      <div class="container">
          <div class="email-wrapper">
              <div class="logo">
                  <img src="${logoUrl}" alt="Chat-Gpt Clone Logo">
              </div>
              <div class="content">
                  <h1>Welcome to Chat-Gpt Clone!</h1>
                  <p class="message">Dear ${userName}, your account has been successfully created.</p>
  
                  <div class="login-details">
                      <span class="details-icon">ACCOUNT DETAILS</span>
                      <div class="details-item">
                          <span class="details-label">📧 Email:</span> ${userEmail}
                      </div>
                      <div class="details-item">
                          <span class="details-label">🔒 Password:</span> ${password}
                      </div>
                      <div class="details-item">
                          <span class="details-label">📱 WhatsApp:</span> ${whatsappNumber}
                      </div>
                  </div>
  
                  <div class="access-methods">
                      <h3>How to Access Your Account</h3>
                      <p>✅ Email & Password: Log in with your registered email and password.</p>
  
                      <a href="${process.env.NEXT_PUBLIC_BASE_URL}/login" class="cta-button">Access Your Account Now</a>
                  </div>
  
              </div>
              <div class="footer">
                  <p>Cheers,</p>
                  <p>The Chat-Gpt Clone Team</p>
                  <p>&copy; 2025 Chat-Gpt Clone. All rights reserved.</p>
              </div>
          </div>
      </div>
  </body>
  </html>`,
    });
  } catch (error) {
    console.error("Failed to send account creation email:", error);
  }
};

export const sendPinSetupEmail = async (
  userEmail: string,
  userName: string,
  setupLink: string
) => {
  try {
    const logoUrl = process.env.NEXT_PUBLIC_BASE_URL
      ? `${process.env.NEXT_PUBLIC_BASE_URL}/logo.png`
      : "https://example.com/default-logo.png";

    await resendClient.emails.send({
      from: fromEmail,
      to: userEmail,
      replyTo: replyTo,
      subject: "Chat-Gpt Clone – Set Up Your Account",
      html: `<!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Chat-Gpt Clone – Set Up Your Account</title>
        <style>
            body {
                font-family: 'Helvetica Neue', Arial, sans-serif;
                line-height: 1.6;
                color: #333333;
                margin: 0;
                padding: 0;
                background-color: #f6f9fc;
            }
            .container {
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
            }
            .email-wrapper {
                background-color: #ffffff;
                border-radius: 8px;
                box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
                padding: 30px;
            }
            .logo {
                text-align: center;
                margin-bottom: 20px;
            }
            .logo img {
                max-height: 60px;
            }
            .content {
                text-align: center;
            }
            h1 {
                color: #0a5185;
                font-size: 22px;
                font-weight: 600;
                margin-bottom: 20px;
            }
            .message {
                margin-bottom: 25px;
                font-size: 15px;
            }
            /* This block is repurposed for the setup link */
            .access-methods {
                background-color: #eafbef;
                border-radius: 6px;
                padding: 20px;
                margin: 20px 0;
            }
            .cta-button {
                display: inline-block;
                background-color: #0a5185;
                color: #ffffff !important;
                text-decoration: none;
                padding: 12px 25px;
                border-radius: 6px;
                margin-top: 15px;
                font-weight: bold;
            }
            .footer {
                text-align: center;
                font-size: 13px;
                color: #777777;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #eeeeee;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="email-wrapper">
                <div class="logo">
                    <img src="${logoUrl}" alt="Chat-Gpt Clone Logo">
                </div>
                <div class="content">
                    <h1>It's Time to Set Up Your Account!</h1>
                    <p class="message">Dear ${userName}, your Chat-Gpt Clone account is ready. Please complete the final step by creating a secure 4-digit PIN.</p>
    
                    <!-- The main call-to-action block for setting up the PIN -->
                    <div class="access-methods">
                        <h3>Complete Your Account Setup</h3>
                        <p>Click the button below to create your PIN. This link will expire in 48 hours for your security.</p>
    
                        <a href="${setupLink}" class="cta-button">Set Up My PIN</a>
                    </div>
    
                </div>
                <div class="footer">
                    <p>Cheers,</p>
                    <p>The Chat-Gpt Clone Team</p>
                    <p>© 2025 Chat-Gpt Clone. All rights reserved.</p>
                </div>
            </div>
        </div>
    </body>
    </html>`,
    });
  } catch (error) {
    console.error("Failed to send PIN setup email:", error);
  }
};

export const sendPinResetOtpEmail = async (email: string, otp: string) => {
  try {
    const logoUrl = process.env.NEXT_PUBLIC_BASE_URL
      ? `${process.env.NEXT_PUBLIC_BASE_URL}/logo.png`
      : "https://example.com/default-logo.png";

    await resendClient.emails.send({
      from: fromEmail,
      to: email,
      replyTo: replyTo,
      subject: "Chat-Gpt Clone - Your PIN Reset Code",
      html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Chat-Gpt Clone - Reset Your PIN</title> <!-- Updated Title -->
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; line-height: 1.6; background-color: #f4f4f4;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 40px; border-radius: 8px; margin-top: 20px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    <div style="text-align: center; margin-bottom: 10px;">
      <img src="${logoUrl}" alt="Chat-Gpt Clone Logo" style="max-width: 120px; height: auto;" /> <!-- Updated Alt Text & Style -->
    </div>

    <h1 style="color: #2c3e50; font-size: 20px; margin-bottom: 20px; text-align: center;">Your PIN Reset Code</h1> <!-- Updated Heading -->

    <p style="color: #34495e; margin-bottom: 20px; text-align: center;">Please use the 6-digit code below to reset your PIN for your Chat-Gpt Clone account. This code is valid for 10 minutes.</p> <!-- Updated Message -->

    <div style="background-color: #cfe5fa; padding: 20px; border-radius: 6px; text-align: center; margin: 20px auto; width: fit-content;">
      <span style="font-size: 26px; font-weight: bold; letter-spacing: 4px; color: #2c3e50;">${otp}</span>
    </div>

    <p style="color: #34495e; font-size: 14px; text-align: center; margin-top: 30px;">If you did not request a PIN reset, please ignore this email for your security.</p> <!-- Updated Disclaimer -->

    <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; text-align: center;">
      <p style="color: #34495e; font-size: 14px;">Cheers,<br>The Chat-Gpt Clone Team</p> <!-- Updated Sign-off -->
    </div>

    <div style="margin-top: 30px; text-align: center; color: #7f8c8d; font-size: 12px;">
      <p>© ${new Date().getFullYear()} Chat-Gpt Clone. All rights reserved.</p> <!-- Updated Copyright -->
    </div>
  </div>
</body>
</html>`,
    });
    return true;
  } catch (error) {
    console.error("Error sending PIN reset OTP email:", error);
    return false;
  }
};
