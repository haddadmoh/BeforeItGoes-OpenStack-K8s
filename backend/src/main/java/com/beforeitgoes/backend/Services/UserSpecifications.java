package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Entities.User;
import org.springframework.data.jpa.domain.Specification;

public final class UserSpecifications {

    private UserSpecifications() {
    }

    public static Specification<User> filterBy(String query, Role role, Status status) {
        return Specification.where(matchesQuery(query))
                .and(matchesRole(role))
                .and(matchesStatus(status));
    }

    private static Specification<User> matchesQuery(String query) {
        return (root, cq, cb) -> {
            if (query == null || query.isBlank()) {
                return cb.conjunction();
            }

            String like = "%" + query.trim().toLowerCase() + "%";
            return cb.or(
                    cb.like(cb.lower(root.get("fullName")), like),
                    cb.like(cb.lower(root.get("email")), like)
            );
        };
    }

    private static Specification<User> matchesRole(Role role) {
        return (root, cq, cb) -> role == null ? cb.conjunction() : cb.equal(root.get("role"), role);
    }

    private static Specification<User> matchesStatus(Status status) {
        return (root, cq, cb) -> status == null ? cb.conjunction() : cb.equal(root.get("status"), status);
    }
}
