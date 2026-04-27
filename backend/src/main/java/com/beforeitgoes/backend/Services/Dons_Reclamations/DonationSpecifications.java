package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationStatus;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class DonationSpecifications {

    /**
     * Construit dynamiquement une Specification combinant tous les filtres.
     * Chaque filtre est optionnel : null/vide = ignoré.
     */
    public static Specification<Donation> withFilters(
            Long vendorId,
            String search,
            DonationStatus status,
            Long associationId,
            LocalDateTime fromDate,
            LocalDateTime toDate
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // ✅ Filtre vendor (toujours appliqué pour isolation)
            if (vendorId != null) {
                predicates.add(cb.equal(root.get("vendor").get("id"), vendorId));
            }

            // ✅ Recherche texte (sur notes + nom association + titre offre)
            if (search != null && !search.isBlank()) {
                String like = "%" + search.toLowerCase().trim() + "%";

                Predicate notesMatch = cb.like(
                        cb.lower(cb.coalesce(root.get("notes"), "")), like);
                Predicate associationMatch = cb.like(
                        cb.lower(cb.coalesce(root.get("association").get("name"), "")), like);
                Predicate offerMatch = cb.like(
                        cb.lower(cb.coalesce(root.get("offer").get("title"), "")), like);

                predicates.add(cb.or(notesMatch, associationMatch, offerMatch));
            }

            // ✅ Filtre status
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }

            // ✅ Filtre association
            if (associationId != null) {
                predicates.add(cb.equal(root.get("association").get("id"), associationId));
            }

            // ✅ Filtre période (createdAt)
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), fromDate));
            }
            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), toDate));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}