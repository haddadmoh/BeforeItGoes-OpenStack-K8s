package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.VendorBadge;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.dto.dtoMarketPlace.VendorAnalyticsDTO.*;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class VendorAnalyticsService {

    private final UserRepository userRepository;
    private final JavaMailSender mailSender;

    @Value("${beforeitgoes.mail.from}")
    private String mailFrom;

    // ✅ Vrais seuils production
    private static final double THRESHOLD_TOP = 60.0;
    private static final double THRESHOLD_LOW = 30.0;

    // ──────────────────────────────────────────────
    // GET /api/admin/vendors/top
    // Lit directement badge + successRate depuis la base
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<VendorStatsDTO> getTopVendors() {

        return userRepository.findAllVendorsOrderBySuccessRate()
                .stream()
                .map(user -> new VendorStatsDTO(
                        user.getId(),
                        user.getFullName(),
                        user.getEmail(),
                        user.getSuccessRate() != null ? user.getSuccessRate() : 0.0,
                        user.getBadge() != null ? user.getBadge() : VendorBadge.LOW_PERFORMER
                ))
                .collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────
    // UPDATE BADGES — appelé par le Scheduler
    // Calcul + stockage + email uniquement TOP_VENDOR
    // ──────────────────────────────────────────────

    public BadgeUpdateResultDTO updateBadges() {

        List<Object[]> rows    = userRepository.findVendorOfferStats();
        List<User>     vendors = userRepository.findAllByRole(Role.VENDOR);

        Map<Long, User> userMap = vendors.stream()
                .collect(Collectors.toMap(User::getId, u -> u));

        int topCount    = 0;
        int normalCount = 0;
        int lowCount    = 0;

        for (Object[] row : rows) {

            Long   vendorId   = ((Number) row[0]).longValue();
            String vendorName = row[1] != null ? row[1].toString() : "Unknown";
            long   total      = row[3] != null ? ((Number) row[3]).longValue() : 0L;
            long   soldOut    = row[4] != null ? ((Number) row[4]).longValue() : 0L;

            // Calcul successRate
            double rate = total > 0
                    ? Math.round((double) soldOut / total * 100.0 * 10.0) / 10.0
                    : 0.0;

            // Calcul badge
            VendorBadge newBadge = computeBadge(rate);

            User user = userMap.get(vendorId);
            if (user == null) continue;

            VendorBadge previousBadge = user.getBadge();

            // Stockage en base
            user.setSuccessRate(rate);
            user.setBadge(newBadge);
            userRepository.save(user);

            log.info("🏷️ Vendor #{} '{}' → badge: {} | successRate: {}%",
                    vendorId, vendorName, newBadge, rate);

            switch (newBadge) {
                case TOP_VENDOR    -> topCount++;
                case NORMAL        -> normalCount++;
                case LOW_PERFORMER -> lowCount++;
            }

            // ✅ Email UNIQUEMENT si badge devient TOP_VENDOR
            //    et seulement lors du changement (pas de spam)
            boolean badgeChanged = !newBadge.equals(previousBadge);
            if (newBadge == VendorBadge.TOP_VENDOR && badgeChanged) {
                sendTopVendorEmail(user, rate);
            }
        }

        String message = String.format(
                "✅ Badges updated for %d vendors — TOP: %d, NORMAL: %d, LOW: %d",
                rows.size(), topCount, normalCount, lowCount
        );
        log.info(message);

        return new BadgeUpdateResultDTO(rows.size(), topCount, normalCount, lowCount, message);
    }

    // ──────────────────────────────────────────────
    // EMAIL — TOP_VENDOR uniquement
    // ──────────────────────────────────────────────

    private void sendTopVendorEmail(User user, double successRate) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(mailFrom);
            helper.setTo(user.getEmail());
            helper.setSubject("🎉 Congratulations! You are now a Top Vendor on BeforeItGoes");
            helper.setText(buildTopVendorBody(user.getFullName(), successRate), true);

            mailSender.send(message);

            log.info("📧 TOP_VENDOR email sent to '{}'", user.getEmail());

        } catch (MessagingException e) {
            log.error("❌ Failed to send TOP_VENDOR email to '{}': {}", user.getEmail(), e.getMessage());
        }
    }

    // ──────────────────────────────────────────────
    // EMAIL BODY — HTML TOP_VENDOR
    // ──────────────────────────────────────────────

    private String buildTopVendorBody(String vendorName, double successRate) {
        return """
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 30px; background: #f9f9f9; border-radius: 8px;">
                <h2 style="color: #80b500;">🎉 Congratulations, %s!</h2>
                <p style="font-size: 16px; color: #333;">
                    You have reached a success rate of <strong style="color: #22c55e;">%.1f%%</strong>
                    and you are now officially a <strong>⭐ TOP VENDOR</strong> on BeforeItGoes!
                </p>
                <p style="font-size: 15px; color: #555;">
                    Your offers are loved by customers. Keep up the great work!
                </p>
                <div style="background: #22c55e; color: white; padding: 12px 24px; border-radius: 6px; display: inline-block; margin-top: 16px;">
                    ⭐ TOP VENDOR
                </div>
                <p style="margin-top: 30px; font-size: 13px; color: #999;">BeforeItGoes — Reducing food waste together.</p>
            </div>
            """.formatted(vendorName, successRate);
    }

    // ──────────────────────────────────────────────
    // HELPER — Badge selon le taux
    // ──────────────────────────────────────────────

    private VendorBadge computeBadge(double successRate) {
        if (successRate >= THRESHOLD_TOP) return VendorBadge.TOP_VENDOR;
        if (successRate >= THRESHOLD_LOW) return VendorBadge.NORMAL;
        return VendorBadge.LOW_PERFORMER;
    }
}