package com.beforeitgoes.backend.Repositories;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Entities.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
@Repository
public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    boolean existsByPhoneAndIdNot(String phone, Long id);

    boolean existsByPhone(String phone);

    List<User> findAllByRoleAndStatusOrderByUpdatedAtDescFullNameAsc(Role role, Status status);

    // ──────────────────────────────────────────────
    // ✅ GET — Lit badge + successRate déjà stockés en base
    // Trié par successRate DESC
    // ──────────────────────────────────────────────
    @Query("SELECT u FROM User u WHERE u.role = 'VENDOR' ORDER BY u.successRate DESC")
    List<User> findAllVendorsOrderBySuccessRate();

    // ──────────────────────────────────────────────
    // ✅ UPDATE — Calcul pour updateBadges()
    // Retourne : vendorId, vendorName, vendorEmail,
    //            totalOffers, soldOutOffers
    // ──────────────────────────────────────────────
    @Query("SELECT u.id, u.fullName, u.email, " +
            "COUNT(o.id), " +
            "SUM(CASE WHEN o.status = 'SOLD_OUT' THEN 1 ELSE 0 END) " +
            "FROM User u " +
            "LEFT JOIN Offer o ON o.vendor.id = u.id " +
            "WHERE u.role = 'VENDOR' " +
            "GROUP BY u.id, u.fullName, u.email " +
            "ORDER BY COUNT(o.id) DESC")
    List<Object[]> findVendorOfferStats();

    // ──────────────────────────────────────────────
    // ✅ Tous les vendors pour badge update
    // ──────────────────────────────────────────────
    List<User> findAllByRole(Role role);
}
