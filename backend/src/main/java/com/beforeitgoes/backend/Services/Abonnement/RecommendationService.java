package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionStatus;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionRepository;
import com.beforeitgoes.backend.dto.recommendation.RecommendationRequest;
import com.beforeitgoes.backend.dto.recommendation.RecommendationResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RecommendationService {

    private final SubscriptionRepository subscriptionRepository;
    private final RestTemplate restTemplate;

    public RecommendationResponse getRecommendationForUser(User user) {
        List<Subscription> history = subscriptionRepository.findByUser_IdOrderByStartDateDesc(user.getId());

        int previousSubscriptionsCount = history.size();

        Subscription activeSubscription = history.stream()
                .filter(sub -> sub.getStatus() == SubscriptionStatus.ACTIVE && sub.getEndDate().isAfter(LocalDateTime.now()))
                .findFirst()
                .orElse(null);

        int hasActiveSubscription = activeSubscription != null ? 1 : 0;

        String lastPlanType = "NONE";
        if (!history.isEmpty() && history.get(0).getSubscriptionPlan() != null) {
            lastPlanType = history.get(0).getSubscriptionPlan().getName().toUpperCase();
        }

        double renewalRate = calculateRenewalRate(history);
        int daysSinceLastSubscription = calculateDaysSinceLastSubscription(history);
        int prefersDiscount = estimatePrefersDiscount(history);
        int popularitySensitivity = 1;

        RecommendationRequest requestBody = new RecommendationRequest(
                user.getRole().name(),
                previousSubscriptionsCount,
                hasActiveSubscription,
                normalizePlanName(lastPlanType),
                renewalRate,
                daysSinceLastSubscription,
                prefersDiscount,
                popularitySensitivity
        );

        String url = "http://127.0.0.1:8000/predict";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));

        HttpEntity<RecommendationRequest> entity = new HttpEntity<>(requestBody, headers);

        return restTemplate.postForObject(url, entity, RecommendationResponse.class);
    }

    private double calculateRenewalRate(List<Subscription> history) {
        if (history.isEmpty()) {
            return 0.0;
        }

        if (history.size() == 1) {
            return history.get(0).getStatus() == SubscriptionStatus.ACTIVE ? 0.5 : 0.2;
        }

        long renewedCount = history.stream()
                .filter(sub -> sub.getStatus() == SubscriptionStatus.ACTIVE || sub.getStatus() == SubscriptionStatus.EXPIRED)
                .count();

        double rate = (double) renewedCount / history.size();

        if (rate < 0) rate = 0;
        if (rate > 1) rate = 1;

        return Math.round(rate * 100.0) / 100.0;
    }

    private int calculateDaysSinceLastSubscription(List<Subscription> history) {
        if (history.isEmpty()) {
            return 180;
        }

        Subscription latest = history.stream()
                .max(Comparator.comparing(Subscription::getStartDate))
                .orElse(history.get(0));

        if (latest.getStartDate() == null) {
            return 180;
        }

        return (int) ChronoUnit.DAYS.between(
                latest.getStartDate().toLocalDate(),
                LocalDateTime.now().toLocalDate()
        );
    }

    private int estimatePrefersDiscount(List<Subscription> history) {
        if (history.isEmpty()) {
            return 1;
        }
        return history.size() >= 2 ? 1 : 0;
    }

    private String normalizePlanName(String planName) {
        if (planName == null || planName.isBlank()) {
            return "NONE";
        }

        String upper = planName.toUpperCase();

        if (upper.contains("BASIC")) return "BASIC";
        if (upper.contains("PREMIUM")) return "PREMIUM";
        if (upper.contains("GOLD")) return "GOLD";

        return "NONE";
    }
}