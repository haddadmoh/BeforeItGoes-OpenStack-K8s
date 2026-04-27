package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.NotificationService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.NotificationResponseDTO;
import com.beforeitgoes.backend.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController("marketplaceNotificationController")
@RequestMapping("/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    // ── GET /notifications — toutes mes notifications ────
    @GetMapping
    public ResponseEntity<List<NotificationResponseDTO>> getMyNotifications(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(
                // ✅ getUnreadNotifications au lieu de getMyNotifications
                notificationService.getUnreadNotifications(currentUser.getUsername()));
    }

    // ── GET /notifications/unread — non lues seulement ──
    @GetMapping("/unread")
    public ResponseEntity<List<NotificationResponseDTO>> getUnread(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(
                notificationService.getUnreadNotifications(currentUser.getUsername()));
    }

    // ── GET /notifications/unread/count — compteur ───────
    @GetMapping("/unread/count")
    public ResponseEntity<Long> countUnread(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(
                notificationService.countUnread(currentUser.getUsername()));
    }

    // ── PUT /notifications/{id}/read — marquer 1 comme lu
    @PutMapping("/{id}/read")
    public ResponseEntity<NotificationResponseDTO> markAsRead(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(
                notificationService.markAsRead(id, currentUser.getUsername()));
    }

    // ── PUT /notifications/read-all — tout marquer lu ────
    @PutMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        notificationService.markAllAsRead(currentUser.getUsername());
        return ResponseEntity.noContent().build();
    }

    // ── GET /notifications/all — toutes (lues + non lues) ────
    @GetMapping("/all")
    public ResponseEntity<List<NotificationResponseDTO>> getAllNotifications(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(
                notificationService.getMyNotifications(currentUser.getUsername()));
    }

}
