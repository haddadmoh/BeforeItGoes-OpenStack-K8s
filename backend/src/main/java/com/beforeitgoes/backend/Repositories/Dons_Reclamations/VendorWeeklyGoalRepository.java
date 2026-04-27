package com.beforeitgoes.backend.Repositories.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.VendorWeeklyGoal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface VendorWeeklyGoalRepository extends JpaRepository<VendorWeeklyGoal, Long> {
    Optional<VendorWeeklyGoal> findByVendor_Id(Long vendorId);
}