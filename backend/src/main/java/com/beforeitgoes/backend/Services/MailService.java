package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.User;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;

@Service
public class MailService {

    private final JavaMailSender mailSender;
    private final String fromAddress;

    public MailService(
            JavaMailSender mailSender,
            @Value("${beforeitgoes.mail.from:no-reply@beforeitgoes.local}") String fromAddress
    ) {
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
    }

    public void sendEmailVerificationCodeEmail(User user, String verificationCode, int expirationMinutes) {
        MimeMessage message = mailSender.createMimeMessage();

        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, true);
            helper.setFrom(new InternetAddress(fromAddress, "BeforeItGoes", StandardCharsets.UTF_8.name()));
            helper.setTo(user.getEmail());
            helper.setSubject("Verify your BeforeItGoes account");
            helper.setText(
                    buildVerificationPlainText(verificationCode, expirationMinutes),
                    buildVerificationHtml(user, verificationCode, expirationMinutes)
            );
        } catch (MessagingException | UnsupportedEncodingException exception) {
            throw new IllegalStateException("Unable to prepare the account verification email.", exception);
        }

        mailSender.send(message);
    }

    public void sendPasswordResetEmail(User user, String resetUrl, int expirationMinutes) {
        MimeMessage message = mailSender.createMimeMessage();

        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, true);
            helper.setFrom(new InternetAddress(fromAddress, "BeforeItGoes", StandardCharsets.UTF_8.name()));
            helper.setTo(user.getEmail());
            helper.setSubject("Reset your BeforeItGoes password");
            helper.setText(
                    buildPasswordResetPlainText(resetUrl, expirationMinutes),
                    buildPasswordResetHtml(user, resetUrl, expirationMinutes)
            );
        } catch (MessagingException | UnsupportedEncodingException exception) {
            throw new IllegalStateException("Unable to prepare the password reset email.", exception);
        }

        mailSender.send(message);
    }

    private String buildVerificationPlainText(String verificationCode, int expirationMinutes) {
        return String.join("\n",
                "Welcome to BeforeItGoes",
                "",
                "Use this 6-digit verification code to activate your account:",
                verificationCode,
                "",
                "This code will expire in " + expirationMinutes + " minutes."
        );
    }

    private String buildPasswordResetPlainText(String resetUrl, int expirationMinutes) {
        return String.join("\n",
                "BeforeItGoes password reset",
                "",
                "Use the link below to choose a new password:",
                resetUrl,
                "",
                "This reset link will expire in " + expirationMinutes + " minutes."
        );
    }

    private String buildVerificationHtml(User user, String verificationCode, int expirationMinutes) {
        String firstName = resolveFirstName(user.getFullName());

        return """
                <!DOCTYPE html>
                <html lang="en">
                  <head>
                    <meta charset="UTF-8" />
                    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                    <title>Verify your BeforeItGoes account</title>
                  </head>
                  <body style="margin:0;padding:0;background-color:#f6f8f4;font-family:Arial,Helvetica,sans-serif;color:#1f2f2f;">
                    <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#f6f8f4 0%%,#eef5ee 100%%);margin:0;padding:32px 16px;">
                      <tr>
                        <td align="center">
                          <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border-radius:28px;overflow:hidden;box-shadow:0 20px 60px rgba(7,28,31,0.12);">
                            <tr>
                              <td style="padding:0;background:linear-gradient(135deg,#0b5d4b 0%%,#17936c 100%%);">
                                <table role="presentation" width="100%%" cellspacing="0" cellpadding="0">
                                  <tr>
                                    <td style="padding:40px 40px 32px;">
                                      <div style="display:inline-block;padding:10px 16px;border-radius:999px;background:rgba(255,255,255,0.14);color:#ffffff;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;font-weight:700;">
                                        BeforeItGoes
                                      </div>
                                      <h1 style="margin:22px 0 12px;font-size:34px;line-height:1.15;color:#ffffff;font-weight:700;">
                                        Verify your account
                                      </h1>
                                      <p style="margin:0;color:rgba(255,255,255,0.88);font-size:16px;line-height:1.7;">
                                        Welcome%s. Enter the verification code below in BeforeItGoes to activate your account.
                                      </p>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding:36px 40px 40px;">
                                <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#48615e;">
                                  Your 6-digit verification code is:
                                </p>
                                <div style="margin:28px 0;padding:18px 20px;border-radius:20px;background:#f6faf7;border:1px solid #dbe8df;text-align:center;">
                                  <span style="display:inline-block;font-size:34px;line-height:1.2;letter-spacing:0.32em;font-weight:800;color:#0b5d4b;">
                                    %s
                                  </span>
                                </div>
                                <p style="margin:0;font-size:14px;line-height:1.7;color:#6b7f7c;">
                                  This code will expire in %d minutes.
                                </p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </body>
                </html>
                """.formatted(
                firstName == null ? "" : ", " + firstName,
                verificationCode,
                expirationMinutes
        );
    }

    private String buildPasswordResetHtml(User user, String resetUrl, int expirationMinutes) {
        String firstName = resolveFirstName(user.getFullName());

        return """
                <!DOCTYPE html>
                <html lang="en">
                  <head>
                    <meta charset="UTF-8" />
                    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                    <title>Reset your BeforeItGoes password</title>
                  </head>
                  <body style="margin:0;padding:0;background-color:#f6f8f4;font-family:Arial,Helvetica,sans-serif;color:#1f2f2f;">
                    <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#f6f8f4 0%%,#eef5ee 100%%);margin:0;padding:32px 16px;">
                      <tr>
                        <td align="center">
                          <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border-radius:28px;overflow:hidden;box-shadow:0 20px 60px rgba(7,28,31,0.12);">
                            <tr>
                              <td style="padding:0;background:linear-gradient(135deg,#0b5d4b 0%%,#17936c 100%%);">
                                <table role="presentation" width="100%%" cellspacing="0" cellpadding="0">
                                  <tr>
                                    <td style="padding:40px 40px 32px;">
                                      <div style="display:inline-block;padding:10px 16px;border-radius:999px;background:rgba(255,255,255,0.14);color:#ffffff;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;font-weight:700;">
                                        BeforeItGoes
                                      </div>
                                      <h1 style="margin:22px 0 12px;font-size:34px;line-height:1.15;color:#ffffff;font-weight:700;">
                                        Reset your password
                                      </h1>
                                      <p style="margin:0;color:rgba(255,255,255,0.88);font-size:16px;line-height:1.7;">
                                        Hello%s. Use the button below to set a new password for your BeforeItGoes account.
                                      </p>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding:36px 40px 40px;">
                                <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#48615e;">
                                  For your security, this link stays valid for %d minutes.
                                </p>
                                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:28px 0;">
                                  <tr>
                                    <td align="center" bgcolor="#0b5d4b" style="border-radius:14px;">
                                      <a href="%s" style="display:inline-block;padding:16px 28px;color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;">
                                        Choose a new password
                                      </a>
                                    </td>
                                  </tr>
                                </table>
                                <p style="margin:0;font-size:14px;line-height:1.8;color:#27423f;word-break:break-word;">
                                  <a href="%s" style="color:#0b5d4b;text-decoration:underline;">%s</a>
                                </p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </body>
                </html>
                """.formatted(
                firstName == null ? "" : " " + firstName,
                expirationMinutes,
                resetUrl,
                resetUrl,
                resetUrl
        );
    }

    private String resolveFirstName(String fullName) {
        if (fullName == null || fullName.isBlank()) {
            return null;
        }

        String[] parts = fullName.trim().split("\\s+");
        return parts.length == 0 ? null : parts[0];
    }
}
