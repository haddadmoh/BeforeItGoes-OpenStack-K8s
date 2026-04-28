package com.beforeitgoes.backend.Controllers.Admin;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionStatus;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionRepository;
import com.beforeitgoes.backend.dto.Subscription.AdminSubscriptionDto;
import jakarta.persistence.criteria.JoinType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/subscriptions")
public class AdminSubscriptionController {
    private final SubscriptionRepository subscriptionRepository;

    public AdminSubscriptionController(SubscriptionRepository subscriptionRepository) {
        this.subscriptionRepository = subscriptionRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public Page<AdminSubscriptionDto> getSubscriptions(
            @RequestParam(required = false) String user,
            @RequestParam(required = false) String plan,
            @RequestParam(required = false) SubscriptionStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.max(1, Math.min(size, 100)), Sort.by(Sort.Direction.DESC, "startDate"));
        return subscriptionRepository.findAll(buildSpecification(user, plan, status, fromDate, toDate), pageable)
                .map(AdminSubscriptionDto::new);
    }

    @PatchMapping("/{id}/cancel")
    @Transactional
    public AdminSubscriptionDto cancelSubscription(@PathVariable Long id) {
        Subscription subscription = findSubscription(id);
        subscription.setStatus(SubscriptionStatus.CANCELLED);
        subscription.setUpdatedAt(LocalDateTime.now());
        return new AdminSubscriptionDto(subscriptionRepository.save(subscription));
    }

    @PatchMapping("/{id}/status")
    @Transactional
    public AdminSubscriptionDto updateStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        String rawStatus = payload.get("status");
        if (rawStatus == null || rawStatus.isBlank()) {
            throw new IllegalArgumentException("Status is required");
        }

        Subscription subscription = findSubscription(id);
        subscription.setStatus(SubscriptionStatus.valueOf(rawStatus.trim().toUpperCase()));
        subscription.setUpdatedAt(LocalDateTime.now());
        return new AdminSubscriptionDto(subscriptionRepository.save(subscription));
    }

    private Subscription findSubscription(Long id) {
        return subscriptionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Subscription not found"));
    }

    private Specification<Subscription> buildSpecification(
            String user,
            String plan,
            SubscriptionStatus status,
            LocalDateTime fromDate,
            LocalDateTime toDate
    ) {
        return (root, query, builder) -> {
            if (!Long.class.equals(query.getResultType()) && !long.class.equals(query.getResultType())) {
                root.fetch("user", JoinType.LEFT);
                root.fetch("subscriptionPlan", JoinType.LEFT);
            }
            query.distinct(true);

            var predicate = builder.conjunction();

            if (user != null && !user.isBlank()) {
                var userJoin = root.join("user", JoinType.LEFT);
                String queryText = "%" + user.trim().toLowerCase() + "%";
                predicate = builder.and(predicate, builder.or(
                        builder.like(builder.lower(userJoin.get("fullName")), queryText),
                        builder.like(builder.lower(userJoin.get("email")), queryText)
                ));
            }

            if (plan != null && !plan.isBlank()) {
                var planJoin = root.join("subscriptionPlan", JoinType.LEFT);
                predicate = builder.and(
                        predicate,
                        builder.like(builder.lower(planJoin.get("name")), "%" + plan.trim().toLowerCase() + "%")
                );
            }

            if (status != null) {
                predicate = builder.and(predicate, builder.equal(root.get("status"), status));
            }

            if (fromDate != null) {
                predicate = builder.and(predicate, builder.greaterThanOrEqualTo(root.get("startDate"), fromDate));
            }

            if (toDate != null) {
                predicate = builder.and(predicate, builder.lessThanOrEqualTo(root.get("startDate"), toDate));
            }

            return predicate;
        };
    }
}
