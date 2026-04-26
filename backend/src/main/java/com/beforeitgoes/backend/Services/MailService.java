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

    public void sendAccountConfirmationEmail(User user, String confirmationUrl, int expirationHours) {
        MimeMessage message = mailSender.createMimeMessage();

        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, true);
            helper.setFrom(new InternetAddress(fromAddress, "BeforeItGoes", StandardCharsets.UTF_8.name()));
            helper.setTo(user.getEmail());
            helper.setSubject("Confirm your BeforeItGoes account");
            helper.setText(buildPlainText(confirmationUrl, expirationHours), buildHtml(user, confirmationUrl, expirationHours));
        } catch (MessagingException | UnsupportedEncodingException exception) {
            throw new IllegalStateException("Unable to prepare the account confirmation email.", exception);
        }

        mailSender.send(message);
    }

    private String buildPlainText(String confirmationUrl, int expirationHours) {
        return String.join("\n",
                "Welcome to BeforeItGoes",
                "",
                "Thank you for creating your account.",
                "Please confirm your email address by visiting the link below:",
                confirmationUrl,
                "",
                "This confirmation link will expire in " + expirationHours + " hours."
        );
    }

    private String buildHtml(User user, String confirmationUrl, int expirationHours) {
        String firstName = resolveFirstName(user.getFullName());

        return """
                <!DOCTYPE html>
                <html lang="en">
                  <head>
                    <meta charset="UTF-8" />
                    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                    <title>Confirm your BeforeItGoes account</title>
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
                                        Welcome to BeforeItGoes
                                      </h1>
                                      <p style="margin:0;color:rgba(255,255,255,0.88);font-size:16px;line-height:1.7;">
                                        Thank you for creating your account%s. Confirm your email address to unlock your account and start using the platform.
                                      </p>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding:36px 40px 40px;">
                                <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#48615e;">
                                  Please confirm your email address by clicking the button below.
                                </p>
                                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:28px 0;">
                                  <tr>
                                    <td align="center" bgcolor="#0b5d4b" style="border-radius:14px;">
                                      <a href="%s" style="display:inline-block;padding:16px 28px;color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;">
                                        Confirm my account
                                      </a>
                                    </td>
                                  </tr>
                                </table>
                                <div style="margin:0 0 20px;padding:18px 20px;border-radius:18px;background:#f6faf7;border:1px solid #dbe8df;">
                                  <p style="margin:0 0 10px;font-size:13px;line-height:1.6;color:#6b7f7c;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">
                                    Confirmation link
                                  </p>
                                  <p style="margin:0;font-size:14px;line-height:1.8;color:#27423f;word-break:break-word;">
                                    <a href="%s" style="color:#0b5d4b;text-decoration:underline;">%s</a>
                                  </p>
                                </div>
                                <p style="margin:0;font-size:14px;line-height:1.7;color:#6b7f7c;">
                                  This confirmation link will expire in %d hours.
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
                confirmationUrl,
                confirmationUrl,
                confirmationUrl,
                expirationHours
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
