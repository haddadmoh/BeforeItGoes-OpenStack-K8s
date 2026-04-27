package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationType;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationPriority;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class ReclamationSpecifications {

    /**
     * Construit dynamiquement une Specification combinant tous les filtres.
     * Chaque filtre est optionnel : null/vide = ignoré.
     *
     * Côté vendor : filtre sur les réclamations concernant les offres dont le vendor est propriétaire.
     */
    public static Specification<Reclamation> withFiltersForVendor(
            Long vendorId,
            String search,
            ReclamationStatus status,
            ReclamationType type,
            ReclamationPriority priority,
            LocalDateTime fromDate,
            LocalDateTime toDate
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // ✅ Isolation vendor : seulement les réclamations sur ses offres
            if (vendorId != null) {
                predicates.add(cb.equal(root.get("offer").get("vendor").get("id"), vendorId));
            }

            // ✅ Recherche texte (sujet + description + titre offre)
            if (search != null && !search.isBlank()) {
                String like = "%" + search.toLowerCase().trim() + "%";

                Predicate sujetMatch = cb.like(
                        cb.lower(cb.coalesce(root.get("sujet"), "")), like);
                Predicate descMatch = cb.like(
                        cb.lower(cb.coalesce(root.get("description"), "")), like);
                Predicate offerMatch = cb.like(
                        cb.lower(cb.coalesce(root.get("offer").get("title"), "")), like);

                predicates.add(cb.or(sujetMatch, descMatch, offerMatch));
            }

            // ✅ Filtre status
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }

            // ✅ Filtre type
            if (type != null) {
                predicates.add(cb.equal(root.get("type"), type));
            }

            // ✅ Filtre priorité
            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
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