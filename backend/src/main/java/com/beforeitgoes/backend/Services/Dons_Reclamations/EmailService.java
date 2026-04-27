package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.resend.Resend;
import com.resend.core.exception.ResendException;
import com.resend.services.emails.model.CreateEmailOptions;
import com.resend.services.emails.model.CreateEmailResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class EmailService {

    @Value("${resend.api.key}")
    private String apiKey;

    @Value("${resend.from.email}")
    private String fromEmail;

    @Async
    public void sendDonationConfirmation(Donation donation) {
        if (donation.getAssociation() == null ||
                donation.getAssociation().getEmail() == null ||
                donation.getAssociation().getEmail().isBlank()) {
            log.warn("⚠️ No email configured for association");
            return;
        }

        try {
            Resend resend = new Resend(apiKey);

            CreateEmailOptions params = CreateEmailOptions.builder()
                    .from(fromEmail)
                    .to(donation.getAssociation().getEmail())
                    .subject("🎁 New Donation Received — BeforeItGoes")
                    .html(buildEmailHtml(donation))
                    .build();

            CreateEmailResponse response = resend.emails().send(params);
            log.info("✅ Email sent via Resend — id: {}", response.getId());

        } catch (ResendException e) {
            log.error("❌ Resend error: {}", e.getMessage());
        }
    }

    private String buildEmailHtml(Donation donation) {
        String vendorName = donation.getVendor() != null ?
                donation.getVendor().getFullName() : "A vendor";
        String assocName = donation.getAssociation().getName();
        String offerTitle = donation.getOffer() != null ?
                donation.getOffer().getTitle() : "N/A";
        int quantity = donation.getQuantity() != null ? donation.getQuantity() : 0;

        return """
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="UTF-8"/>
              <style>
                body { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
                .container { background: #fff; border-radius: 12px; max-width: 520px;
                             margin: 0 auto; padding: 32px; }
                .header { background: #0b5d4b; border-radius: 8px; color: #fff;
                          padding: 20px; text-align: center; margin-bottom: 24px; }
                .header h1 { font-size: 1.4rem; margin: 0; }
                .info-row { border-bottom: 1px solid #f0f0f0; display: flex;
                            justify-content: space-between; padding: 10px 0; }
                .info-label { color: #8592a3; font-size: 0.85rem; }
                .info-value { color: #163432; font-weight: 600; font-size: 0.9rem; }
                .badge { background: #d4edda; border-radius: 6px; color: #155724;
                         display: inline-block; font-size: 0.8rem;
                         font-weight: 700; padding: 4px 10px; }
                .footer { color: #8592a3; font-size: 0.78rem;
                          margin-top: 24px; text-align: center; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>🎁 New Donation Received!</h1>
                  <p style="margin:8px 0 0; opacity:0.9;">BeforeItGoes Platform</p>
                </div>

                <p>Dear <strong>%s</strong>,</p>
                <p>Great news! You have received a new donation that has been delivered.</p>

                <div class="info-row">
                  <span class="info-label">From Vendor</span>
                  <span class="info-value">%s</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Offer</span>
                  <span class="info-value">%s</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Quantity</span>
                  <span class="info-value">%d items</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Status</span>
                  <span class="badge">✅ DELIVERED</span>
                </div>

                <p style="margin-top:20px; color:#566a7f; font-size:0.88rem;">
                  Thank you for your partnership in reducing food waste.
                  Together we make a difference! 🌱
                </p>

                <div class="footer">
                  BeforeItGoes — Food Waste Reduction Platform<br/>
                  This is an automated message, please do not reply.
                </div>
              </div>
            </body>
            </html>
            """.formatted(assocName, vendorName, offerTitle, quantity);
    }
}