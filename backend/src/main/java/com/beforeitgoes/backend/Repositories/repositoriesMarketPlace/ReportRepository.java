package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Report;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {

    // ✅ Vérifier si un user a déjà signalé cette review
    boolean existsByUserIdAndReviewId(Long userId, Long reviewId);

    // Compter les signalements d'une review
    long countByReviewId(Long reviewId);

    // Supprimer tous les reports d'une review (quand on supprime la review)
    void deleteByReviewId(Long reviewId);
}