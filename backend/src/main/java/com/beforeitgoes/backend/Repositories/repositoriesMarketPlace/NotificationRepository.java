package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository("marketplaceNotificationRepository")
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // ── Toutes les notifications d'un user (plus récentes en premier) ──
    List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);

    // ── Non lues d'un user ────────────────────────────────────────────
    List<Notification> findByUserIdAndIsReadFalseOrderByCreatedAtDesc(Long userId);

    // ── Compter les non lues ──────────────────────────────────────────
    long countByUserIdAndIsReadFalse(Long userId);

    // ── Marquer toutes comme lues ────────────────────────────────────
    @Modifying
    @Query("UPDATE MarketplaceNotification n SET n.isRead = true WHERE n.user.id = :userId AND n.isRead = false")
    void markAllAsReadByUserId(@Param("userId") Long userId);
}
