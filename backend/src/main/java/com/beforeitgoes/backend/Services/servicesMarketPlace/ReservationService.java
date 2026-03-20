package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationUpdateDTO;

import java.util.List;

public interface ReservationService {

    // ── CRUD ────────────────────────────────────────────
    ReservationResponseDTO createReservation(ReservationRequestDTO dto, String userEmail);
    List<ReservationResponseDTO> getAllReservations();
    ReservationResponseDTO getReservationById(Long id);

    // ✅ CLIENT uniquement — userEmail pour vérifier propriété
    ReservationResponseDTO updateReservation(Long id, ReservationUpdateDTO dto, String userEmail);
    void deleteReservation(Long id, String userEmail);

    // ── Lecture par rôle ────────────────────────────────
    List<ReservationResponseDTO> getMyReservations(String userEmail);
    List<ReservationResponseDTO> getReservationsForVendor(String vendorEmail);

    // ── Workflow actions ────────────────────────────────
    ReservationResponseDTO confirmReservation(Long reservationId, String vendorEmail);
    ReservationResponseDTO cancelReservation(Long reservationId, String userEmail);
    ReservationResponseDTO collectReservation(Long reservationId, String vendorEmail);
    void expireOverdueReservations();
}