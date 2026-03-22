package com.beforeitgoes.backend.Repositories.Dons_Reclamations;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

// DonationRepository.java
@Repository
public interface DonationRepository extends JpaRepository<Donation, Long> {
}