package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.ReservationStatus;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationPageResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationUpdateDTO;

import java.util.List;

public interface ReservationService {

    // ── CRUD ────────────────────────────────────────────

    ReservationResponseDTO createReservation(ReservationRequestDTO dto, String userEmail);

    List<ReservationResponseDTO> getAllReservations();

    /**
     * Internal read — no ownership check.
     * Use only from trusted callers: scheduler, vendor/admin flows, payment service.
     */
    ReservationResponseDTO getReservationById(Long id);

    /**
     * Client-facing read — enforces ownership.
     * Throws UnauthorizedRoleException (403) if the reservation does not belong
     * to the authenticated user.
     */
    ReservationResponseDTO getReservationById(Long id, String userEmail);

    ReservationResponseDTO updateReservation(Long id, ReservationUpdateDTO dto, String userEmail);

    void deleteReservation(Long id, String userEmail);

    // ── Paginated reads ──────────────────────────────────

    ReservationPageResponseDTO getMyReservations(
            String userEmail, String search, ReservationStatus status,
            int page, int size);

    ReservationPageResponseDTO getReservationsForVendor(
            String vendorEmail, String search, ReservationStatus status,
            int page, int size);

    // ── Non-paginated (legacy) ────────────────────────────

    List<ReservationResponseDTO> getMyReservationsList(String userEmail);

    List<ReservationResponseDTO> getReservationsForVendorList(String vendorEmail);

    // ── Ownership guard ───────────────────────────────────

    /**
     * Validates that the given user owns the reservation.
     * Throws UnauthorizedRoleException (403) if not.
     * Used by PaymentController to guard all payment endpoints.
     */
    void assertReservationOwnership(Long reservationId, String userEmail);

    // ── Workflow actions ──────────────────────────────────

    ReservationResponseDTO confirmReservation(Long reservationId, String vendorEmail);

    ReservationResponseDTO cancelReservation(Long reservationId, String userEmail);

    ReservationResponseDTO collectReservation(Long reservationId, String vendorEmail);

    void expireOverdueReservations();
}
