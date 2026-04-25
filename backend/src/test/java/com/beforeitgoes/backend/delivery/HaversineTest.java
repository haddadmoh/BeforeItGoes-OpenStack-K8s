package com.beforeitgoes.backend.delivery;

import com.beforeitgoes.backend.Services.servicesMarketPlace.impl.DeliveryServiceImpl;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.offset;

/**
 * Tests unitaires purs de la formule Haversine.
 * Pas de Spring — s'exécutent en millisecondes.
 */
class HaversineTest {

    // ── distances de référence (vérifiées via Google Maps) ──────────────────

    /** Tunis → Sousse ≈ 140 km (ligne droite) */
    private static final double TUNIS_LAT  = 36.8190;
    private static final double TUNIS_LNG  = 10.1658;
    private static final double SOUSSE_LAT = 35.8256;
    private static final double SOUSSE_LNG = 10.6369;

    /** Tunis → Sfax ≈ 268 km */
    private static final double SFAX_LAT = 34.7400;
    private static final double SFAX_LNG = 10.7600;

    /** Paris → Londres ≈ 340 km */
    private static final double PARIS_LAT   = 48.8566;
    private static final double PARIS_LNG   =  2.3522;
    private static final double LONDON_LAT  = 51.5074;
    private static final double LONDON_LNG  = -0.1278;

    // ────────────────────────────────────────────────────────────────────────

    // Notes : les distances ci-dessous sont des distances orthodromiques
    // (ligne droite sur la sphère), différentes des distances routières.

    @Test
    @DisplayName("Distance Tunis → Sousse ≈ 118 km (ligne droite)")
    void tunis_sousse() {
        double dist = DeliveryServiceImpl.haversine(
                TUNIS_LAT, TUNIS_LNG, SOUSSE_LAT, SOUSSE_LNG);
        assertThat(dist).isCloseTo(118.0, offset(3.0));
    }

    @Test
    @DisplayName("Distance Tunis → Sfax ≈ 233 km (ligne droite)")
    void tunis_sfax() {
        double dist = DeliveryServiceImpl.haversine(
                TUNIS_LAT, TUNIS_LNG, SFAX_LAT, SFAX_LNG);
        assertThat(dist).isCloseTo(233.0, offset(5.0));
    }

    @Test
    @DisplayName("Distance Paris → Londres ≈ 340 km (ligne droite)")
    void paris_london() {
        double dist = DeliveryServiceImpl.haversine(
                PARIS_LAT, PARIS_LNG, LONDON_LAT, LONDON_LNG);
        assertThat(dist).isCloseTo(340.0, offset(10.0));
    }

    @Test
    @DisplayName("Distance d'un point à lui-même = 0 km")
    void meme_point_zero() {
        double dist = DeliveryServiceImpl.haversine(
                TUNIS_LAT, TUNIS_LNG, TUNIS_LAT, TUNIS_LNG);
        assertThat(dist).isCloseTo(0.0, offset(0.001));
    }

    @Test
    @DisplayName("La formule est symétrique : d(A,B) == d(B,A)")
    void symetrie() {
        double ab = DeliveryServiceImpl.haversine(
                TUNIS_LAT, TUNIS_LNG, SOUSSE_LAT, SOUSSE_LNG);
        double ba = DeliveryServiceImpl.haversine(
                SOUSSE_LAT, SOUSSE_LNG, TUNIS_LAT, TUNIS_LNG);
        assertThat(ab).isCloseTo(ba, offset(0.001));
    }

    @Test
    @DisplayName("La distance est toujours positive")
    void toujours_positive() {
        double dist = DeliveryServiceImpl.haversine(
                -33.9, 18.4,   // Cape Town
                  51.5, -0.1); // London
        assertThat(dist).isPositive();
    }
}
