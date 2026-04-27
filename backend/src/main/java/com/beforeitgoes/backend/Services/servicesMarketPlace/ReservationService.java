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
    ReservationResponseDTO getReservationById(Long id);

    ReservationResponseDTO updateReservation(Long id, ReservationUpdateDTO dto, String userEmail);
    void deleteReservation(Long id, String userEmail);

    // ── ✅ Lecture paginée par rôle ──────────────────────

    // CLIENT — ses réservations paginées + search + filter
    ReservationPageResponseDTO getMyReservations(
            String userEmail, String search, ReservationStatus status,
            int page, int size);

    // VENDOR — réservations sur ses offres paginées + search + filter
    ReservationPageResponseDTO getReservationsForVendor(
            String vendorEmail, String search, ReservationStatus status,
            int page, int size);

    // ── Lecture non paginée (legacy) ─────────────────────
    List<ReservationResponseDTO> getMyReservationsList(String userEmail);
    List<ReservationResponseDTO> getReservationsForVendorList(String vendorEmail);

    // ── Workflow actions ────────────────────────────────
    ReservationResponseDTO confirmReservation(Long reservationId, String vendorEmail);
    ReservationResponseDTO cancelReservation(Long reservationId, String userEmail);
    ReservationResponseDTO collectReservation(Long reservationId, String vendorEmail);
    void expireOverdueReservations();
}