package com.beforeitgoes.backend.Services.servicesMarketPlace.impl;

import com.beforeitgoes.backend.Services.servicesMarketPlace.EmailService;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from}")
    private String fromEmail;

    @Value("${app.mail.from-name:BeforeItGoes}")
    private String fromName;

    // ✅ Envoi asynchrone — ne bloque pas la réponse HTTP
    @Async
    @Override
    public void sendPaymentReceiptEmail(String toEmail, String clientName,
                                        String offerTitle, double amount,
                                        byte[] pdfBytes) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail, fromName);
            helper.setTo(toEmail);
            helper.setSubject("✅ Payment Confirmed — " + offerTitle);

            // ── Corps HTML de l'email ──────────────────────────
            String htmlBody = buildEmailHtml(clientName, offerTitle, amount);
            helper.setText(htmlBody, true);

            // ── Pièce jointe PDF ──────────────────────────────
            helper.addAttachment(
                    "receipt-" + offerTitle.replaceAll("[^a-zA-Z0-9]", "-") + ".pdf",
                    new ByteArrayResource(pdfBytes),
                    "application/pdf"
            );

            mailSender.send(message);
            log.info("📧 Receipt email sent to {} for offer '{}'", toEmail, offerTitle);

        } catch (MessagingException e) {
            log.error("❌ Failed to send receipt email to {}: {}", toEmail, e.getMessage());
        } catch (Exception e) {
            log.error("❌ Unexpected error sending email to {}: {}", toEmail, e.getMessage());
        }
    }

    // ── Template HTML email ───────────────────────────────

    private String buildEmailHtml(String clientName, String offerTitle, double amount) {
        return """
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="margin:0;padding:0;background-color:#f7f8fc;font-family:system-ui,sans-serif;">

              <!-- Wrapper -->
              <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f7f8fc;padding:32px 0;">
                <tr><td align="center">
                  <table width="600" cellpadding="0" cellspacing="0"
                         style="background:#ffffff;border-radius:16px;overflow:hidden;
                                box-shadow:0 4px 24px rgba(0,0,0,0.08);">

                    <!-- HEADER -->
                    <tr>
                      <td style="background:linear-gradient(135deg,#1a1a2e 0%%,#16213e 100%%);
                                 padding:32px 40px;">
                        <table width="100%%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td>
                              <div style="display:inline-block;background:rgba(128,181,0,0.2);
                                          border:1px solid rgba(128,181,0,0.4);border-radius:8px;
                                          padding:8px 16px;margin-bottom:12px;">
                                <span style="color:#b8e04a;font-size:12px;font-weight:700;
                                             text-transform:uppercase;letter-spacing:0.08em;">
                                  ✅ Payment Confirmed
                                </span>
                              </div>
                              <h1 style="color:#ffffff;margin:0;font-size:26px;font-weight:800;
                                         letter-spacing:-0.02em;">
                                BeforeItGoes
                              </h1>
                              <p style="color:rgba(255,255,255,0.55);margin:4px 0 0;font-size:14px;">
                                Payment Receipt
                              </p>
                            </td>
                            <td align="right">
                              <span style="color:#80b500;font-size:36px;font-weight:900;">
                                €%s
                              </span>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>

                    <!-- BODY -->
                    <tr>
                      <td style="padding:36px 40px;">

                        <p style="color:#4a4a6a;font-size:16px;margin:0 0 24px;">
                          Hi <strong style="color:#1a1a2e;">%s</strong>,
                        </p>

                        <p style="color:#4a4a6a;font-size:15px;line-height:1.6;margin:0 0 28px;">
                          Your payment has been successfully processed. Your reservation for
                          <strong style="color:#1a1a2e;">%s</strong> is now confirmed.
                          Please find your receipt attached to this email.
                        </p>

                        <!-- Summary box -->
                        <table width="100%%" cellpadding="0" cellspacing="0"
                               style="background:#f4f9e8;border:1px solid rgba(128,181,0,0.25);
                                      border-radius:12px;overflow:hidden;margin-bottom:28px;">
                          <tr>
                            <td style="padding:20px 24px;">
                              <table width="100%%" cellpadding="0" cellspacing="0">
                                <tr>
                                  <td style="color:#8888aa;font-size:12px;font-weight:700;
                                             text-transform:uppercase;letter-spacing:0.06em;
                                             padding-bottom:8px;">
                                    Order Summary
                                  </td>
                                </tr>
                                <tr>
                                  <td style="color:#4a4a6a;font-size:14px;padding:4px 0;">
                                    Offer
                                  </td>
                                  <td align="right" style="color:#1a1a2e;font-size:14px;
                                                            font-weight:700;padding:4px 0;">
                                    %s
                                  </td>
                                </tr>
                                <tr>
                                  <td style="color:#4a4a6a;font-size:14px;padding:4px 0;">
                                    Payment Method
                                  </td>
                                  <td align="right" style="color:#1a1a2e;font-size:14px;
                                                            font-weight:700;padding:4px 0;">
                                    Card (Stripe)
                                  </td>
                                </tr>
                                <tr style="border-top:1px solid rgba(128,181,0,0.2);">
                                  <td style="color:#4a4a6a;font-size:15px;font-weight:700;
                                             padding-top:12px;">
                                    Total Paid
                                  </td>
                                  <td align="right" style="color:#80b500;font-size:18px;
                                                            font-weight:900;padding-top:12px;">
                                    €%s
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>
                        </table>

                        <p style="color:#8888aa;font-size:13px;line-height:1.6;margin:0 0 8px;">
                          📎 Your receipt PDF is attached to this email.
                        </p>
                        <p style="color:#8888aa;font-size:13px;line-height:1.6;margin:0;">
                          Thank you for helping reduce food waste with BeforeItGoes! 🌱
                        </p>

                      </td>
                    </tr>

                    <!-- FOOTER -->
                    <tr>
                      <td style="background:#f7f8fc;padding:20px 40px;
                                 border-top:1px solid #e8e8f0;text-align:center;">
                        <p style="color:#8888aa;font-size:12px;margin:0;">
                          © 2026 BeforeItGoes — Food Waste Marketplace
                        </p>
                        <p style="color:#8888aa;font-size:12px;margin:4px 0 0;">
                          This is an automated email. Please do not reply.
                        </p>
                      </td>
                    </tr>

                  </table>
                </td></tr>
              </table>

            </body>
            </html>
            """.formatted(
                String.format("%.2f", amount),
                clientName,
                offerTitle,
                offerTitle,
                String.format("%.2f", amount)
        );
    }
}