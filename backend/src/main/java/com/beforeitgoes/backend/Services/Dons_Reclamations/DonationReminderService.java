package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationStatus;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.DonationRepository;
import com.resend.Resend;
import com.resend.core.exception.ResendException;
import com.resend.services.emails.model.CreateEmailOptions;
import com.resend.services.emails.model.CreateEmailResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class DonationReminderService {

    private final DonationRepository donationRepository;

    @Value("${resend.api.key}")
    private String apiKey;

    @Value("${resend.from.email}")
    private String fromEmail;

    @Value("${app.admin.email:admin@beforeitgoes.com}")
    private String adminEmail;

    private static final int REMINDER_HOURS = 6;
    private static final int EXPIRY_HOURS = 24;
    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy 'à' HH:mm");

    /**
     * Point d'entrée principal — appelé par le job planifié.
     * 1. Rappel association après 6h
     * 2. Alerte admin + expiration après 24h
     */
    public void processReminders() {
        LocalDateTime now = LocalDateTime.now();
        log.info("🔄 Processing donation reminders at {}", now.format(FORMATTER));

        int reminders = sendAssociationReminders(now);
        int alerts = sendAdminAlertsAndExpire(now);

        log.info("✅ Reminders done: {} association reminders, {} admin alerts/expirations", reminders, alerts);
    }

    // ════════════════════════════════════════
    // ── 1. Rappel association (6h) ──
    // ════════════════════════════════════════

    private int sendAssociationReminders(LocalDateTime now) {
        LocalDateTime threshold = now.minusHours(REMINDER_HOURS);

        List<Donation> donations = donationRepository
                .findByStatusAndCreatedAtBeforeAndReminderSentAtIsNull(
                        DonationStatus.EN_ATTENTE, threshold
                );

        int count = 0;
        for (Donation donation : donations) {
            if (donation.getAssociation() == null
                    || donation.getAssociation().getEmail() == null
                    || donation.getAssociation().getEmail().isBlank()) {
                log.warn("⚠️ Donation #{} : association sans email, rappel ignoré", donation.getId());
                continue;
            }

            try {
                sendEmail(
                        donation.getAssociation().getEmail(),
                        "⏰ Rappel : donation en attente de collecte (#" + donation.getId() + ")",
                        buildReminderHtml(donation)
                );

                donation.setReminderSentAt(LocalDateTime.now());
                donationRepository.save(donation);
                count++;

                log.info("📧 Rappel envoyé à {} pour donation #{}", donation.getAssociation().getEmail(), donation.getId());

            } catch (Exception e) {
                log.error("❌ Erreur envoi rappel donation #{} : {}", donation.getId(), e.getMessage());
            }
        }

        return count;
    }

    // ════════════════════════════════════════
    // ── 2. Alerte admin + expiration (24h) ──
    // ════════════════════════════════════════

    private int sendAdminAlertsAndExpire(LocalDateTime now) {
        LocalDateTime threshold = now.minusHours(EXPIRY_HOURS);

        List<Donation> donations = donationRepository
                .findByStatusAndCreatedAtBeforeAndAlertSentAtIsNull(
                        DonationStatus.EN_ATTENTE, threshold
                );

        int count = 0;
        for (Donation donation : donations) {
            try {
                // Envoie l'alerte à l'admin
                sendEmail(
                        adminEmail,
                        "🚨 Donation expirée — non collectée depuis 24h (#" + donation.getId() + ")",
                        buildAlertHtml(donation)
                );

                // Expire la donation automatiquement
                donation.setStatus(DonationStatus.EXPIREE);
                donation.setAlertSentAt(LocalDateTime.now());
                donationRepository.save(donation);
                count++;

                log.info("🚨 Donation #{} expirée + alerte admin envoyée", donation.getId());

            } catch (Exception e) {
                log.error("❌ Erreur expiration donation #{} : {}", donation.getId(), e.getMessage());
            }
        }

        return count;
    }

    // ════════════════════════════════════════
    // ── Email via Resend ──
    // ════════════════════════════════════════

    private void sendEmail(String to, String subject, String html) {
        try {
            Resend resend = new Resend(apiKey);

            CreateEmailOptions params = CreateEmailOptions.builder()
                    .from(fromEmail)
                    .to(to)
                    .subject(subject)
                    .html(html)
                    .build();

            CreateEmailResponse response = resend.emails().send(params);
            log.info("✅ Email sent to {} — id: {}", to, response.getId());

        } catch (ResendException e) {
            log.error("❌ Resend error sending to {}: {}", to, e.getMessage());
        }
    }

    // ════════════════════════════════════════
    // ── Templates HTML ──
    // ════════════════════════════════════════

    private String buildReminderHtml(Donation donation) {
        String assocName = donation.getAssociation().getName();
        String vendorName = donation.getVendor() != null ? donation.getVendor().getFullName() : "N/A";
        String offerTitle = donation.getOffer() != null ? donation.getOffer().getTitle() : "N/A";
        String quantity = donation.getQuantity() + " " + donation.getUnit().name().toLowerCase();
        String createdAt = donation.getCreatedAt().format(FORMATTER);
        String pickupInfo = donation.getPickupDate() != null
                ? donation.getPickupDate().format(FORMATTER)
                : "Non précisée";
        String notes = donation.getNotes() != null && !donation.getNotes().isBlank()
                ? donation.getNotes()
                : "Aucune note";

        return """
            <!DOCTYPE html>
            <html>
            <head><meta charset="UTF-8"/><style>
              body { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
              .container { background: #fff; border-radius: 12px; max-width: 520px; margin: 0 auto; padding: 32px; }
              .header { background: #f0ad4e; border-radius: 8px; color: #fff; padding: 20px; text-align: center; margin-bottom: 24px; }
              .header h1 { font-size: 1.3rem; margin: 0; }
              .info-row { border-bottom: 1px solid #f0f0f0; display: flex; justify-content: space-between; padding: 10px 0; }
              .info-label { color: #8592a3; font-size: 0.85rem; }
              .info-value { color: #163432; font-weight: 600; font-size: 0.9rem; }
              .badge { background: #fff3cd; border-radius: 6px; color: #856404; display: inline-block; font-size: 0.8rem; font-weight: 700; padding: 4px 10px; }
              .notes { background: #fafafa; border-left: 3px solid #f0ad4e; border-radius: 0 8px 8px 0; color: #5c727d; font-size: 0.85rem; font-style: italic; margin-top: 16px; padding: 12px 16px; }
              .cta { background: #9bc722; border-radius: 8px; color: #fff; display: inline-block; font-weight: 700; margin-top: 20px; padding: 12px 24px; text-decoration: none; }
              .footer { color: #8592a3; font-size: 0.78rem; margin-top: 24px; text-align: center; }
            </style></head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>⏰ Rappel de collecte</h1>
                  <p style="margin:8px 0 0;opacity:0.9;">Donation en attente depuis plus de %dh</p>
                </div>
                <p>Bonjour <strong>%s</strong>,</p>
                <p>Une donation est en attente de collecte. Merci de prévoir le retrait dès que possible pour éviter le gaspillage.</p>
                <div class="info-row"><span class="info-label">Vendor</span><span class="info-value">%s</span></div>
                <div class="info-row"><span class="info-label">Offre</span><span class="info-value">%s</span></div>
                <div class="info-row"><span class="info-label">Quantité</span><span class="info-value">%s</span></div>
                <div class="info-row"><span class="info-label">Créée le</span><span class="info-value">%s</span></div>
                <div class="info-row"><span class="info-label">Collecte prévue</span><span class="info-value">%s</span></div>
                <div class="info-row"><span class="info-label">Statut</span><span class="badge">⏳ EN ATTENTE</span></div>
                <div class="notes">📝 %s</div>
                <p style="margin-top:20px;color:#566a7f;font-size:0.88rem;">Chaque heure compte pour sauver cette nourriture du gaspillage ! 🌱</p>
                <div class="footer">BeforeItGoes — Plateforme anti-gaspillage alimentaire<br/>Ceci est un message automatique.</div>
              </div>
            </body>
            </html>
            """.formatted(REMINDER_HOURS, assocName, vendorName, offerTitle, quantity, createdAt, pickupInfo, notes);
    }

    private String buildAlertHtml(Donation donation) {
        String vendorName = donation.getVendor() != null ? donation.getVendor().getFullName() : "N/A";
        String assocName = donation.getAssociation() != null ? donation.getAssociation().getName() : "N/A";
        String assocEmail = donation.getAssociation() != null ? donation.getAssociation().getEmail() : "N/A";
        String offerTitle = donation.getOffer() != null ? donation.getOffer().getTitle() : "N/A";
        String quantity = donation.getQuantity() + " " + donation.getUnit().name().toLowerCase();
        String createdAt = donation.getCreatedAt().format(FORMATTER);

        return """
            <!DOCTYPE html>
            <html>
            <head><meta charset="UTF-8"/><style>
              body { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
              .container { background: #fff; border-radius: 12px; max-width: 520px; margin: 0 auto; padding: 32px; }
              .header { background: #dc3545; border-radius: 8px; color: #fff; padding: 20px; text-align: center; margin-bottom: 24px; }
              .header h1 { font-size: 1.3rem; margin: 0; }
              .info-row { border-bottom: 1px solid #f0f0f0; display: flex; justify-content: space-between; padding: 10px 0; }
              .info-label { color: #8592a3; font-size: 0.85rem; }
              .info-value { color: #163432; font-weight: 600; font-size: 0.9rem; }
              .badge { background: #f8d7da; border-radius: 6px; color: #721c24; display: inline-block; font-size: 0.8rem; font-weight: 700; padding: 4px 10px; }
              .action { background: #fef3cd; border: 1px solid #ffc107; border-radius: 8px; color: #856404; font-size: 0.85rem; margin-top: 16px; padding: 14px; }
              .footer { color: #8592a3; font-size: 0.78rem; margin-top: 24px; text-align: center; }
            </style></head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>🚨 Donation expirée — Non collectée</h1>
                  <p style="margin:8px 0 0;opacity:0.9;">Aucune collecte après %dh</p>
                </div>
                <p>Bonjour Admin,</p>
                <p>La donation suivante n'a pas été collectée dans le délai imparti et a été automatiquement marquée comme <strong>EXPIRÉE</strong>.</p>
                <div class="info-row"><span class="info-label">Donation ID</span><span class="info-value">#%d</span></div>
                <div class="info-row"><span class="info-label">Vendor</span><span class="info-value">%s</span></div>
                <div class="info-row"><span class="info-label">Association</span><span class="info-value">%s (%s)</span></div>
                <div class="info-row"><span class="info-label">Offre</span><span class="info-value">%s</span></div>
                <div class="info-row"><span class="info-label">Quantité</span><span class="info-value">%s</span></div>
                <div class="info-row"><span class="info-label">Créée le</span><span class="info-value">%s</span></div>
                <div class="info-row"><span class="info-label">Statut</span><span class="badge">❌ EXPIRÉE</span></div>
                <div class="action">
                  <strong>💡 Actions recommandées :</strong><br/>
                  • Contacter l'association pour comprendre le retard<br/>
                  • Réattribuer la donation à une autre association si encore récupérable<br/>
                  • Vérifier la fiabilité de cette association pour les prochaines donations
                </div>
                <div class="footer">BeforeItGoes — Plateforme anti-gaspillage alimentaire<br/>Ceci est un message automatique.</div>
              </div>
            </body>
            </html>
            """.formatted(EXPIRY_HOURS, donation.getId(), vendorName, assocName, assocEmail, offerTitle, quantity, createdAt);
    }
}